# Prompt Polisher

Write a rough idea in any AI chat box and press **Ctrl+P** (**⌘+P** on Mac). The extension then does all of this on its own:

1. **Analyzes** what you're asking for and who it's for.
2. **Researches** the topic with Google Search: how the best sites of that kind work, and the real data or formulas they need.
3. **Adds new features** that fit, without breaking your rules.
4. **Designs it like a 2025–2026 award winner.** The extension has a built-in playbook from researching glassmorphism and the top sites of 2025–2026 (Awwwards Sites of the Year: Lando Norris by OFF+BRAND and Messenger by abeto; Scout Motors; Bruno Simon's 2026 portfolio):
   - **Glassmorphism done right:** frosted panels (`backdrop-filter: blur(12–16px) saturate(160–180%)` plus the `-webkit-` prefix) over a vivid animated gradient, thin light borders and soft shadows. Glass only on floating layers, never nested, with 4.5:1 text contrast, `@supports` fallbacks, and `prefers-reduced-transparency` and `prefers-contrast` support.
   - **Award-site craft, in vanilla code:** bold fluid typography, scroll reveals with IntersectionObserver and CSS scroll-driven animations, bento grids, a sticky glass nav, pointer-tilt cards, a canvas background effect and tuned micro-interaction timings (100–250ms, never linear).
   - **Fast and accessible:** LCP under 2.5s, INP under 200ms, CLS under 0.1, a skip link, focus rings, reduced-motion support and dark/light themes.
5. **Applies your rules**, which by default are:
   - Only a one-page website.
   - Code only in vanilla HTML, CSS and JavaScript.
6. **Polishes and humanizes** the prompt so it reads like a clear, natural brief from a person.
7. **Guarantees your rules.** Your rules are added word for word at the end of every prompt as "Non-negotiable rules". If Gemini mentions a framework or library (React, Tailwind, GSAP, Three.js, a CDN and so on), a second pass removes it before sending.
8. **Sends it** for you.

It works on Gemini, Google AI Studio, ChatGPT, Claude and other chat sites. It uses Google's free Gemini API.

## Install
1. On this page, click **Code → Download ZIP** and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder, the one with `manifest.json` in it.

## Set up (once)
1. Click the extension's icon (pin it from the puzzle-piece menu first).
2. Paste a free key from **aistudio.google.com/apikey**. Both `AQ.` and `AIza` keys work. The key saves as soon as you paste it and stays only in your browser. It is never in this repo.
3. Click **Test key**.
4. Optional: edit your rules (one per line), or turn research, new features, the glassmorphism design or auto-send on or off.

## Use
- **New chat:** type your idea, e.g. `bakery website with menu and order form`, and press Ctrl+P.
- **Chat already going:** type what to fix or change and press Ctrl+P. It becomes a clear, polite follow-up that asks for the complete updated code and reminds the AI of your rules.
- `/full …` or `/fix …` at the start of a message chooses the mode yourself.
- **No pop-ups.** The extension icon shows what happened: **✓** means Gemini polished the prompt, **T** means the built-in template was used (no key, or Gemini failed), and **!** means an error. Hover over the icon, or open settings, for details. Press Ctrl+Z in the chat box to undo.
- **Built-in template:** without Gemini, the extension still writes a structured prompt. It recognizes bill splitters, calculators, trackers, games, portfolios and business sites, and adds the right features, a glass design, quality checks and your rules.
- Ctrl+P is only taken over while your cursor is in a text box. Everywhere else it still prints.

## Troubleshooting
- **401 ACCESS_TOKEN_TYPE_UNSUPPORTED:** Google rejected this key type for your account. Create a new key in AI Studio.
- **"Free-tier limit reached":** wait about a minute. Research uses Google Search, which has its own free daily limit. If you run out, turn research off in settings.
- **Not sending on some site:** turn off auto-send and press the site's send button yourself.
- **Nothing happens on a page that was already open:** refresh it after you install or update the extension.

## Files
- `manifest.json`: the extension's setup
- `rules.js`: the default rules and settings
- `background.js`: the instructions sent to Gemini, the API calls, error messages and model fallback
- `content.js` / `content.css`: Ctrl+P, the Enhance button, auto-send and the pop-up
- `options.html` / `options.js`: the settings page
