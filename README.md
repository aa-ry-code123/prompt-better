# Prompt Polisher

Write a rough idea in any AI chat box and press **Ctrl+P** (**⌘+P** on Mac). The extension then does all of this on its own:

1. **Analyzes** what you're asking for and who it's for.
2. **Researches** the topic with Google Search: how the best sites of that kind work, and the real data or formulas they need.
3. **Adds new features** that fit, without breaking your rules.
4. **Applies your rules**, which by default are:
   - Only a one-page website.
   - Code only in vanilla HTML, CSS and JavaScript.
5. **Polishes and humanizes** the prompt so it reads like a clear, natural brief from a person.
6. **Sends it** for you.

It works on Gemini, Google AI Studio, ChatGPT, Claude and other chat sites. It uses Google's free Gemini API.

## Install
1. On this page, click **Code → Download ZIP** and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder, the one with `manifest.json` in it.

## Set up (once)
1. The settings page opens by itself. You can also click the extension's icon.
2. Paste a free key from **aistudio.google.com/apikey**. Both `AQ.` and `AIza` keys work. The key saves as soon as you paste it and stays only in your browser. It is never in this repo.
3. Click **Test key**.
4. Optional: edit your rules (one per line), or turn research, new features or auto-send on or off.

## Use
- **New chat:** type your idea, e.g. `bakery website with menu and order form`, and press Ctrl+P.
- **Chat already going:** type what to fix or change and press Ctrl+P. It becomes a clear, polite follow-up that asks for the complete updated code and reminds the AI of your rules.
- `/full …` or `/fix …` at the start of a message chooses the mode yourself.
- If Gemini fails (for example, you've hit the free-tier limit), your rules are still added, but nothing is sent. Check the prompt, then send it yourself, or click **Undo**.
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
