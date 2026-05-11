import { pickAndLoadFiles, pickAndLoadFolder } from "../state/fileLoader";

export function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-art">
        <div className="wave-art">
          <span></span><span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span><span></span>
        </div>
      </div>
      <h1>Drop audio files here</h1>
      <p>Or pick them manually. WAV, MP3, OGG, FLAC, M4A, AAC, WMA, OPUS, AIFF — all supported.</p>
      <div className="empty-actions">
        <button className="btn btn-primary btn-large" onClick={pickAndLoadFiles}>Open files…</button>
        <button className="btn btn-large" onClick={pickAndLoadFolder}>Open folder…</button>
      </div>
      <div className="empty-tips">
        <div className="tip"><kbd>Space</kbd> play / pause</div>
        <div className="tip"><kbd>Enter</kbd> play region</div>
        <div className="tip"><kbd>L</kbd> toggle loop</div>
        <div className="tip"><kbd>←</kbd> / <kbd>→</kbd> nudge region</div>
        <div className="tip"><kbd>Ctrl</kbd>+<kbd>S</kbd> save project</div>
        <div className="tip"><kbd>Ctrl</kbd>+<kbd>E</kbd> export</div>
        <div className="tip">scroll on waveform to zoom</div>
        <div className="tip">drag on waveform to create region</div>
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
