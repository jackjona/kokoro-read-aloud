# Kokoro Read Aloud

A Chrome extension that reads highlighted text or whole pages aloud using [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) running locally on your Mac through [mlx-audio](https://github.com/Blaizzy/mlx-audio). 

## Features

- Highlight text, right-click, and choose "Read aloud"
- "Read this page" from the popup 
- Keyboard shortcut: `Alt+Shift+R` (`Option+Shift+R` on Mac) reads the current selection
- Pause, resume, skip, back, and stop, with the current passage shown in the popup
- Speed (0.5× to 2.5×) and volume, adjustable while audio plays
- Voice picker with preview, covering English (American and British), Spanish, French, Italian, Portuguese (Brazil), Hindi, Japanese, and Chinese
- Long text is split into sentences, and the next one is generated while the current one plays
- Light and dark mode support

## Requirements

- Apple Silicon Mac (M1/M2...)
- [uv](https://docs.astral.sh/uv/)
- Google Chrome (or another Chromium browser that supports Manifest V3)

## 1. Set up the server

```bash
mkdir -p ~/kokoro-mlx && cd ~/kokoro-mlx
uv venv --python 3.12
uv pip install mlx-audio "misaki[en]" soundfile \
  "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
```

Start the server:

```bash
uv run mlx_audio.server --host 127.0.0.1 --port 8000 --allowed-origins http://localhost:8000
```

`--host 127.0.0.1` keeps the server reachable only from your own machine. `--allowed-origins` stops ordinary websites from calling it. The extension isn't affected by this setting.

Test it (the first request is slow while the model loads):

```bash
curl --fail http://127.0.0.1:8000/v1/audio/speech \
  -H "Content-Type: application/json" \
  -d '{"model":"mlx-community/Kokoro-82M-bf16","input":"Hello from the server.","voice":"af_heart","response_format":"wav"}' \
  --output test.wav && afplay test.wav
```

The extension requests WAV audio, so **ffmpeg is not required**. The server defaults to MP3, which does need ffmpeg (`brew install ffmpeg`).

## 2. Install the extension

1. Unzip the download somewhere permanent. Chrome loads the extension from this folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `read-aloud` folder.
4. Optional: pin the extension from the puzzle-piece menu so the popup is always in the toolbar.

## Usage

| Action | How |
| --- | --- |
| Read a selection | Right-click, then **Read aloud** |
| Read a selection (keyboard) | `Alt+Shift+R` |
| Read the whole page | Popup, then **Read this page** |
| Pause, resume, skip, stop | Popup controls |
| Change voice, speed, volume | Popup sliders and menu (saved automatically) |

To change the shortcut, go to `chrome://extensions/shortcuts`.

## Other languages

Voices read text in their own language. They don't translate. Pick a voice that matches the text.

Spanish, French, Italian, Portuguese, and Hindi use the same install as English. Japanese and Chinese need extra packages:

```bash
cd ~/kokoro-mlx && uv pip install "misaki[ja,zh]"
```

Japanese may also need a dictionary download. If a voice fails, check the server log for the missing package.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Can't reach the server" | Make sure the server is running on port 8000. |
| Nothing plays at first | The first request loads the model and can take several seconds. |
| "Server returned 500" | Look at the server log. Missing language packages are the usual cause. |
| **Read this page** does nothing | Chrome blocks extensions on some pages (`chrome://` pages, the Web Store). The PDF viewer may also block it. |
| Reading stops after a long pause | Chrome can close the extension's audio page when paused for a long time. Start the reading again. |
| Changed code but nothing happened | Click the reload icon on the extension's card at `chrome://extensions`. |

## Notes

- The server address (`http://127.0.0.1:8000`) and model (`mlx-community/Kokoro-82M-bf16`) are fixed in `offscreen.js` and the manifest. Edit those to change them.
- Speed is applied to the playback, so it changes instantly and doesn't need re-generation.
- Permissions used: `contextMenus`, `storage`, `offscreen`, `activeTab`, `scripting`, and access to `127.0.0.1` only.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension definition, permissions, shortcut |
| `background.js` | Context menu, shortcut, and page-text extraction |
| `offscreen.js` / `offscreen.html` | Fetches speech from the server and plays it |
| `popup.html` / `popup.css` / `popup.js` | Controls and settings |
