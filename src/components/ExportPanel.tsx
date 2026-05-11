import { useState } from "react";
import { useStore } from "../state/store";
import { pickOutputDir, exportActiveRegion, exportAllRegions } from "../state/exporter";

export function ExportPanel() {
  const exportFmt = useStore((s) => s.exportFmt);
  const update = useStore((s) => s.updateExportFmt);
  const presets = useStore((s) => s.presets);
  const activePresetId = useStore((s) => s.activePresetId);
  const applyPreset = useStore((s) => s.applyPreset);
  const outputDir = useStore((s) => s.outputDir);
  const nameTemplate = useStore((s) => s.nameTemplate);
  const setNameTemplate = useStore((s) => s.setNameTemplate);
  const isExporting = useStore((s) => s.isExporting);
  const exportProgress = useStore((s) => s.exportProgress);
  const activeRegion = useStore((s) => s.getActiveRegion());
  const regionsCount = useStore((s) => s.regions.length);
  const ffmpeg = useStore((s) => s.ffmpegStatus);

  const [err, setErr] = useState<string | null>(null);

  const ffmpegNeeded = exportFmt.container !== "wav";
  const ffmpegMissing = ffmpegNeeded && !ffmpeg?.available;

  async function handleExportSingle() {
    setErr(null);
    try { await exportActiveRegion(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }
  async function handleExportAll() {
    setErr(null);
    try { await exportAllRegions(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div className="panel export-panel">
      <div className="panel-header">
        <span>Export</span>
        {ffmpeg && (
          <span className={`pill ${ffmpeg.available ? "ok" : "warn"}`}>
            FFmpeg: {ffmpeg.available ? ffmpeg.source : "not found"}
          </span>
        )}
      </div>
      <div className="panel-body">
        <div className="row">
          <label className="lbl">Preset</label>
          <select
            className="select"
            value={activePresetId ?? "__custom__"}
            onChange={(e) => applyPreset(e.target.value === "__custom__" ? null : e.target.value)}
          >
            <option value="__custom__">Custom…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="row">
          <label className="lbl">Format</label>
          <div className="format-tabs">
            {(["wav", "ogg", "mp3", "flac"] as const).map((c) => (
              <button
                key={c}
                className={`format-tab ${exportFmt.container === c ? "active" : ""} ${c !== "wav" && !ffmpeg?.available ? "needs-ffmpeg" : ""}`}
                onClick={() => update({ container: c })}
                title={c !== "wav" && !ffmpeg?.available ? "Requires FFmpeg" : ""}
              >
                {c.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <label className="lbl">Sample rate</label>
          <select
            className="select"
            value={exportFmt.sampleRate}
            onChange={(e) => update({ sampleRate: parseInt(e.target.value) })}
          >
            <option value={22050}>22050 Hz</option>
            <option value={32000}>32000 Hz</option>
            <option value={44100}>44100 Hz</option>
            <option value={48000}>48000 Hz</option>
            <option value={88200}>88200 Hz</option>
            <option value={96000}>96000 Hz</option>
          </select>
        </div>

        {exportFmt.container === "wav" && (
          <div className="row">
            <label className="lbl">Bit depth</label>
            <div className="format-tabs">
              {([16, 24, 32] as const).map((b) => (
                <button
                  key={b}
                  className={`format-tab ${exportFmt.bitDepth === b ? "active" : ""}`}
                  onClick={() => update({ bitDepth: b })}
                >
                  {b}{b === 32 ? " (float)" : ""}
                </button>
              ))}
            </div>
          </div>
        )}

        {exportFmt.container === "mp3" && (
          <div className="row">
            <label className="lbl">Bitrate</label>
            <select
              className="select"
              value={exportFmt.mp3Bitrate}
              onChange={(e) => update({ mp3Bitrate: parseInt(e.target.value) })}
            >
              {[96, 128, 160, 192, 256, 320].map((b) => (
                <option key={b} value={b}>{b} kbps</option>
              ))}
            </select>
          </div>
        )}

        {exportFmt.container === "ogg" && (
          <div className="row">
            <label className="lbl">Quality</label>
            <select
              className="select"
              value={exportFmt.oggQuality}
              onChange={(e) => update({ oggQuality: parseInt(e.target.value) })}
            >
              {Array.from({ length: 11 }, (_, i) => i).map((q) => (
                <option key={q} value={q}>Q{q}</option>
              ))}
            </select>
          </div>
        )}

        <div className="row">
          <label className="lbl">Channels</label>
          <div className="format-tabs">
            {(["source", "mono", "stereo"] as const).map((c) => (
              <button
                key={c}
                className={`format-tab ${exportFmt.channels === c ? "active" : ""}`}
                onClick={() => update({ channels: c })}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <label className="lbl">Output dir</label>
          <button className="btn-secondary" onClick={pickOutputDir}>
            {outputDir ? truncate(outputDir, 40) : "Pick folder…"}
          </button>
        </div>

        <div className="row">
          <label className="lbl">Name</label>
          <input
            type="text"
            className="text-input mono"
            value={nameTemplate}
            onChange={(e) => setNameTemplate(e.target.value)}
            title="Available tokens: {source}, {n}, {n:02}, {label}"
          />
        </div>
        <div className="row hint">
          tokens: <code>{"{source}"}</code> <code>{"{n}"}</code> <code>{"{n:02}"}</code> <code>{"{label}"}</code>
        </div>

        {ffmpegMissing && (
          <div className="alert alert-warn">
            FFmpeg required for {exportFmt.container.toUpperCase()}. Drop ffmpeg.exe in <code>src-tauri/binaries/</code> or install via winget.
          </div>
        )}
        {err && <div className="alert alert-error">{err}</div>}

        <div className="export-actions">
          <button
            className="btn btn-primary"
            onClick={handleExportSingle}
            disabled={!activeRegion || isExporting || ffmpegMissing}
          >
            {isExporting ? "Exporting…" : "Export selection"}
          </button>
          <button
            className="btn"
            onClick={handleExportAll}
            disabled={regionsCount === 0 || isExporting || ffmpegMissing}
          >
            {isExporting && exportProgress
              ? `${exportProgress.current}/${exportProgress.total}…`
              : `Export all (${regionsCount})`}
          </button>
        </div>
      </div>
    </div>
  );
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return "…" + s.slice(-(max - 1));
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
