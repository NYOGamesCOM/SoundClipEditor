# Sound Editor

A top-notch desktop audio clip editor built for cutting short clips (typically 2–5 s for game SFX) out of longer source files. Live waveform preview, draggable region selection, zero-crossing snap, fades, normalize, batch export with presets.

**Stack:** Tauri 2 (Rust + WebView2) · React + TypeScript · WaveSurfer.js v7 · Web Audio API · Zustand · Vite.

---

## Screenshots

![Editor with audio loaded](docs/screenshots/loaded.png)

*Loaded source file with waveform, transport, effects pipeline, and Unity-SFX export preset.*

![Empty state](docs/screenshots/empty-state.png)

*Empty state — drop files anywhere on the window or use the picker.*

---

## Features

### Editor
- Waveform with mouse-wheel zoom + horizontal scroll
- Draggable region with start/end handles, looped live preview
- Multiple regions per file
- Snap-to-zero-crossing on cut points (no clicks/pops at boundaries)
- Click + drag on the waveform to create a region
- Spectrogram toggle (mel scale)
- Timeline + hover tooltip
- Drag-and-drop files from Explorer

### Audio processing (applied to the export — source stays untouched)
- Fade in / fade out with linear / exponential / logarithmic / S-curve shapes
- Gain ±24 dB
- Peak normalize to target dB
- Trim leading / trailing silence with adjustable threshold
- Speed (0.25× – 4×, pitch changes with speed)
- High-pass / low-pass biquad filters

### Workflow
- File queue sidebar — load files individually or whole folders
- Multi-region per file → export all clips with one click
- Built-in export presets (Unity SFX, Godot SFX, Unreal SFX, Web OGG, MP3)
- Name templates: `{source}`, `{n}`, `{n:02}`, `{label}`
- Format support: WAV (16/24/32-bit), MP3, OGG/Vorbis, FLAC
- Save / load project files (`.json` with file paths + regions + settings)

### Keyboard
| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `Enter` | Play active region |
| `L` | Toggle loop |
| `Z` | Toggle zero-snap |
| `←` / `→` | Nudge region start (`Shift` = end, `Ctrl` = shift whole, `Alt` = bigger step) |
| `+` / `−` / `0` | Zoom in / out / fit |
| `Delete` | Remove active region |
| `Ctrl+O` | Open files |
| `Ctrl+S` | Save project |
| `Ctrl+E` | Export selection |
| `Ctrl+Shift+E` | Export all regions |

---

## Setup

### Prerequisites
- **Node.js** ≥ 18 (you have 25, fine)
- **Rust** stable — install from https://rustup.rs (default toolchain `stable-x86_64-pc-windows-msvc`)
- **WebView2** runtime — preinstalled on Windows 10 (1903+) / 11
- **FFmpeg** *(optional)* — only needed if you want MP3 / OGG / FLAC export. WAV works without it.

### Install dependencies

```powershell
npm install
```

### Run in dev mode

```powershell
npm run tauri:dev
```

First launch builds the Rust backend (~2–5 min). Subsequent launches are fast.

### Build a release `.exe`

```powershell
npm run tauri:build
```

Installer + portable exe land in `src-tauri/target/release/bundle/`.

---

## Optional: FFmpeg for MP3 / OGG / FLAC

WAV export works out of the box (pure-JS encoder, all 16/24/32-bit modes).

For non-WAV formats, the app needs FFmpeg. Two paths:

**Path A — drop the binary in the project (zero-install for end users):**
1. Download `ffmpeg-release-essentials.zip` from https://www.gyan.dev/ffmpeg/builds/
2. Copy `bin/ffmpeg.exe` to `src-tauri/binaries/ffmpeg.exe`

**Path B — install system-wide:**
```powershell
winget install Gyan.FFmpeg
```

The app probes both locations on startup and enables the format tabs automatically.

---

## Project layout

```
sound editor/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── main.tsx                 # React entry
│   ├── App.tsx                  # Layout shell
│   ├── audio/
│   │   ├── decoder.ts           # File → AudioBuffer
│   │   ├── effects.ts           # Fade / normalize / gain / trim / filter / speed
│   │   ├── wavExport.ts         # 16/24/32-bit WAV encoder
│   │   ├── ffmpegExport.ts      # MP3/OGG/FLAC via FFmpeg sidecar
│   │   ├── zeroCrossing.ts      # Zero-crossing snap
│   │   └── types.ts
│   ├── components/              # React UI
│   ├── state/
│   │   ├── store.ts             # Zustand store
│   │   ├── transport.ts         # WaveSurfer wrapper
│   │   ├── fileLoader.ts        # Dialog + decoding
│   │   └── exporter.ts          # Export pipeline
│   ├── hooks/
│   │   └── useKeyboardShortcuts.ts
│   ├── styles/
│   │   └── index.css            # Dark theme
│   └── util/
│       └── format.ts
└── src-tauri/
    ├── Cargo.toml
    ├── tauri.conf.json
    ├── capabilities/default.json
    ├── binaries/                # Drop ffmpeg.exe here (optional)
    └── src/
        ├── main.rs
        └── lib.rs               # check_ffmpeg, app_version commands
```

---

## Known limitations / future ideas

- Speed changes pitch (uses `playbackRate`). True pitch-preserving stretch would need SoundTouch.js or PaulStretch.
- No undo/redo on region edits yet (deletion is undoable by re-dragging).
- No batch processing across the file queue yet — export-all is per-region within loaded files.
- Placeholder gradient icon is shipped. Replace by running `npx @tauri-apps/cli icon path/to/source.png` and rebuilding.

<!--
Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
-->
