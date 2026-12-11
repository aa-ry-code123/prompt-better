(() => {
  if (window.__promptPolisher) return;
  window.__promptPolisher = true;

  let S = { ...DEFAULTS };
  let target = null, btn = null, toast = null, toastTimer = null, busy = false;
  const load = () => { try { chrome.storage.local.get(DEFAULTS, s => { if (s) S = s; }); } catch {} };
  load();
  chrome.storage.onChanged.addListener(load);

  const fill = (tpl, map) => Object.keys(map).reduce((t, k) => t.split(`{${k}}`).join(map[k]), tpl);

  function clean(t) {
    t = t.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (t) t = t[0].toUpperCase() + t.slice(1);
    if (/[\p{L}\p{N})]$/u.test(t)) t += ".";
    return t;
  }

  const CHAT_SITES = [
    { host: /(^|\.)gemini\.google\.com$/, fresh: /^(\/u\/\d+)?\/app\/?$/, chat: /^(\/u\/\d+)?\/app\/[^/]+/ },
    { host: /(^|\.)aistudio\.google\.com$/, fresh: /^(\/u\/\d+)?\/(prompts\/new_chat|app\/prompts\/new_chat)?\/?$/, chat: /\/prompts\/(?!new_chat)[^/]+/ },
    { host: /(^|\.)chatgpt\.com$/, fresh: /^\/?$/, chat: /^\/(c|g\/[^/]+\/c)\// },
    { host: /(^|\.)claude\.ai$/, fresh: /^\/new\/?$/, chat: /^\/chat\// }
  ];
  const sentKey = () => "pp-sent:" + location.host + location.pathname;
  function isNewChat() {
    const site = CHAT_SITES.find(s => s.host.test(location.host));
    if (site) {
      if (site.chat.test(location.pathname)) return false;
      if (site.fresh.test(location.pathname)) return true;
    }
    try { return !sessionStorage.getItem(sentKey()); } catch { return true; }
  }
  function markSent() {
    try { sessionStorage.setItem(sentKey(), "1"); } catch {}
  }

  function parse(raw) {
    let text = raw.trim(), mode = isNewChat() ? "full" : "fix";
    if (/^\/full(\s|$)/i.test(text)) { mode = "full"; text = text.replace(/^\/full\s*/i, ""); }
    else if (/^\/fix(\s|$)/i.test(text)) { mode = "fix"; text = text.replace(/^\/fix\s*/i, ""); }
    return { mode, text: clean(text) };
  }
  function numbered(text) {
    const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
    if (lines.length && /^\d+[.)]\s/.test(lines[0])) return lines.join("\n");
    return lines.map(l => l.replace(/^(\d+[.)]|[-*•])\s*/, "")).filter(Boolean).map((l, i) => `${i + 1}. ${l}`).join("\n");
  }
  function assemble(mode, body) {
    const id = (S.id || DEFAULTS.id || "ID").trim();
    return mode === "full"
      ? fill(S.template || DEFAULTS.template, { ID: id, TASK: body })
      : fill(S.fixTemplate || DEFAULTS.fixTemplate, { ID: id, FIXES: numbered(body) });
  }
  function ask(mode, text) {
    return new Promise(res => {
      const gone = { ok: false, error: "The extension was updated. Refresh this page and try again." };
      try {
        chrome.runtime.sendMessage({ type: "enhance", mode, text }, r => res(chrome.runtime.lastError ? gone : r || { ok: false, error: "No answer from the extension." }));
      } catch { res(gone); }
    });
  }

  function isEditable(el) {
    if (!el || !(el instanceof Element)) return false;
    if (el.tagName === "TEXTAREA") return !el.readOnly && !el.disabled;
    if (el.tagName === "INPUT") return ["text", "search", ""].includes(el.type) && !el.readOnly && !el.disabled;
    return el.isContentEditable;
  }
  function root(el) {
    if (!el.isContentEditable) return el;
    while (el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  }
  const deep = e => (e.composedPath && e.composedPath()[0]) || e.target;
  const getText = el => (el.isContentEditable ? el.innerText : el.value) || "";
  function setText(el, text) {
    el.focus();
    if (el.isContentEditable) {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand("insertText", false, text)) el.innerText = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.setSelectionRange(text.length, text.length);
    }
  }

  function showToast(msg, { undo, el, sticky, bad } = {}) {
    clearTimeout(toastTimer);
    toast?.remove();
    toast = document.createElement("div");
    toast.className = "pp-toast" + (bad ? " pp-bad" : "");
    toast.setAttribute("role", "status");
    const span = document.createElement("span");
    span.textContent = msg;
    toast.appendChild(span);
    if (undo != null && el) {
      const u = document.createElement("button");
      u.type = "button";
      u.textContent = "Undo";
      u.addEventListener("mousedown", e => e.preventDefault());
      u.addEventListener("click", () => { setText(el, undo); toast?.remove(); });
      toast.appendChild(u);
    }
    document.documentElement.appendChild(toast);
    if (!sticky) { const t = toast; toastTimer = setTimeout(() => t.remove(), bad ? 10000 : 7000); }
  }

  function setBusy(on) {
    busy = on;
    if (!btn) return;
    btn.disabled = on;
    btn.textContent = on ? "Enhancing…" : "✨ Enhance";
  }

  async function enhance(el) {
    if (busy || !el) return;
    const raw = getText(el).trim();
    if (raw.length < 2) return showToast("Type your prompt first, then press Ctrl+P.");
    setBusy(true);
    try {
      const { mode, text } = parse(raw);
      if (!text) return showToast("Add your task after /full or /fix.");
      let body = text, note, bad = false;
      if ((S.apiKey || "").trim()) {
        showToast(mode === "full" ? "Gemini is analyzing your task…" : "Gemini is sharpening your fixes…", { sticky: true });
        const r = await ask(mode, text);
        if (r.ok) { body = r.text; note = mode === "full" ? "Done: task sharpened and rules added." : "Done: fix request ready."; }
        else if (r.error === "NO_KEY") note = "Rules added. Add your Gemini API key in the extension to also sharpen the task.";
        else { note = `Rules added without AI. ${r.error}`; bad = true; }
      } else note = "Rules added. Add your Gemini API key in the extension to also sharpen the task.";
      setText(el, assemble(mode, body));
      if (mode === "full") markSent();
      showToast(note, { undo: raw, el, bad });
    } catch (e) {
      showToast("Something went wrong: " + (e?.message || e), { bad: true });
    } finally {
      setBusy(false);
      place();
    }
  }

  function ensureBtn() {
    if (btn) return;
    btn = document.createElement("button");
    btn.className = "pp-btn";
    btn.type = "button";
    btn.title = "Enhance with Gemini and your rules (Ctrl+P)";
    btn.textContent = "✨ Enhance";
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => enhance(target));
    document.documentElement.appendChild(btn);
  }
  function place() {
    if (!target || !btn) return;
    if (!target.isConnected) { btn.style.display = "none"; return; }
    const r = target.getBoundingClientRect();
    if (r.width < 120 || r.height < 18) { btn.style.display = "none"; return; }
    btn.style.display = "block";
    const top = r.top - 34 >= 4 ? r.top - 34 : r.bottom + 6;
    btn.style.top = `${Math.min(window.innerHeight - 34, top)}px`;
    btn.style.left = `${Math.max(4, Math.min(window.innerWidth - 120, r.right - 116))}px`;
  }

  document.addEventListener("focusin", e => {
    const el = deep(e);
    if (!isEditable(el)) return;
    target = root(el);
    ensureBtn();
    place();
  }, true);
  document.addEventListener("focusout", () => setTimeout(() => {
    const a = document.activeElement;
    if (btn && !busy && !isEditable(a) && !(a && a.shadowRoot)) btn.style.display = "none";
  }, 150), true);
  window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place);

  document.addEventListener("keydown", e => {
    if (e.code !== "KeyP" || e.repeat) return;
    const hit = ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) || (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey);
    if (!hit) return;
    const el = deep(e);
    if (!isEditable(el)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    target = root(el);
    enhance(target);
  }, true);
})();
