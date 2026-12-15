(() => {
  if (window.__promptPolisher) return;
  window.__promptPolisher = true;

  let S = { ...DEFAULTS };
  let target = null, btn = null, busy = false;
  const load = () => { try { chrome.storage.local.get(DEFAULTS, s => { if (s) S = s; }); } catch {} };
  load();
  chrome.storage.onChanged.addListener(load);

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

  function message(msg) {
    return new Promise(res => {
      const gone = { ok: false, error: "The extension was updated. Refresh this page and try again." };
      try {
        chrome.runtime.sendMessage(msg, r => res(chrome.runtime.lastError ? gone : r || { ok: false, error: "No answer from the extension." }));
      } catch { res(gone); }
    });
  }
  const status = (state, detail) => message({ type: "status", state, detail: detail || "" });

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
  const norm = t => t.replace(/\s+/g, " ").trim();
  const lines = t => t.split("\n").filter(l => l.trim()).length;

  function selectAll(el) {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  function setText(el, text) {
    el.focus();
    if (!el.isContentEditable) {
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.setSelectionRange(text.length, text.length);
      return;
    }
    const good = () => norm(getText(el)) === norm(text) && lines(getText(el)) >= lines(text);
    selectAll(el);
    try {
      const dt = new DataTransfer();
      dt.setData("text/plain", text);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    } catch {}
    if (good()) return;
    selectAll(el);
    document.execCommand("delete", false);
    text.split("\n").forEach((line, i) => {
      if (i) document.execCommand("insertParagraph", false);
      if (line) document.execCommand("insertText", false, line);
    });
    if (!good()) {
      el.textContent = "";
      text.split("\n").forEach(line => {
        const p = document.createElement("p");
        if (line) p.textContent = line; else p.appendChild(document.createElement("br"));
        el.appendChild(p);
      });
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  const SEND_SELECTORS = [
    "button.send-button", 'button[aria-label="Send message"]', 'button[aria-label="Send Message"]',
    "#composer-submit-button", 'button[data-testid="send-button"]',
    "run-button button", 'button[aria-label="Run"]', "button.run-button",
    'button[aria-label*="send" i]', 'button[title*="send" i]', 'button[type="submit"]'
  ];
  const usable = b => b && b.isConnected && !b.disabled && b.getAttribute("aria-disabled") !== "true" && b.getClientRects().length > 0;
  function findSend(el) {
    for (let node = el.parentElement, depth = 0; node && depth < 12; node = node.parentElement, depth++) {
      for (const sel of SEND_SELECTORS) {
        const b = [...node.querySelectorAll(sel)].reverse().find(usable);
        if (b) return b;
      }
    }
    for (const sel of SEND_SELECTORS.slice(0, 8)) {
      const b = [...document.querySelectorAll(sel)].find(usable);
      if (b) return b;
    }
    return null;
  }
  function send(el) {
    return new Promise(res => {
      let tries = 0;
      const attempt = () => {
        const b = findSend(el);
        if (b) { b.click(); return res(true); }
        if (++tries < 30) return setTimeout(attempt, 100);
        const opts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
        el.dispatchEvent(new KeyboardEvent("keydown", opts));
        el.dispatchEvent(new KeyboardEvent("keyup", opts));
        res(false);
      };
      setTimeout(attempt, 150);
    });
  }

  function setBusy(on, title) {
    busy = on;
    if (!btn) return;
    btn.disabled = on;
    btn.textContent = on ? "Working…" : "✨ Enhance";
    if (title) btn.title = title;
  }

  async function enhance(el) {
    if (busy || !el) return;
    const raw = getText(el).trim();
    if (raw.length < 2) return;
    const { mode, text } = parse(raw);
    if (!text) return;
    setBusy(true);
    status("working");
    let state = "done", detail = "";
    try {
      let out, ai = false;
      if (activeKey(S)) {
        const r = await message({ type: "enhance", mode, text });
        if (r.ok) {
          out = r.text; ai = true;
          detail = `Polished with ${r.provider === "harbor" ? "Token Harbor" : "Gemini"} (${r.model}) in ${mode === "full" ? "3 steps: analyze, write, humanize" : "1 step"}${r.tokens ? `, ${r.tokens.toLocaleString()} tokens` : ""}.`;
          if (r.fixed?.length) detail += ` Removed ${r.fixed.join(", ")} to keep your rules.`;
        } else detail = r.error === "NO_KEY" ? `No ${providerName(S)} API key is saved.` : r.error;
      } else detail = `No ${providerName(S)} API key is saved.`;
      if (!ai) { out = offlinePrompt(mode, text, S); state = "offline"; }
      setText(el, out);
      if (S.autoSend) await send(el);
      markSent();
    } catch (e) {
      state = "error";
      detail = String(e?.message || e);
    } finally {
      status(state, detail);
      setBusy(false, state === "done" ? detail : `Used the built-in template. ${detail}`);
      place();
    }
  }

  function ensureBtn() {
    if (btn) return;
    btn = document.createElement("button");
    btn.className = "pp-btn";
    btn.type = "button";
    btn.title = "Analyze, write and humanize your prompt (Ctrl+P)";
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
    if (e.code !== "KeyP") return;
    const hit = ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) || (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey);
    if (!hit) return;
    const el = deep(e);
    const box = isEditable(el) ? root(el) : (target && target.isConnected ? target : null);
    if (!box) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    target = box;
    enhance(target);
  }, true);
})();
