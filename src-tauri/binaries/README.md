# Optional: FFmpeg binary

The sound editor exports **WAV** out of the box (pure JS encoder — always works).

To also export **MP3 / OGG / FLAC**, drop a Windows `ffmpeg.exe` here:

```
src-tauri/binaries/ffmpeg.exe
```

Where to get it:
- https://www.gyan.dev/ffmpeg/builds/ → grab `ffmpeg-release-essentials.zip`, copy `bin/ffmpeg.exe` here.
- Or `winget install Gyan.FFmpeg` (puts ffmpeg.exe on PATH — the app will find it there too).

The app probes both locations on startup and enables the relevant export formats
automatically. No restart needed beyond app launch.

<!--
Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
-->
