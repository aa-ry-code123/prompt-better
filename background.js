importScripts("rules.js");

const SYS = {
  full: `You sharpen task descriptions for a timed front-end build competition. The user gives a rough task. Rewrite it as a clear, complete, unambiguous specification for a single-page vanilla HTML/CSS/JS app.
- Start with one sentence stating what the app is and who it is for.
- Then list every required feature as numbered items.
- For every input give its label, unit and valid range. State exact formulas with units, and say exactly what is shown as output.
- Cover the edge cases that matter for this specific app.
- Keep every detail from the original exactly. Never drop or change a requirement. Add only what is clearly needed for the app to work; do not invent big new features.
- Do not restate general rules (frameworks, file names, responsiveness, dark mode, general validation, code style): those are covered elsewhere.
Output only the specification as plain text. No markdown headings, no code, no preamble.`,
  fix: `You turn rough fix requests for a small HTML/CSS/JS web app into a precise numbered list. Each item states what is wrong and the exact expected behaviour. Keep every item the user mentioned and add none. Output only the numbered list (1., 2., ...), with no preamble.`
};

async function callGemini(key, model, system, text) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: { temperature: 0.3 }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Gemini error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const out = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought && p.text).map(p => p.text).join("").trim();
  if (!out) throw new Error("Gemini returned an empty answer.");
  return out.replace(/^```\w*\n?|```$/g, "").trim();
}

async function pickFlashModel(key) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } });
  const data = await res.json().catch(() => ({}));
  const names = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map(m => m.name.replace(/^models\//, ""))
    .filter(n => /flash/.test(n) && !/(image|tts|audio|live|embedding|vision|exp)/.test(n));
  return names.find(n => n === "gemini-flash-latest") || names.sort().reverse()[0] || null;
}

async function enhance(mode, text) {
  const s = await chrome.storage.local.get(DEFAULTS);
  if (!s.apiKey) throw new Error("NO_KEY");
  const sys = SYS[mode] || SYS.full;
  try {
    return await callGemini(s.apiKey, s.model || DEFAULTS.model, sys, text);
  } catch (e) {
    if (e.status !== 404 && e.status !== 400) throw e;
    const m = await pickFlashModel(s.apiKey);
    if (!m || m === s.model) throw e;
    await chrome.storage.local.set({ model: m });
    return await callGemini(s.apiKey, m, sys, text);
  }
}

chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg?.type === "enhance") {
    enhance(msg.mode, msg.text).then(text => reply({ ok: true, text })).catch(e => reply({ ok: false, error: e.message }));
    return true;
  }
  if (msg?.type === "test") {
    callGemini(msg.key, msg.model, "Reply with the single word OK.", "ping")
      .then(() => reply({ ok: true }))
      .catch(async e => {
        if (e.status === 404 || e.status === 400) {
          const m = await pickFlashModel(msg.key).catch(() => null);
          if (m) return reply({ ok: true, model: m });
        }
        reply({ ok: false, error: e.message });
      });
    return true;
  }
});
