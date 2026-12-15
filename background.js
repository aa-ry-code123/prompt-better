importScripts("rules.js");

const API = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 60000;

const GLASS = `GLASSMORPHISM (pure CSS, the way that works best):
- Glass needs something colourful behind it: a vivid gradient background plus 2–3 large blurred colour blobs (position: fixed, behind everything, pointer-events: none) that drift slowly with a 15–25s CSS animation. Glass over a flat background looks like nothing.
- Glass panel: background rgba(255,255,255,0.10–0.18) on dark themes or rgba(255,255,255,0.55–0.7) on light themes; backdrop-filter: blur(12px–16px) saturate(160%–180%) together with -webkit-backdrop-filter; 1px border rgba(255,255,255,0.18–0.3); border-radius 16–24px; a large, soft, low-opacity shadow; and a thin top highlight (inset 0 1px 0 rgba(255,255,255,0.25) or a ::before sheen gradient).
- Use glass only on floating layers: sticky nav bar, hero card, feature cards, modals, tooltips. Never put glass inside glass, keep at most 2–3 glass layers on screen at once, and don't go above 16px blur (more costs GPU and looks the same).
- Readability first: text on glass must reach 4.5:1 contrast against the worst background behind it; raise the panel opacity or add text-shadow 0 1px 3px rgba(0,0,0,0.3) if needed.
- Fallbacks: give panels a near-opaque background (about 0.9 alpha) by default and lower it only inside @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))). Under @media (prefers-reduced-transparency: reduce) and (prefers-contrast: more), use solid backgrounds with no blur.
- Only animate transform and opacity on glass; add will-change only while something is animating.
- A "liquid glass" touch: a soft radial highlight that follows the pointer across cards, using CSS custom properties (--x, --y) set from a small JavaScript pointermove handler.`;

const CRAFT = `WHAT THE BEST WEBSITES OF 2025–2026 DO (Awwwards Sites of the Year 2025: Lando Norris by OFF+BRAND and Messenger by abeto; Scout Motors, E-commerce of the Year; Bruno Simon's 2026 portfolio). Recreate their craft with plain HTML, CSS and JavaScript only:
- One clear idea or story, and every visual and motion serves it. Nothing purely decorative.
- Bold, expressive typography: a huge hero headline with fluid clamp() sizes and tighter letter-spacing at large sizes; one display style plus a calm body font from system font stacks; headline reveals with an overflow-hidden wrapper and a translateY child.
- Cinematic scrolling: sections reveal on scroll with IntersectionObserver (stagger items by 50–100ms); CSS scroll-driven animations (animation-timeline: view()) inside @supports with a fallback; a thin scroll-progress bar; one pinned or sticky section whose content changes as you scroll.
- Micro-interactions with the right timing: hover 100–150ms ease-out, button press 100ms, toggles 150–200ms, modals 200–250ms in and 150–200ms out. Never linear easing, never "transition: all", and animate only transform and opacity.
- Depth without libraries: CSS 3D transforms (perspective plus pointer-driven card tilt), layered parallax with transform, and a lightweight canvas 2D effect (particles or flowing gradient) that pauses when off-screen or when the tab is hidden.
- Layout: a bento grid for features (CSS grid, tile size reflects importance, stacks on mobile), generous whitespace, and a sticky glass nav bar with smooth anchor scrolling and the active section highlighted.
- Personality: magnetic buttons or a subtle custom cursor accent on desktop only (@media (pointer: fine)), styled ::selection, thoughtful empty and success states.
- Performance first: aim for LCP under 2.5s, INP under 200ms and CLS under 0.1. Set width and height on media, use loading="lazy", requestAnimationFrame for animation and passive scroll listeners.
- Accessibility and SEO: semantic landmarks, one h1, a skip link, a label for every field, visible :focus-visible rings, 4.5:1 text contrast, full keyboard use, prefers-reduced-motion switches motion off, a dark/light toggle built on CSS custom properties that starts from prefers-color-scheme, plus a meta description and Open Graph tags.`;

function systemPrompt(mode, s) {
  const rules = derivedRules(s.rules).map((r, i) => `${i + 1}. ${r}`).join("\n");
  const voice = `Write it the way a thoughtful person would brief a skilled developer: natural, warm and specific, in the first person ("I want…", "Please make sure…"). Avoid robotic or AI-sounding filler words such as "delve", "elevate", "seamless", "robust", "cutting-edge" and "in today's world".`;
  if (mode === "fix") {
    return `The user is in an ongoing chat with an AI that is building a website for them. They have written a rough follow-up message (fixes, changes or additions). Rewrite it into one clear, polished, human-sounding message.

- Keep every issue and request the user mentioned, with their exact values and names. Add nothing they didn't ask for.
- For each fix, say what is wrong now and exactly what it should do instead, as a short numbered list.
- End by asking for the complete updated code (not partial snippets).
- Never suggest anything that breaks these rules:
${rules}
- ${voice}
- Write in the same language as the user. Don't write a rules section; it is added automatically.
Output only the final message, ready to send. No preamble, no markdown symbols, no quotes around it.`;
  }
  const steps = [
    "Analyze the request: what the website is, who it is for, and the one feeling or story it should deliver.",
    s.research ? "Research: use Google Search to check how the best real websites of this kind work, what users expect, and any real data, formulas, prices or standards the site needs. Use what you learn; don't mention the research or cite sources." : null,
    s.addFeatures ? "Add 3 to 5 genuinely useful features that fit the purpose and make the site stand out, all buildable with plain HTML, CSS and JavaScript on one page." : null,
    "Describe the design and build quality using the playbook below. Pick what suits this site, and be concrete (colours, sections, motion, interactions), not generic.",
    `Polish and humanize: ${voice}`
  ].filter(Boolean).map((t, i) => `${i + 1}. ${t}`).join("\n");
  return `You are an expert prompt writer and award-winning web designer. The user gives you a rough idea for a website. Turn it into one polished, ready-to-send prompt for an AI developer who will build it.

Work through these steps:
${steps}

Rules the website must follow. Never break, weaken or work around any of them, and never suggest a framework, library, CDN, extra page or anything else that conflicts with them:
${rules}

${s.glass ? GLASS + "\n\n" : ""}${CRAFT}

Never change the topic. The site must be exactly what the user asked for: if they ask for a bill splitter, it is a bill splitter app, not a landing page about bills or a different idea. The very first sentence must name it in the user's own words.

Shape of the prompt you write:
- A short, warm opening paragraph: what to build, for whom, and the feel.
- Then short labelled parts with plain-text labels like "Sections:", "Features:", "Look and feel:" and "Quality:", with short lines or numbered items under each.
- Keep every detail the user gave (names, numbers, colours, wording) exactly.
- Ask for complete, working code in one go.
- If it's a tool or app (a calculator, splitter, tracker, game and so on), the working tool must sit front and centre on the first screen, ready to use, not below a marketing page. Use only the design ideas that help the tool, and list its exact inputs, formulas, rounding, edge cases and validation.
- Don't write a rules section at the end; it is added automatically.
- Write in the same language as the user.
Output only the final prompt. No preamble, no markdown symbols (#, **), no quotes around it.`;
}

const BANNED = ["React", "Next.js", "Vue", "Nuxt", "Angular", "Svelte", "Tailwind", "Bootstrap", "jQuery", "GSAP", "ScrollTrigger", "Three.js", "Lenis", "Lottie", "Swiper", "AOS", "Anime.js", "Framer Motion", "Font Awesome", "Google Fonts", "CDN", "npm", "Webpack", "Vite", "TypeScript", "Sass", "SCSS"];
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function violations(text, s) {
  if (!/vanilla|plain|pure/i.test(ruleList(s.rules).join(" "))) return [];
  const found = new Set();
  for (const sentence of text.split(/(?<=[.!?\n])\s+/)) {
    if (/\b(no|not|never|without|avoid|don't|do not|instead of|rather than|zero)\b/i.test(sentence)) continue;
    for (const w of BANNED) if (new RegExp(`(^|[^\\w])${esc(w)}($|[^\\w])`, "i").test(sentence)) found.add(w);
  }
  return [...found];
}
function friendly(status, msg, reason) {
  const m = `${reason || ""} ${msg || ""}`;
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(m)) return "Google rejected this key type (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). Create a new key in AI Studio and paste it again.";
  if (/API_KEY_INVALID|API key not valid/i.test(m)) return "This API key isn't valid. Copy it again from aistudio.google.com/apikey.";
  if (status === 401) return "Google didn't accept this key (401). Create a new key in AI Studio and try again.";
  if (status === 403) return "This key isn't allowed to use the Gemini API (403). In AI Studio, check that its restrictions don't block the Gemini API.";
  if (status === 429) return "Free-tier limit reached. Wait about a minute and try again.";
  if (status >= 500) return "Gemini is busy right now. Try again in a moment.";
  return msg || `Gemini error ${status}`;
}

async function request(path, key, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const reason = data?.error?.details?.find(d => d.reason)?.reason || data?.error?.status;
      const err = new Error(friendly(res.status, data?.error?.message, reason));
      err.status = res.status;
      err.raw = `${reason || ""} ${data?.error?.message || ""}`;
      throw err;
    }
    return data;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Gemini took too long to answer. Try again.");
    if (e instanceof TypeError) throw new Error("Couldn't reach Gemini. Check your internet connection.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function tidy(t) {
  return t
    .replace(/^```[\w-]*\s*\n?/, "").replace(/\n?```\s*$/, "")
    .replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s*\[\d+(,\s*\d+)*\]/g, "")
    .replace(/^["“](.*)["”]$/s, "$1")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function generate(key, model, system, text, search) {
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text }] }]
  };
  if (search) body.tools = [{ google_search: {} }];
  let data;
  try {
    data = await request(`models/${encodeURIComponent(model)}:generateContent`, key, body);
  } catch (e) {
    if (!search || e.status !== 400 || !/tool|search|ground/i.test(e.raw || "")) throw e;
    delete body.tools;
    data = await request(`models/${encodeURIComponent(model)}:generateContent`, key, body);
  }
  if (data.promptFeedback?.blockReason) throw new Error(`Gemini blocked this prompt (${data.promptFeedback.blockReason}).`);
  const cand = data.candidates?.[0];
  const out = (cand?.content?.parts || []).filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("").trim();
  if (!out) throw new Error(cand?.finishReason ? `Gemini returned no text (${cand.finishReason}).` : "Gemini returned an empty answer.");
  return tidy(out);
}

const modelMissing = e => e.status === 404 || (e.status === 400 && /model/i.test(e.raw || "") && !/key/i.test(e.raw || ""));

async function pickFlashModel(key) {
  const data = await request("models?pageSize=1000", key);
  const names = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map(m => m.name.replace(/^models\//, ""))
    .filter(n => /flash/.test(n) && !/(image|tts|audio|live|embedding|vision|thinking|exp)/.test(n));
  return ["gemini-flash-latest", "gemini-flash-lite-latest"].find(n => names.includes(n)) || names.sort().reverse()[0] || null;
}

async function withFallback(key, model, run) {
  try {
    return { text: await run(model), model };
  } catch (e) {
    if (!modelMissing(e)) throw e;
    const alt = await pickFlashModel(key);
    if (!alt || alt === model) throw new Error(`Model "${model}" isn't available for this key, and no Flash model was found.`);
    await chrome.storage.local.set({ model: alt });
    return { text: await run(alt), model: alt };
  }
}

async function enhance(mode, text) {
  const s = await chrome.storage.local.get(DEFAULTS);
  const key = (s.apiKey || "").trim();
  if (!key) throw new Error("NO_KEY");
  const sys = systemPrompt(mode, s);
  const search = mode === "full" && !!s.research;
  const r = await withFallback(key, (s.model || DEFAULTS.model).trim(), m => generate(key, m, sys, text, search));
  let out = r.text.replace(/\n*Non-negotiable rules[\s\S]*$/i, "").trim();
  if (mode === "full" && !keepsTopic(text, out)) out = `What I want: ${userAsk(text)}.\n\n${out}`;
  const bad = violations(out, s);
  if (bad.length) {
    try {
      out = await generate(key, r.model, `You edit prompts so they obey these rules:\n${rulesBlock(s.rules)}\nRemove or replace every mention of ${bad.join(", ")} with a plain HTML, CSS and JavaScript alternative. Change nothing else: keep the wording, voice, structure and every other detail. Output only the edited text, with no preamble and no rules section.`, out, false);
      out = out.replace(/\n*Non-negotiable rules[\s\S]*$/i, "").trim();
    } catch {}
  }
  const tail = mode === "fix"
    ? `Please keep following these rules:\n${rulesBlock(s.rules).split("\n").slice(1).join("\n")}`
    : rulesBlock(s.rules);
  return { text: `${out}\n\n${tail}`, model: r.model, fixed: bad };
}

async function test(key, model) {
  return withFallback(key, model || DEFAULTS.model, m => generate(key, m, "Reply with exactly: OK", "ping", false));
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const done = p => p.then(r => reply({ ok: true, ...r })).catch(e => reply({ ok: false, error: e.message }));
  if (msg?.type === "enhance") { done(enhance(msg.mode, msg.text)); return true; }
  if (msg?.type === "status") { setStatus(_sender.tab?.id, msg.state, msg.detail); reply({ ok: true }); return; }
  if (msg?.type === "test") { done(test((msg.key || "").trim(), (msg.model || "").trim())); return true; }
});

const BADGE = {
  working: { text: "…", color: "#1a73e8" },
  done: { text: "✓", color: "#188038" },
  offline: { text: "T", color: "#e37400" },
  error: { text: "!", color: "#c5221f" }
};
async function setStatus(tabId, state, detail) {
  const b = BADGE[state] || BADGE.done;
  const title = {
    working: "Prompt Polisher: working…",
    done: `Prompt Polisher: polished with Gemini${detail ? `. ${detail}` : ""}`,
    offline: `Prompt Polisher: used the built-in template. ${detail}`,
    error: `Prompt Polisher: ${detail}`
  }[state] || "Prompt Polisher";
  try {
    const opts = tabId != null ? { tabId } : {};
    await chrome.action.setBadgeBackgroundColor({ ...opts, color: b.color });
    await chrome.action.setBadgeText({ ...opts, text: b.text });
    await chrome.action.setTitle({ ...opts, title });
    if (state !== "working") await chrome.storage.local.set({ lastStatus: { state, detail, at: Date.now() } });
    if (state === "done") setTimeout(() => chrome.action.setBadgeText({ ...opts, text: "" }).catch(() => {}), 5000);
  } catch {}
}
