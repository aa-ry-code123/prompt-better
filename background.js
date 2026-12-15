importScripts("rules.js");

const GEMINI = "https://generativelanguage.googleapis.com/v1beta";
const HARBOR = "https://tokenharbor.ai/v1";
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

const VOICE = `natural, warm and specific, in the first person ("I want…", "Please make sure…"), like a thoughtful person briefing a skilled developer. Avoid robotic or AI-sounding filler such as "delve", "elevate", "seamless", "robust", "cutting-edge", "unleash", "in today's world" and "I hope this helps"`;

const numbered = list => list.map((r, i) => `${i + 1}. ${r}`).join("\n");

function analyzePrompt(s, canSearch) {
  return `You are a senior product designer. Analyze the user's rough request for a website before anyone writes a prompt.
${canSearch && s.research ? "Use Google Search to check how the best real websites or apps of this kind work, what users expect, and any real data, formulas, prices or standards it needs." : "Use what you know about the best real websites or apps of this kind, what users expect, and any real formulas or standards it needs."}

The site must follow these rules:
${numbered(derivedRules(s.rules))}

Reply with only a JSON object, no markdown, using these keys:
{
  "topic": "exactly what the user wants, in their own words",
  "kind": "app" or "site" (app = a working tool, calculator, tracker or game; site = content or marketing pages),
  "audience": "who will use it",
  "goal": "the one job or feeling it must deliver",
  "must_have": ["every requirement the user stated, word for word where possible"],
  "core_features": ["what it needs to work well"],
  "inputs_and_logic": ["each input with its unit and valid range, each exact formula, rounding"],
  "edge_cases": ["edge cases and the exact behaviour for each"],
  "extra_features": [${s.addFeatures ? `"3 to 5 genuinely useful extra features that fit, all doable in plain HTML, CSS and JavaScript on one page"` : ""}],
  "research_notes": ["useful facts, standards or patterns from the best real examples"],
  "design_direction": "colours, mood and layout that suit this exact topic"
}
Never change the topic. Write in the same language as the user.`;
}

function writePrompt(s) {
  return `You are an expert prompt writer and award-winning web designer. Using the user's request and the analysis, write one complete, precise prompt for an AI developer who will build the site.

Rules the site must follow. Never break, weaken or work around any of them, and never suggest a framework, library, CDN, extra page or anything that conflicts with them:
${numbered(derivedRules(s.rules))}

${s.glass ? GLASS + "\n\n" : ""}${CRAFT}

How to write it:
- Never change the topic. Name it in the user's own words in the first sentence.
- If it's an app (calculator, splitter, tracker, game and so on), the working tool sits front and centre on the first screen, ready to use, not below a marketing page. List its exact inputs, formulas, rounding, edge cases and validation.
- Include every "must_have" item, the core features${s.addFeatures ? ", the extra features" : ""} and the edge cases from the analysis. Pick only the design ideas that suit this site, and be concrete (colours, sections, motion, interactions).
- Structure: a short opening paragraph, then plain-text labelled parts ("What it should do:", "Look and feel:", "Quality:") with numbered or dashed lines.
- Ask for complete, working code in one go.
- Don't write a rules section; it is added automatically.
- Write in the same language as the user.
Output only the prompt. No preamble, no markdown symbols (#, **), no quotes around it.`;
}

const HUMANIZE = `You are an editor who makes prompts sound like a real person wrote them. Rewrite the draft so it reads ${VOICE}.
- Keep every requirement, number, unit, name, feature, rule and labelled part. Don't add, remove or change any technical detail, and don't change the topic.
- Vary sentence length, use plain words and contractions, and turn stiff or listy phrasing into natural sentences where it stays clear. Keep short numbered lists for features.
- Keep the same language as the draft.
Output only the rewritten prompt. No preamble, no markdown symbols, no quotes, no rules section.`;

function fixPrompt(s) {
  return `The user is in an ongoing chat with an AI that is building a website for them. First work out exactly what they want changed, then rewrite their rough follow-up as one clear message that reads ${VOICE}.
- Keep every issue and request they mentioned, with their exact values and names. Add nothing they didn't ask for.
- For each fix, say what is wrong now and exactly what it should do instead, as a short numbered list.
- End by asking for the complete updated code, not snippets.
- Never suggest anything that breaks these rules:
${numbered(derivedRules(s.rules))}
- Write in the same language as the user. Don't write a rules section; it is added automatically.
Output only the final message. No preamble, no markdown symbols, no quotes.`;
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
function friendly(provider, status, msg, reason) {
  const m = `${reason || ""} ${msg || ""}`;
  const name = provider === "harbor" ? "Token Harbor" : "Gemini";
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(m)) return "Google rejected this key type (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). Create a new key in AI Studio and paste it again.";
  if (/API_KEY_INVALID|API key not valid|invalid api key|invalid_api_key/i.test(m)) return `This ${name} API key isn't valid. Copy it again and paste it in settings.`;
  if (status === 401) return `${name} didn't accept this key (401). Check the key in settings.`;
  if (status === 402) return `${name} says your credit has run out (402). Top up, or pick a free model ending in ":free".`;
  if (status === 403) return `This key isn't allowed to use that model (403). Check the key's permissions or pick another model.`;
  if (status === 429) return `${name} rate limit reached. Wait about a minute and try again.`;
  if (status >= 500) return `${name} is busy right now. Try again in a moment.`;
  return msg || `${name} error ${status}`;
}

let harborAlt = false;
async function http(provider, url, key, body, altAuth = harborAlt) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const headers = { "content-type": "application/json" };
  if (provider === "harbor") { if (altAuth) headers["x-api-key"] = key; else headers.authorization = `Bearer ${key}`; }
  else headers["x-goog-api-key"] = key;
  try {
    const res = await fetch(url, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && provider === "harbor" && res.status === 401 && !altAuth) {
      const again = await http(provider, url, key, body, true);
      harborAlt = true;
      return again;
    }
    if (!res.ok) {
      const er = data?.error || {};
      const reason = er.details?.find?.(d => d.reason)?.reason || er.status || er.code || er.type;
      const err = new Error(friendly(provider, res.status, er.message || (typeof data?.error === "string" ? data.error : ""), reason));
      err.status = res.status;
      err.raw = `${reason || ""} ${er.message || ""}`;
      throw err;
    }
    return data;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("The AI took too long to answer. Try again.");
    if (e instanceof TypeError) throw new Error(`Couldn't reach ${provider === "harbor" ? "Token Harbor" : "Gemini"}. Check your internet connection.`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function tidy(t) {
  return t
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```[\w-]*\s*\n?/, "").replace(/\n?```\s*$/, "")
    .replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s*\[\d+(,\s*\d+)*\]/g, "")
    .replace(/^["“](.*)["”]$/s, "$1")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function geminiCall(key, model, system, text, search) {
  const url = `${GEMINI}/models/${encodeURIComponent(model)}:generateContent`;
  const body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text }] }] };
  if (search) body.tools = [{ google_search: {} }];
  let data;
  try { data = await http("gemini", url, key, body); }
  catch (e) {
    if (!search || e.status !== 400 || !/tool|search|ground/i.test(e.raw || "")) throw e;
    delete body.tools;
    data = await http("gemini", url, key, body);
  }
  if (data.promptFeedback?.blockReason) throw new Error(`Gemini blocked this prompt (${data.promptFeedback.blockReason}).`);
  const cand = data.candidates?.[0];
  const out = (cand?.content?.parts || []).filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("").trim();
  if (!out) throw new Error(cand?.finishReason ? `Gemini returned no text (${cand.finishReason}).` : "Gemini returned an empty answer.");
  return { text: out, tokens: data.usageMetadata?.totalTokenCount || 0 };
}

async function harborCall(key, model, system, text) {
  const data = await http("harbor", `${HARBOR}/chat/completions`, key, {
    model,
    messages: [{ role: "system", content: system }, { role: "user", content: text }]
  });
  const msg = data.choices?.[0]?.message;
  const out = (typeof msg?.content === "string" ? msg.content : (msg?.content || []).map(p => p.text || "").join("")).trim();
  if (!out) throw new Error(`Token Harbor returned an empty answer${data.choices?.[0]?.finish_reason ? ` (${data.choices[0].finish_reason})` : ""}.`);
  return { text: out, tokens: data.usage?.total_tokens || 0 };
}

const modelMissing = e => e.status === 404 || (e.status === 400 && /model/i.test(e.raw || "") && !/key/i.test(e.raw || ""));

async function pickModel(provider, key) {
  if (provider === "harbor") {
    const data = await http("harbor", `${HARBOR}/models`, key);
    const ids = (data.data || []).map(m => m.id);
    return ["deepseek-v4.1-flash:free", "deepseek-v4-flash:free", "mimo-v2.6-flash:free", "mimo-v2.5:free"].find(n => ids.includes(n))
      || ids.find(n => /:free$/.test(n)) || ids.find(n => /flash/.test(n)) || ids[0] || null;
  }
  const data = await http("gemini", `${GEMINI}/models?pageSize=1000`, key);
  const names = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map(m => m.name.replace(/^models\//, ""))
    .filter(n => /flash/.test(n) && !/(image|tts|audio|live|embedding|vision|thinking|exp)/.test(n));
  return ["gemini-flash-latest", "gemini-flash-lite-latest"].find(n => names.includes(n)) || names.sort().reverse()[0] || null;
}

function client(s) {
  const provider = s.provider === "harbor" ? "harbor" : "gemini";
  const key = ((provider === "harbor" ? s.harborKey : s.apiKey) || "").trim();
  const modelKey = provider === "harbor" ? "harborModel" : "model";
  let model = ((provider === "harbor" ? s.harborModel : s.model) || DEFAULTS[modelKey]).trim();
  let tokens = 0;
  async function call(system, text, search) {
    const run = m => provider === "harbor" ? harborCall(key, m, system, text) : geminiCall(key, m, system, text, search);
    try {
      const r = await run(model); tokens += r.tokens; return tidy(r.text);
    } catch (e) {
      if (!modelMissing(e)) throw e;
      const alt = await pickModel(provider, key);
      if (!alt || alt === model) throw new Error(`Model "${model}" isn't available for this key, and no fallback model was found.`);
      model = alt;
      await chrome.storage.local.set({ [modelKey]: alt });
      const r = await run(model); tokens += r.tokens; return tidy(r.text);
    }
  }
  return { provider, key, call, get model() { return model; }, get tokens() { return tokens; } };
}

function parseJSON(t) {
  try { return JSON.parse(t); } catch {}
  const m = t.match(/\{[\s\S]*\}/);
  if (m) try { return JSON.parse(m[0]); } catch {}
  return null;
}

async function enhance(mode, text, tabId) {
  const s = await chrome.storage.local.get(DEFAULTS);
  const c = client(s);
  if (!c.key) throw new Error("NO_KEY");
  const step = (n, label) => setStatus(tabId, "working", label, `${n}/3`);
  let out;
  if (mode === "fix") {
    step(1, "Polishing your follow-up…");
    out = await c.call(fixPrompt(s), text, false);
  } else {
    step(1, "Step 1 of 3: analyzing what you typed…");
    const raw = await c.call(analyzePrompt(s, c.provider === "gemini"), text, c.provider === "gemini" && !!s.research);
    const analysis = parseJSON(raw);
    step(2, "Step 2 of 3: writing the prompt…");
    const draft = await c.call(writePrompt(s), `User's request (keep this exact topic): ${text}\n\nAnalysis:\n${analysis ? JSON.stringify(analysis, null, 2) : raw}`, false);
    step(3, "Step 3 of 3: humanizing…");
    out = await c.call(HUMANIZE, draft, false).catch(() => draft);
    if (!keepsTopic(text, out) && keepsTopic(text, draft)) out = draft;
  }
  out = out.replace(/\n*Non-negotiable rules[\s\S]*$/i, "").trim();
  if (mode === "full" && !keepsTopic(text, out)) out = `What I want: ${userAsk(text)}.\n\n${out}`;
  const bad = violations(out, s);
  if (bad.length) {
    try {
      out = await c.call(`You edit prompts so they obey these rules:\n${rulesBlock(s.rules)}\nRemove or replace every mention of ${bad.join(", ")} with a plain HTML, CSS and JavaScript alternative. Change nothing else: keep the wording, voice, structure and every other detail. Output only the edited text, with no preamble and no rules section.`, out, false);
      out = out.replace(/\n*Non-negotiable rules[\s\S]*$/i, "").trim();
    } catch {}
  }
  const tail = mode === "fix"
    ? `Please keep following these rules:\n${rulesBlock(s.rules).split("\n").slice(1).join("\n")}`
    : rulesBlock(s.rules);
  return { text: `${out}\n\n${tail}`, model: c.model, provider: c.provider, tokens: c.tokens, fixed: bad };
}

async function test(provider, key, model) {
  const c = client({ provider, apiKey: key, harborKey: key, model, harborModel: model, rules: DEFAULTS.rules });
  await c.call("Reply with exactly: OK", "ping", false);
  return { model: c.model };
}

const BADGE = {
  working: { text: "…", color: "#1a73e8" },
  done: { text: "✓", color: "#188038" },
  offline: { text: "T", color: "#e37400" },
  error: { text: "!", color: "#c5221f" }
};
async function setStatus(tabId, state, detail, badgeText) {
  const b = BADGE[state] || BADGE.done;
  const title = {
    working: `Prompt Polisher: ${detail || "working…"}`,
    done: `Prompt Polisher: ${detail || "polished"}`,
    offline: `Prompt Polisher: used the built-in template. ${detail}`,
    error: `Prompt Polisher: ${detail}`
  }[state] || "Prompt Polisher";
  try {
    const opts = tabId != null ? { tabId } : {};
    await chrome.action.setBadgeBackgroundColor({ ...opts, color: b.color });
    await chrome.action.setBadgeText({ ...opts, text: badgeText || b.text });
    await chrome.action.setTitle({ ...opts, title });
    if (state !== "working") await chrome.storage.local.set({ lastStatus: { state, detail, at: Date.now() } });
    if (state === "done") setTimeout(() => chrome.action.setBadgeText({ ...opts, text: "" }).catch(() => {}), 5000);
  } catch {}
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tabId = sender.tab?.id;
  const done = p => p.then(r => reply({ ok: true, ...r })).catch(e => reply({ ok: false, error: e.message }));
  if (msg?.type === "enhance") { done(enhance(msg.mode, msg.text, tabId)); return true; }
  if (msg?.type === "status") { setStatus(tabId, msg.state, msg.detail); reply({ ok: true }); return; }
  if (msg?.type === "test") { done(test(msg.provider, (msg.key || "").trim(), (msg.model || "").trim())); return true; }
});
