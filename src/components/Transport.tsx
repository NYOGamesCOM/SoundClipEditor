import { useStore } from "../state/store";
import { transport, subscribeTransport, getActiveWaveSurfer } from "../state/transport";
import { formatTime } from "../util/format";
import { useEffect, useState } from "react";

export function Transport() {
  const isPlaying = useStore((s) => s.isPlaying);
  const loopRegion = useStore((s) => s.loopRegion);
  const toggleLoop = useStore((s) => s.toggleLoop);
  const activeRegion = useStore((s) => s.getActiveRegion());
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setCurrentTime(transport.getCurrentTime());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const unsub = subscribeTransport(() => {
      setCurrentTime(transport.getCurrentTime());
    });
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, []);

  const hasWs = getActiveWaveSurfer() !== null;

  return (
    <div className="transport">
      <div className="transport-controls">
        <button
          className="btn-icon"
          onClick={() => transport.playPause()}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          disabled={!hasWs}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button
          className="btn-icon"
          onClick={() => transport.stop()}
          title="Stop"
          disabled={!hasWs}
        >⏹</button>
        <button
          className="btn-icon"
          onClick={() => transport.playRegion()}
          disabled={!activeRegion}
          title="Play selected region (Enter)"
        >
          ▶▌
        </button>
        <button
          className={`btn-icon ${loopRegion ? "active" : ""}`}
          onClick={toggleLoop}
          title="Loop region (L)"
        >
          🔁
        </button>
        <div className="divider" />
        <button className="btn-icon" onClick={() => transport.zoomOut()} title="Zoom out (−)">−</button>
        <button className="btn-icon" onClick={() => transport.zoomFit()} title="Fit (0)">⊡</button>
        <button className="btn-icon" onClick={() => transport.zoomIn()} title="Zoom in (+)">+</button>
      </div>
      <div className="transport-time">
        <span className="time-display">{formatTime(currentTime)}</span>
        {activeRegion && (
          <>
            <span className="time-sep">·</span>
            <span className="time-region">
              region {formatTime(activeRegion.start)} → {formatTime(activeRegion.end)}
              <span className="muted"> ({formatTime(activeRegion.end - activeRegion.start)})</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
