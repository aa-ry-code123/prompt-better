const $ = id => document.getElementById(id);
const texts = ["apiKey", "model", "harborKey", "harborModel", "rules"];
const checks = ["research", "addFeatures", "glass", "autoSend"];
const timers = {};

function showProvider() {
  const harbor = $("provider").value === "harbor";
  $("geminiBox").hidden = harbor;
  $("harborBox").hidden = !harbor;
}
function show(s) {
  texts.forEach(f => ($(f).value = s[f] || ""));
  checks.forEach(f => ($(f).checked = !!s[f]));
  $("provider").value = s.provider === "harbor" ? "harbor" : "gemini";
  showProvider();
}
function flash(el, msg, bad, keep) {
  clearTimeout(timers[el]);
  $(el).textContent = msg;
  $(el).classList.toggle("bad", !!bad);
  if (!bad && !keep) timers[el] = setTimeout(() => ($(el).textContent = ""), 3000);
}

chrome.storage.local.get(DEFAULTS, show);
chrome.storage.local.get("lastStatus", ({ lastStatus: l }) => {
  if (!l) return;
  const what = { done: "✓", offline: "T Used the built-in template.", error: "! Something went wrong." }[l.state] || l.state;
  $("last").textContent = `Last run (${new Date(l.at).toLocaleString()}): ${what} ${l.detail || ""}`;
});

$("provider").addEventListener("change", () => {
  showProvider();
  chrome.storage.local.set({ provider: $("provider").value }, () => flash("keyStatus", "Provider saved"));
});

["apiKey", "model", "harborKey", "harborModel"].forEach(f => $(f).addEventListener("input", () => {
  clearTimeout(timers["in-" + f]);
  timers["in-" + f] = setTimeout(() => {
    chrome.storage.local.set({ [f]: $(f).value.trim() }, () => flash("keyStatus", /Key/.test(f) || f === "apiKey" ? "Key saved" : "Model saved"));
  }, 250);
}));

checks.forEach(f => $(f).addEventListener("change", () => {
  chrome.storage.local.set({ [f]: $(f).checked }, () => flash("status", "Saved"));
}));

document.querySelectorAll(".toggle").forEach(b => b.addEventListener("click", () => {
  const input = $(b.dataset.for);
  const hidden = input.type === "password";
  input.type = hidden ? "text" : "password";
  b.textContent = hidden ? "Hide" : "Show";
  b.setAttribute("aria-label", hidden ? "Hide key" : "Show key");
}));

$("test").addEventListener("click", () => {
  const provider = $("provider").value;
  const harbor = provider === "harbor";
  const key = $(harbor ? "harborKey" : "apiKey").value.trim();
  const modelField = harbor ? "harborModel" : "model";
  if (!key) return flash("keyStatus", "Paste your key first.", true);
  $("test").disabled = true;
  flash("keyStatus", "Testing…", false, true);
  chrome.runtime.sendMessage({ type: "test", provider, key, model: $(modelField).value.trim() || DEFAULTS[modelField] }, r => {
    $("test").disabled = false;
    if (chrome.runtime.lastError || !r) return flash("keyStatus", "Couldn't reach the extension. Reload it at chrome://extensions.", true);
    if (!r.ok) return flash("keyStatus", r.error, true);
    $(modelField).value = r.model;
    chrome.storage.local.set({ provider, [harbor ? "harborKey" : "apiKey"]: key, [modelField]: r.model });
    flash("keyStatus", `✓ Key works with ${r.model}`, false, true);
  });
});

$("save").addEventListener("click", () => {
  if (!ruleList($("rules").value).length) return flash("status", "Add at least one rule.", true);
  const s = { provider: $("provider").value };
  texts.forEach(f => (s[f] = $(f).value.trim() || DEFAULTS[f]));
  checks.forEach(f => (s[f] = $(f).checked));
  chrome.storage.local.set(s, () => flash("status", "Saved"));
});

$("reset").addEventListener("click", () => {
  $("rules").value = DEFAULTS.rules;
  flash("status", "Rules reset. Click Save to keep them.", false, true);
});
