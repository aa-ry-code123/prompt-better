importScripts("rules.js");

const API = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 45000;

const SYS = {
  full: `You turn a rough task into a precise build specification for a timed front-end competition. The app is a single page built with vanilla HTML, CSS and JavaScript.

Write the specification like this:
1. One opening sentence: what the app is and what it does for the user.
2. "Inputs:" then one line per input with its label, type, unit, default and valid range.
3. "Calculations:" then each exact formula with units. Say the rounding where it matters.
4. "Outputs:" what is shown, in what format and when it updates.
5. "Features:" every required feature as a numbered list.
6. "Edge cases:" the edge cases that matter for this specific app and the exact message or behaviour for each.

Rules:
- Keep every requirement, number, unit, name and wording detail from the original exactly. Never drop, soften or change one.
- Where the task is vague, choose the most standard, sensible interpretation and state it plainly. Use well-known formulas and real thresholds (for example, WHO BMI categories).
- Add only what the app clearly needs to work. Do not invent big new features.
- Do not repeat general rules about frameworks, file names, layout, dark mode, accessibility, responsiveness or code style. They are given separately.
- Write in the same language as the task.
Output only the specification in plain text, with no markdown symbols, no code and no preamble.`,
  fix: `You turn rough bug reports and change requests for a small HTML/CSS/JS web app into a precise fix list.
- One numbered item per issue (1., 2., 3.). Each item says what is wrong now and exactly what it should do instead.
- Keep every issue the user mentioned and add none of your own.
- Keep any specific values, names or wording the user gave.
- Write in the same language as the request.
Output only the numbered list in plain text, with no markdown symbols and no preamble.`
};

function friendly(status, msg, reason) {
  const m = `${reason || ""} ${msg || ""}`;
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(m)) return "Google rejected this key type (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). Create a new key in AI Studio and paste it again.";
  if (/API_KEY_INVALID|API key not valid/i.test(m)) return "This API key isn't valid. Copy it again from aistudio.google.com/apikey.";
  if (status === 401) return "Google didn't accept this key (401). Create a new key in AI Studio and try again.";
  if (status === 403) return "This key isn't allowed to use the Gemini API (403). In AI Studio, check that the key has no restrictions that block the Gemini API.";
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
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function generate(key, model, system, text) {
  const data = await request(`models/${encodeURIComponent(model)}:generateContent`, key, {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text }] }]
  });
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
  const sys = SYS[mode] || SYS.full;
  return withFallback(key, (s.model || DEFAULTS.model).trim(), m => generate(key, m, sys, text));
}

async function test(key, model) {
  return withFallback(key, model || DEFAULTS.model, m => generate(key, m, "Reply with exactly: OK", "ping"));
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const done = p => p.then(r => reply({ ok: true, ...r })).catch(e => reply({ ok: false, error: e.message }));
  if (msg?.type === "enhance") { done(enhance(msg.mode, msg.text)); return true; }
  if (msg?.type === "test") { done(test((msg.key || "").trim(), (msg.model || "").trim())); return true; }
});

chrome.runtime.onInstalled.addListener(d => {
  if (d.reason === "install") chrome.runtime.openOptionsPage();
});
