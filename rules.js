const DEFAULT_RULES = `Only a one-page website.
Code only in vanilla HTML, CSS and JavaScript.`;

const DEFAULTS = {
  apiKey: "",
  model: "gemini-flash-latest",
  rules: DEFAULT_RULES,
  autoSend: true,
  research: true,
  addFeatures: true,
  glass: true
};

const ruleList = rules => (rules || DEFAULT_RULES).split(/\n+/).map(r => r.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);
