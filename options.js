const $ = id => document.getElementById(id);
const fields = ["apiKey", "model", "id", "template", "fixTemplate"];
const timers = {};

function show(s) { fields.forEach(f => ($(f).value = s[f] || "")); }
function flash(el, msg, bad, keep) {
  clearTimeout(timers[el]);
  $(el).textContent = msg;
  $(el).classList.toggle("bad", !!bad);
  if (!bad && !keep) timers[el] = setTimeout(() => ($(el).textContent = ""), 3000);
}
function check() {
  const missing = ["{TASK}"].filter(t => !$("template").value.includes(t))
    .concat(["{FIXES}"].filter(t => !$("fixTemplate").value.includes(t)));
  return missing.length ? `Your templates are missing ${missing.join(" and ")}.` : "";
}

chrome.storage.local.get(DEFAULTS, show);

let saveTimer;
["apiKey", "model"].forEach(f => $(f).addEventListener("input", () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    chrome.storage.local.set({ [f]: $(f).value.trim() }, () => flash("keyStatus", f === "apiKey" ? "Key saved" : "Model saved"));
  }, 250);
}));

$("toggleKey").addEventListener("click", () => {
  const hidden = $("apiKey").type === "password";
  $("apiKey").type = hidden ? "text" : "password";
  $("toggleKey").textContent = hidden ? "Hide" : "Show";
  $("toggleKey").setAttribute("aria-label", hidden ? "Hide key" : "Show key");
});

$("test").addEventListener("click", () => {
  const key = $("apiKey").value.trim();
  if (!key) return flash("keyStatus", "Paste your key first.", true);
  $("test").disabled = true;
  flash("keyStatus", "Testing…", false, true);
  chrome.runtime.sendMessage({ type: "test", key, model: $("model").value.trim() || DEFAULTS.model }, r => {
    $("test").disabled = false;
    if (chrome.runtime.lastError || !r) return flash("keyStatus", "Couldn't reach the extension. Reload it at chrome://extensions.", true);
    if (!r.ok) return flash("keyStatus", r.error, true);
    $("model").value = r.model;
    chrome.storage.local.set({ apiKey: key, model: r.model });
    flash("keyStatus", `✓ Key works with ${r.model}`, false, true);
  });
});

$("save").addEventListener("click", () => {
  const warn = check();
  if (warn) return flash("status", warn, true);
  const s = {};
  fields.forEach(f => (s[f] = $(f).value.trim() || DEFAULTS[f]));
  chrome.storage.local.set(s, () => flash("status", "Saved"));
});

$("reset").addEventListener("click", () => {
  ["id", "template", "fixTemplate"].forEach(f => ($(f).value = DEFAULTS[f]));
  flash("status", "Defaults restored. Click Save to keep them.", false, true);
});
