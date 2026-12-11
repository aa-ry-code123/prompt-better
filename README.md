# Prompt Polisher

A Chrome extension for prompt-engineering competitions. Write a rough prompt in any chat box and press **Ctrl+P** (**⌘+P** on Mac). Gemini turns it into a clear spec, your rules are wrapped around it, and the result is pasted back for you to check and send.

It works on Gemini, Google AI Studio, ChatGPT, Claude and any other site with a text box.

## Install
1. On this page, click **Code → Download ZIP** and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder, the one that contains `manifest.json`.

## Set up (once)
1. The settings page opens on its own. You can also click the extension's icon to open it.
2. Paste a free Gemini API key from **aistudio.google.com/apikey**. Both the new `AQ.` keys and the older `AIza` keys work. The key saves as soon as you paste it and stays only in your browser. It is never in this repo.
3. Click **Test key**. You should see "✓ Key works with gemini-flash-latest".

## Use
| You type | You get |
|---|---|
| A task in a **new chat**, e.g. `bmi calculator kg cm with category` | Your full rules prompt with your ID, and Gemini's sharpened spec of the task |
| Fixes in a chat that's **already going**, one per line | A numbered fix request that asks for all 3 files in full again |
| `/full …` or `/fix …` | That mode, wherever you are |

- Click **Undo** in the pop-up to restore what you typed.
- The **✨ Enhance** button above the text box does the same as Ctrl+P.
- With no key, or if Gemini fails, your rules are still added and the pop-up says why.
- Ctrl+P is only taken over while your cursor is in a text box. Everywhere else it still prints.

## Troubleshooting
- **401 ACCESS_TOKEN_TYPE_UNSUPPORTED:** Google is rejecting this key type for your account. Create a new key in AI Studio and paste it again.
- **"Free-tier limit reached":** wait about a minute. The free tier allows a limited number of requests per minute.
- **Nothing happens on a page that was already open:** refresh it after you install or update the extension.

## Files
- `manifest.json`: the extension's setup
- `rules.js`: the default rules prompt, fix template and settings
- `background.js`: Gemini API calls, error messages and model fallback
- `content.js` / `content.css`: Ctrl+P, the Enhance button and the pop-up on web pages
- `options.html` / `options.js`: the settings page
