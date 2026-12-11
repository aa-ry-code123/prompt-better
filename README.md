# Prompt Polisher

Type a rough prompt and press Ctrl+P. Gemini, on its free API, sharpens the prompt, your rules are added, and the result is pasted back into the box.

## Install
1. Unzip, open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose the `prompt-polisher` folder.

## Set up
1. Click the extension icon.
2. Paste a free Gemini API key from aistudio.google.com/apikey. It saves automatically.
3. Click **Test key**.

## Use
- Type a short task in any chat box (Gemini, ChatGPT and others) and press **Ctrl+P** (**Cmd+P** on Mac). Gemini turns your task into a clear spec, then the box fills with your full rules prompt, your ID and that spec. Without a key, your rules are still added. Check it, then send it as usual.
- **Later messages in the same chat:** type your fixes, one per line, then press Ctrl+P. They become a numbered fix request.
- Start a message with `/full` or `/fix` to force a mode.
- Click **Undo** in the pop-up to get your original text back.
- Ctrl+P only works this way while your cursor is in a text box. Everywhere else it still prints.

Edit your ID and rules from the extension's icon.
