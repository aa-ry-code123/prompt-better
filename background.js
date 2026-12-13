importScripts("rules.js");

const API = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 60000;

function systemPrompt(mode, s) {
  const rules = ruleList(s.rules).map((r, i) => `${i + 1}. ${r}`).join("\n");
  const voice = `Write it the way a thoughtful person would brief a skilled developer: natural, warm and specific, in the first person ("I want…", "Please make sure…"). Use short paragraphs, and a short list only where it really helps. Avoid robotic or AI-sounding filler words such as "delve", "elevate", "seamless", "robust", "cutting-edge" and "in today's world".`;
  if (mode === "fix") {
    return `The user is in an ongoing chat with an AI that is building a website for them. They have written a rough follow-up message (fixes, changes or additions). Rewrite it into one clear, polished, human-sounding message.

- Keep every issue and request the user mentioned, with their exact values and names. Add nothing they didn't ask for.
- For each fix, say what is wrong now and exactly what it should do instead.
- End by asking for the complete updated code (not partial snippets), and briefly remind it to keep following these rules:
${rules}
- ${voice}
- Write in the same language as the user.
Output only the final message, ready to send. No preamble, no headings, no markdown symbols, no quotes around it.`;
  }
  const steps = [
    "Analyze the request: work out what the website is, who it is for and what the user really wants from it.",
    s.research ? "Research: use Google Search to check how the best real websites of this kind work, what features users expect and any real data, formulas or standards the site needs. Use what you learn; don't mention the research or cite sources in the prompt." : null,
    s.addFeatures ? "Add 3 to 5 genuinely useful features that fit the purpose and make the site stand out. They must never break or conflict with the rules or with what the user asked for." : null,
    "Apply the rules: state every rule clearly in the prompt so the developer cannot miss it.",
    `Polish and humanize: ${voice}`
  ].filter(Boolean).map((t, i) => `${i + 1}. ${t}`).join("\n");
  return `You are an expert prompt writer. The user gives you a rough idea for a website. Turn it into one polished, ready-to-send prompt for an AI developer who will build it.

Work through these steps:
${steps}

Rules the website must follow (never break, weaken or drop any of them):
${rules}

Also:
- Keep every detail the user gave (names, numbers, colours, wording) exactly.
- Be specific about the layout, sections, content, interactions and edge cases, so the developer can build it right on the first try.
- Ask for complete, working code.
- Write in the same language as the user.
Output only the final prompt. No preamble, no headings, no markdown symbols, no quotes around it.`;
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
  return withFallback(key, (s.model || DEFAULTS.model).trim(), m => generate(key, m, sys, text, search));
}

async function test(key, model) {
  return withFallback(key, model || DEFAULTS.model, m => generate(key, m, "Reply with exactly: OK", "ping", false));
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const done = p => p.then(r => reply({ ok: true, ...r })).catch(e => reply({ ok: false, error: e.message }));
  if (msg?.type === "enhance") { done(enhance(msg.mode, msg.text)); return true; }
  if (msg?.type === "test") { done(test((msg.key || "").trim(), (msg.model || "").trim())); return true; }
});

chrome.runtime.onInstalled.addListener(d => {
  if (d.reason === "install") chrome.runtime.openOptionsPage();
});
