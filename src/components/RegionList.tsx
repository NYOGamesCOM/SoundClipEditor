import { useShallow } from "zustand/react/shallow";
import { useStore, type Region } from "../state/store";
import { transport } from "../state/transport";
import { formatTime } from "../util/format";
import clsx from "clsx";

const EMPTY_REGIONS: Region[] = [];

export function RegionList() {
  const activeFile = useStore((s) => s.getActiveFile());
  const activeFileId = activeFile?.id;
  const regions = useStore(
    useShallow((s) =>
      activeFileId ? s.regions.filter((r) => r.fileId === activeFileId) : EMPTY_REGIONS,
    ),
  );
  const activeRegionId = useStore((s) => s.activeRegionId);
  const setActive = useStore((s) => s.setActiveRegion);
  const update = useStore((s) => s.updateRegion);
  const remove = useStore((s) => s.removeRegion);
  const addRegion = useStore((s) => s.addRegion);

  function handleAddManual() {
    if (!activeFile) return;
    const dur = activeFile.duration;
    const start = Math.max(0, dur / 2 - 1.5);
    const end = Math.min(dur, start + 3);
    addRegion(activeFile.id, start, end);
  }

  if (!activeFile) {
    return (
      <div className="panel region-list">
        <div className="panel-header"><span>Regions</span></div>
        <div className="empty-hint">Load a file to start creating clips.</div>
      </div>
    );
  }

  const sorted = [...regions].sort((a, b) => a.start - b.start);

  return (
    <div className="panel region-list">
      <div className="panel-header">
        <span>Regions</span>
        <button className="link-btn" onClick={handleAddManual} title="Add a region at the playhead">+ Add</button>
      </div>
      <div className="region-rows">
        {sorted.length === 0 && (
          <div className="empty-hint">Drag on the waveform to create a region, or click + Add.</div>
        )}
        {sorted.map((r, i) => (
          <div
            key={r.id}
            className={clsx("region-row", { active: r.id === activeRegionId })}
            onClick={() => setActive(r.id)}
          >
            <div className="region-row-top">
              <div className="region-swatch" style={{ background: r.color.replace("0.18", "0.9").replace("0.22", "0.9") }} />
              <input
                className="region-label"
                value={r.label}
                onChange={(e) => update(r.id, { label: e.target.value })}
                onClick={(e) => e.stopPropagation()}
              />
              <button
                className="icon-btn"
                onClick={(e) => { e.stopPropagation(); transport.seek(r.start); transport.play(); }}
                title="Play"
              >▶</button>
              <button
                className="icon-btn"
                onClick={(e) => { e.stopPropagation(); remove(r.id); }}
                title="Delete"
              >×</button>
            </div>
            <div className="region-row-meta">
              <span>#{i + 1}</span>
              <span>{formatTime(r.start)} → {formatTime(r.end)}</span>
              <span className="muted">({(r.end - r.start).toFixed(3)}s)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
