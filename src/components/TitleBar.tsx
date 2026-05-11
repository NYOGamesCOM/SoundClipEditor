import { useStore } from "../state/store";
import { pickAndLoadFiles, pickAndLoadFolder } from "../state/fileLoader";
import { saveProject, loadProject } from "../state/exporter";

export function TitleBar() {
  const filesCount = useStore((s) => s.files.length);
  const regionsCount = useStore((s) => s.regions.length);
  const showSpectrogram = useStore((s) => s.showSpectrogram);
  const toggleSpectrogram = useStore((s) => s.toggleSpectrogram);
  const snapToZero = useStore((s) => s.snapToZero);
  const toggleSnap = useStore((s) => s.toggleSnap);

  return (
    <header className="titlebar" data-tauri-drag-region>
      <div className="titlebar-brand" data-tauri-drag-region>
        <div className="brand-mark">▶◀</div>
        <div className="brand-text">Sound Editor</div>
      </div>
      <div className="titlebar-actions">
        <button className="btn btn-primary" onClick={pickAndLoadFiles}>
          Open files…
        </button>
        <button className="btn" onClick={pickAndLoadFolder}>
          Open folder…
        </button>
        <div className="divider" />
        <button className="btn" onClick={loadProject} title="Load .json project">
          Load project
        </button>
        <button className="btn" onClick={saveProject} disabled={filesCount === 0}>
          Save project
        </button>
        <div className="divider" />
        <button
          className={`btn btn-toggle ${snapToZero ? "active" : ""}`}
          onClick={toggleSnap}
          title="Snap region edges to nearest zero crossing (kills clicks at boundaries)"
        >
          Zero-snap
        </button>
        <button
          className={`btn btn-toggle ${showSpectrogram ? "active" : ""}`}
          onClick={toggleSpectrogram}
        >
          Spectrogram
        </button>
      </div>
      <div className="titlebar-meta" data-tauri-drag-region>
        {filesCount} file{filesCount === 1 ? "" : "s"} · {regionsCount} region{regionsCount === 1 ? "" : "s"}
      </div>
    </header>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
