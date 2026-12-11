(() => {
  let S = { ...DEFAULTS };
  let target = null, btn = null, toast = null;
  const load = () => chrome.storage.local.get(DEFAULTS, s => { S = s; });
  load();
  chrome.storage.onChanged.addListener(load);

  const fill = (tpl, map) => Object.keys(map).reduce((t, k) => t.split(`{${k}}`).join(map[k]), tpl);

  function clean(t) {
    t = t.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (t) t = t[0].toUpperCase() + t.slice(1);
    if (/[A-Za-z0-9)]$/.test(t)) t += ".";
    return t;
  }

  function isNewChat() {
    if (/gemini\.google\.com$/.test(location.host)) return /^(\/u\/\d+)?\/app\/?$/.test(location.pathname);
    try { return !sessionStorage.getItem("pp-sent:" + location.pathname); } catch { return true; }
  }
  function markSent() {
    try { sessionStorage.setItem("pp-sent:" + location.pathname, "1"); } catch {}
  }

  function parse(raw) {
    let text = raw.trim(), mode = isNewChat() ? "full" : "fix";
    if (/^\/full\s/i.test(text)) { mode = "full"; text = text.replace(/^\/full\s+/i, ""); }
    else if (/^\/fix\s/i.test(text)) { mode = "fix"; text = text.replace(/^\/fix\s+/i, ""); }
    return { mode, text: clean(text) };
  }
  function numbered(text) {
    return text.split(/\n+/).map(l => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean).map((l, i) => `${i + 1}. ${l}`).join("\n");
  }
  function assemble(mode, body) {
    const id = (S.id || "ID").trim();
    return mode === "full" ? fill(S.template, { ID: id, TASK: body }) : fill(S.fixTemplate, { ID: id, FIXES: numbered(body) });
  }
  function ask(mode, text) {
    return new Promise(res => {
      try { chrome.runtime.sendMessage({ type: "enhance", mode, text }, r => res(chrome.runtime.lastError ? { ok: false, error: "Extension was reloaded. Refresh this page." } : r || { ok: false, error: "No response." })); }
      catch { res({ ok: false, error: "Extension was reloaded. Refresh this page." }); }
    });
  }

  function isEditable(el) {
    if (!el || !(el instanceof Element)) return false;
    if (el.tagName === "TEXTAREA") return true;
    if (el.tagName === "INPUT") return ["text", "search", ""].includes(el.type);
    return el.isContentEditable;
  }
  function root(el) {
    if (!el.isContentEditable) return el;
    while (el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  }
  const getText = el => (el.isContentEditable ? el.innerText : el.value) || "";
  function setText(el, text) {
    el.focus();
    if (el.isContentEditable) {
      document.execCommand("selectAll", false);
      document.execCommand("insertText", false, text);
    } else {
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function showToast(msg, undo) {
    toast?.remove();
    toast = document.createElement("div");
    toast.className = "pp-toast";
    toast.textContent = msg;
    if (undo != null) {
      const u = document.createElement("button");
      u.type = "button";
      u.textContent = "Undo";
      const el = target;
      u.addEventListener("mousedown", e => e.preventDefault());
      u.addEventListener("click", () => { setText(el, undo); toast.remove(); });
      toast.appendChild(u);
    }
    document.documentElement.appendChild(toast);
    const t = toast; setTimeout(() => t.remove(), 7000);
  }

  let busy = false;
  async function enhance(el) {
    if (busy) return;
    const raw = getText(el).trim();
    if (raw.length < 2) return showToast("Type something first.");
    busy = true;
    const { mode, text } = parse(raw);
    let body = text, note = "Enhanced with Gemini and your rules.";
    if (S.apiKey) {
      showToast("Analyzing your prompt…");
      const r = await ask(mode, text);
      if (r.ok) body = r.text;
      else note = r.error === "NO_KEY" ? "Rules added. Add a Gemini API key for AI analysis." : `Gemini failed (${r.error}). Rules added without AI.`;
    } else note = "Rules added. Add a Gemini API key from the extension icon for AI analysis.";
    if (mode === "full") markSent();
    setText(el, assemble(mode, body));
    busy = false;
    showToast(note, raw);
  }

  function ensureBtn() {
    if (btn) return;
    btn = document.createElement("button");
    btn.className = "pp-btn";
    btn.type = "button";
    btn.title = "Enhance with your rules (Ctrl+P)";
    btn.textContent = "✨ Enhance";
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      if (!target) return;
      enhance(target);
    });
    document.documentElement.appendChild(btn);
  }
  function place() {
    if (!target || !btn) return;
    const r = target.getBoundingClientRect();
    if (r.width < 120 || r.height < 18) { btn.style.display = "none"; return; }
    btn.style.display = "block";
    btn.style.top = `${Math.max(4, r.top - 34)}px`;
    btn.style.left = `${Math.max(4, Math.min(window.innerWidth - 110, r.right - 106))}px`;
  }

  document.addEventListener("focusin", e => {
    if (!isEditable(e.target)) return;
    target = root(e.target);
    ensureBtn();
    place();
  }, true);
  document.addEventListener("focusout", () => setTimeout(() => {
    if (btn && !isEditable(document.activeElement)) btn.style.display = "none";
  }, 150), true);
  window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place);

  document.addEventListener("keydown", e => {
    if (!isEditable(e.target)) return;
    const hit = ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyP") || (e.altKey && e.shiftKey && e.code === "KeyP");
    if (!hit) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    target = root(e.target);
    enhance(target);
  }, true);
})();
