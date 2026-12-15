const DEFAULT_RULES = `Only a one-page website.
Code only in vanilla HTML, CSS and JavaScript.`;

const DEFAULTS = {
  provider: "gemini",
  apiKey: "",
  model: "gemini-flash-latest",
  harborKey: "",
  harborModel: "deepseek-v4.1-flash:free",
  rules: DEFAULT_RULES,
  autoSend: true,
  research: true,
  addFeatures: true,
  glass: true
};

const activeKey = s => ((s.provider === "harbor" ? s.harborKey : s.apiKey) || "").trim();
const providerName = s => s.provider === "harbor" ? "Token Harbor" : "Gemini";

const ruleList = rules => (rules || DEFAULT_RULES).split(/\n+/).map(r => r.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);

function derivedRules(rules) {
  const list = ruleList(rules);
  const all = list.join(" ").toLowerCase();
  const extra = [];
  if (/one[- ]?page|single[- ]?page|1[- ]page/.test(all)) extra.push("Everything lives on one single HTML page: sections linked by in-page anchor navigation, with no extra pages, routes or page reloads.");
  if (/vanilla|plain|pure/.test(all)) extra.push("No frameworks, libraries, CDNs, build tools, external fonts or icon packs (no React, Vue, Tailwind, Bootstrap, jQuery, GSAP, Three.js and so on). Use system font stacks, inline SVG and emoji.");
  return list.concat(extra);
}

function rulesBlock(rules) {
  return "Non-negotiable rules (follow every one exactly):\n" + derivedRules(rules).map((r, i) => `${i + 1}. ${r}`).join("\n");
}

const STOP = new Set("make build create design develop want need please with that this from into about using for the and a an of to in on my me i its it be is are website site web page app application one simple nice good best cool modern".split(" "));
function topicWords(text) {
  return [...new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])].filter(w => w.length > 2 && !STOP.has(w));
}
function keepsTopic(text, out) {
  const words = topicWords(text);
  if (!words.length) return true;
  const o = out.toLowerCase();
  const hits = words.filter(w => o.includes(w.replace(/s$/, "")));
  return hits.length >= Math.ceil(words.length / 2);
}
const userAsk = text => text.replace(/[.!?]+$/, "");
const subject = text => userAsk(text).replace(/^(please\s+)?(can you\s+)?(make|build|create|design|develop|code|write|generate)\s+(me\s+|us\s+)?/i, "").replace(/^(a|an|the)\s+/i, m => m.toLowerCase());

const KINDS = [
  { re: /split|share (the )?(bill|cost|expense)|\bbill\b|expense shar/i, app: true, name: "bill splitter", features: [
    "Add and remove people by name, starting with 2 people.",
    "Add bill items with a name and price, and tick which people shared each item.",
    "Tax and tip as a percentage or a fixed amount, shared out in proportion to what each person ordered.",
    "Switch between splitting equally and splitting by item.",
    "Per-person totals that update live as I type, rounded to 2 decimals, with any leftover paisa or cent given to one person so the totals always add up to the bill exactly.",
    "A currency selector (₹, $, €, £), defaulting to ₹.",
    "A \"Copy summary\" button that copies a clean text breakdown ready to paste into WhatsApp.",
    "Remember the last split in localStorage (wrapped in try/catch), and a Reset button that clears everything."
  ] },
  { re: /calculat|\bcalc\b|\bbmi\b|\bemi\b|loan|interest|convert|\btip\b|percentage|\bage\b|\bgpa\b|grade/i, app: true, name: "calculator", features: [
    "Clearly labelled inputs with units, sensible defaults and the exact standard formula.",
    "Results that update live as I type, rounded to 2 decimals, with a short plain-language explanation of what the result means.",
    "A history of the last 5 results, saved in localStorage (wrapped in try/catch).",
    "A Copy result button and a Reset button.",
    "Enter calculates, and every input shows a clear inline message for empty, zero, negative, non-numeric or extreme values."
  ] },
  { re: /to-?do|\btasks?\b|habit|tracker|\btrack\b|budget|expense|planner|\bnotes?\b|journal|kanban/i, app: true, name: "tracker", features: [
    "Add, edit, complete and delete entries, with keyboard support (Enter to add, Escape to cancel).",
    "Filters and sorting, plus a live summary such as totals, a progress bar or a streak.",
    "Everything saved in localStorage (wrapped in try/catch) so it survives a refresh.",
    "A friendly empty state, undo for deletions, and export to a .json or .csv download.",
    "Clear inline validation for empty or invalid input."
  ] },
  { re: /game|quiz|puzzle|tic.?tac|snake|memory|trivia|guess|wordle|flappy|pong|2048/i, app: true, name: "game", features: [
    "Start, pause and restart, with clear win and lose screens.",
    "Score and best score, saved in localStorage (wrapped in try/catch).",
    "Easy, medium and hard difficulty.",
    "Keyboard and touch controls, and a short \"How to play\" panel.",
    "Sound off by default with a mute toggle, and smooth 60fps animation with requestAnimationFrame."
  ] },
  { re: /portfolio|resume|\bcv\b|personal site|about me/i, app: false, name: "portfolio", features: [
    "A bold hero with my name, role and a one-line pitch, plus a clear call to action.",
    "A projects grid with category filters, and a detail view for each project.",
    "Skills, a short about section and a timeline of my experience.",
    "A contact form with inline validation that opens a pre-filled email (mailto), since there's no backend."
  ] },
  { re: /restaurant|cafe|café|bakery|shop|store|salon|gym|clinic|hotel|agency|startup|landing|brand|business|event|wedding|school|course/i, app: false, name: "business site", features: [
    "A hero with a clear headline, the main offer and one strong call-to-action button.",
    "An about or story section, and the menu, products or services with prices in a tidy grid.",
    "Placeholder testimonials (clearly marked as samples) and an FAQ accordion.",
    "Location, hours and contact details, plus an order or booking form with inline validation."
  ] }
];

function offlinePrompt(mode, text, s) {
  const rules = rulesBlock(s.rules);
  if (mode === "fix") return `${text}\n\nPlease fix this and send the complete updated code, not snippets.\n\n${rules.replace(/^Non-negotiable rules \(follow every one exactly\):/, "Keep following these rules:")}`;
  const kind = KINDS.find(k => k.re.test(text));
  const isApp = kind ? kind.app : false;
  const ask = userAsk(text);
  const intro = isApp
    ? `What I want: ${ask}.\n\nPlease build exactly this, ${subject(text)}, as a polished, single-page web app. The working ${kind.name} is the star: it sits front and centre on the first screen, ready to use straight away, not hidden below a marketing page.`
    : `What I want: ${ask}.\n\nPlease build exactly this, ${subject(text)}, as a polished, single-page website that feels like a 2026 award winner, with a clear story from the first screen to the last.`;
  const features = (kind ? kind.features : [
    "A clear hero that says what this is in one line, with one main call to action.",
    "The core feature or content front and centre, fully working.",
    "3 to 5 well-organised sections linked from a sticky nav bar."
  ]).map((f, i) => `${i + 1}. ${f}`).join("\n");
  const look = [
    s.glass ? "Glassmorphism: frosted glass panels (backdrop-filter: blur(12–16px) saturate(170%) with the -webkit- prefix, a translucent background, a thin light border, a 16–24px radius and a soft shadow) floating over a vivid, slowly drifting gradient with 2–3 blurred colour blobs. Glass only on floating layers and never glass inside glass. Use a near-opaque fallback outside @supports, and solid panels for prefers-reduced-transparency." : "A clean, modern look with a confident colour palette and generous whitespace.",
    "Bold, fluid typography with clamp(), using system font stacks.",
    isApp ? "Smooth micro-interactions: hover 100–150ms ease-out, press 100ms, and results that animate in gently. Animate only transform and opacity." : "Scroll-reveal animations with IntersectionObserver, staggered by 50–100ms, plus polished hover micro-interactions. Animate only transform and opacity.",
    "A dark/light toggle that starts from the system setting, built on CSS custom properties."
  ].map(l => `- ${l}`).join("\n");
  const quality = [
    "Fully responsive from 320px phones up, with buttons at least 44px tall.",
    "Accessible: a <label> for every input, visible :focus-visible rings, 4.5:1 text contrast, full keyboard use, aria-live on results, and prefers-reduced-motion respected.",
    "Never show NaN, Infinity or undefined, and produce zero console errors.",
    "Send the complete, working code in one go."
  ].map(l => `- ${l}`).join("\n");
  return `${intro}\n\nWhat it should do:\n${features}\n\nLook and feel:\n${look}\n\nQuality:\n${quality}\n- Stay on exactly this project (${subject(text)}) and don't change the topic.\n\n${rules}`;
}
