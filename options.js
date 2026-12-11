const $ = id => document.getElementById(id);
const fields = ["apiKey", "model", "id", "template", "fixTemplate"];

function show(s) { fields.forEach(f => ($(f).value = s[f] || "")); }
function flash(el, m, bad) {
  $(el).textContent = m;
  $(el).classList.toggle("bad", !!bad);
  if (!bad) setTimeout(() => ($(el).textContent = ""), 3000);
}

chrome.storage.local.get(DEFAULTS, show);

["apiKey", "model"].forEach(f => $(f).addEventListener("input", () => {
  chrome.storage.local.set({ [f]: $(f).value.trim() }, () => flash("keyStatus", f === "apiKey" ? "Key saved" : "Model saved"));
}));

$("test").addEventListener("click", () => {
  const key = $("apiKey").value.trim();
  if (!key) return flash("keyStatus", "Paste a key first.", true);
  flash("keyStatus", "Testing…");
  chrome.runtime.sendMessage({ type: "test", key, model: $("model").value.trim() || DEFAULTS.model }, r => {
    if (chrome.runtime.lastError || !r) return flash("keyStatus", "Couldn't reach the extension.", true);
    if (!r.ok) return flash("keyStatus", "Failed: " + r.error, true);
    if (r.model) { $("model").value = r.model; chrome.storage.local.set({ model: r.model }); }
    flash("keyStatus", "Key works ✓" + (r.model ? ` (using ${r.model})` : ""));
  });
});

$("save").addEventListener("click", () => {
  const s = {};
  fields.forEach(f => (s[f] = $(f).value.trim() || DEFAULTS[f]));
  chrome.storage.local.set(s, () => flash("status", "Saved"));
});

$("reset").addEventListener("click", () => {
  ["id", "template", "fixTemplate"].forEach(f => ($(f).value = DEFAULTS[f]));
  flash("status", "Defaults restored. Click Save to keep them.");
});
