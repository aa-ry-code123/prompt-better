(() => {
  if (window.__promptPolisher) return;
  window.__promptPolisher = true;

  let S = { ...DEFAULTS };
  let target = null, btn = null, toast = null, toastTimer = null, busy = false;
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

  function offline(mode, text) {
    const list = ruleList(S.rules);
    const all = list.join(" ").toLowerCase();
    if (/one[- ]?page|single[- ]?page|1[- ]page/.test(all)) list.push("Everything lives on one single HTML page: sections linked by in-page anchor navigation, with no extra pages, routes or page reloads.");
    if (/vanilla|plain|pure/.test(all)) list.push("No frameworks, libraries, CDNs, build tools, external fonts or icon packs. Use system font stacks, inline SVG and emoji.");
    const rules = list.map((r, i) => `${i + 1}. ${r}`).join("\n");
    if (mode === "fix") return `${text}\n\nPlease send the complete updated code, and keep following these rules:\n${rules}`;
    const glass = S.glass ? " Use a glassmorphism look: frosted glass panels (backdrop-filter blur 12–16px with the -webkit- prefix, translucent background, thin light border, soft shadow) floating over a vivid animated gradient, with solid fallbacks and readable 4.5:1 text contrast." : "";
    return `${text}\n\nMake it look like an award-winning 2026 website: bold fluid typography, smooth scroll-reveal animations, a bento grid for features, a sticky nav bar, a dark/light toggle and polished hover micro-interactions.${glass} Keep it fast, responsive and accessible, and send the complete, working code.\n\nNon-negotiable rules (follow every one exactly):\n${rules}`;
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
    if (!sticky) { const t = toast; toastTimer = setTimeout(() => t.remove(), bad ? 10000 : 6000); }
  }

  function setBusy(on) {
    busy = on;
    if (!btn) return;
    btn.disabled = on;
    btn.textContent = on ? "Working…" : "✨ Enhance";
  }

  async function enhance(el) {
    if (busy || !el) return;
    const raw = getText(el).trim();
    if (raw.length < 2) return showToast("Type your prompt first, then press Ctrl+P.");
    setBusy(true);
    try {
      const { mode, text } = parse(raw);
      if (!text) return showToast("Add your prompt after /full or /fix.");
      let out, note, tip = "", bad = false;
      if ((S.apiKey || "").trim()) {
        showToast(mode === "full"
          ? (S.research ? "Analyzing, researching and polishing your prompt…" : "Analyzing and polishing your prompt…")
          : "Polishing your follow-up…", { sticky: true });
        const r = await ask(mode, text);
        if (r.ok) { out = r.text; note = r.fixed?.length ? `Prompt polished (removed ${r.fixed.join(", ")} to keep your rules)` : "Prompt polished"; }
        else if (r.error === "NO_KEY") { out = offline(mode, text); note = "Rules added"; tip = " Add your Gemini API key in the extension to polish with AI."; }
        else { out = offline(mode, text); note = "Rules added without AI"; tip = ` ${r.error.replace(/\.$/, "")}.`; bad = true; }
      } else { out = offline(mode, text); note = "Rules added"; tip = " Add your Gemini API key in the extension to polish with AI."; }
      setText(el, out);
      if (S.autoSend && !bad) {
        const clicked = await send(el);
        markSent();
        showToast(`${note} and sent${clicked ? "" : " (pressed Enter)"}.${tip}`);
      } else {
        if (mode === "full") markSent();
        showToast(`${note}.${tip} ${bad ? "Check it, then send." : "Review it, then send."}`, { undo: raw, el, bad });
      }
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
    btn.title = "Polish with Gemini and your rules (Ctrl+P)";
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
