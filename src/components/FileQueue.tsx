import { useStore } from "../state/store";
import { formatDuration } from "../util/format";
import clsx from "clsx";

export function FileQueue() {
  const files = useStore((s) => s.files);
  const activeFileId = useStore((s) => s.activeFileId);
  const setActive = useStore((s) => s.setActiveFile);
  const remove = useStore((s) => s.removeFile);
  const regions = useStore((s) => s.regions);

  return (
    <div className="panel file-queue">
      <div className="panel-header">
        <span>Files</span>
        <span className="muted">{files.length}</span>
      </div>
      <div className="file-list">
        {files.length === 0 && (
          <div className="empty-hint">Drop audio files here, or use Open files…</div>
        )}
        {files.map((f) => {
          const fileRegionCount = regions.filter((r) => r.fileId === f.id).length;
          return (
            <div
              key={f.id}
              className={clsx("file-row", { active: f.id === activeFileId })}
              onClick={() => setActive(f.id)}
              title={f.path}
            >
              <div className="file-row-name">{f.name}</div>
              <div className="file-row-meta">
                <span>{formatDuration(f.duration)}</span>
                {fileRegionCount > 0 && (
                  <span className="badge">{fileRegionCount}</span>
                )}
                <button
                  className="icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(f.id);
                  }}
                  title="Remove"
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
