import { useStore } from "../state/store";
import { formatTime, formatSamples } from "../util/format";

export function StatusBar() {
  const activeFile = useStore((s) => s.getActiveFile());
  const activeRegion = useStore((s) => s.getActiveRegion());
  const snapToZero = useStore((s) => s.snapToZero);
  const loopRegion = useStore((s) => s.loopRegion);

  return (
    <footer className="statusbar">
      <div className="status-left">
        {activeFile ? (
          <>
            <span>{activeFile.buffer.sampleRate} Hz</span>
            <span className="sep">·</span>
            <span>{activeFile.buffer.numberOfChannels === 1 ? "Mono" : activeFile.buffer.numberOfChannels === 2 ? "Stereo" : `${activeFile.buffer.numberOfChannels}ch`}</span>
            <span className="sep">·</span>
            <span>{formatTime(activeFile.duration)}</span>
            <span className="sep">·</span>
            <span>{formatSamples(activeFile.duration, activeFile.buffer.sampleRate)}</span>
          </>
        ) : (
          <span className="muted">No file</span>
        )}
      </div>
      <div className="status-center">
        {activeRegion && activeFile && (
          <>
            <span className="muted">selection:</span>
            <span>{formatTime(activeRegion.end - activeRegion.start)}</span>
            <span className="sep">·</span>
            <span>{formatSamples(activeRegion.end - activeRegion.start, activeFile.buffer.sampleRate)}</span>
          </>
        )}
      </div>
      <div className="status-right">
        <span className={snapToZero ? "" : "muted"}>zero-snap {snapToZero ? "on" : "off"}</span>
        <span className="sep">·</span>
        <span className={loopRegion ? "" : "muted"}>loop {loopRegion ? "on" : "off"}</span>
      </div>
    </footer>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
