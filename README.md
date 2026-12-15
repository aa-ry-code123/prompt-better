# Prompt Polisher

Write a rough idea in any AI chat box and press **Ctrl+P** (**⌘+P** on Mac). The extension then works in three steps, with no pop-ups:

1. **Analyze:** it works out exactly what you typed: the topic in your words, whether it's an app or a site, who it's for, every requirement, the inputs and formulas, edge cases and extra features. With Gemini, it also researches the topic with live Google Search.
2. **Write:** it turns that analysis into a detailed prompt, using a built-in playbook from glassmorphism research and the top sites of 2025–2026 (Awwwards Sites of the Year: Lando Norris by OFF+BRAND and Messenger by abeto).
3. **Humanize:** it rewrites the prompt so it reads like a real person wrote it, keeping every detail.

Then it **guarantees your rules** (added word for word as "Non-negotiable rules", with any framework or library mention removed), makes sure **your topic is never changed**, and **sends it**.

While it works, the extension icon shows **1/3**, **2/3** and **3/3**, then **✓** (done), **T** (built-in template, used with no key or when the AI fails) or **!** (error). Hover over the icon for details, such as the model used and tokens spent.

### Providers
- **Google Gemini:** a free key from aistudio.google.com/apikey. Supports live Google Search research.
- **Token Harbor** ([tokenharbor.ai](https://tokenharbor.ai)): one OpenAI-compatible key for GPT, Claude, Gemini, DeepSeek and more. The default model is `deepseek-v4.1-flash:free` (free tier). You can type any Token Harbor model ID in settings, such as `glm-5.3`, `gemini-3.8-flash` or `claude-sonnet-5.5`. If the model isn't available, the extension switches to a free one.

Default rules:
- Only a one-page website.
- Code only in vanilla HTML, CSS and JavaScript.

## Install
1. On this page, click **Code → Download ZIP** and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder, the one with `manifest.json` in it.

## Set up (once)
1. Click the extension's icon (pin it from the puzzle-piece menu first).
2. Choose a provider (Gemini or Token Harbor) and paste its key. It saves as soon as you paste it and stays only in your browser. It is never in this repo.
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
