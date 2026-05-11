import { save, open as openDialog } from "@tauri-apps/plugin-dialog";
import { writeFile, mkdir, exists } from "@tauri-apps/plugin-fs";
import { join, basename, dirname } from "@tauri-apps/api/path";
import { processBuffer, convertChannels, resampleBuffer } from "../audio/effects";
import { encodeWav } from "../audio/wavExport";
import { encodeViaFfmpeg, getFfmpegStatus } from "../audio/ffmpegExport";
import { useStore, type AudioFile, type Region } from "./store";
import type { ExportFormat } from "../audio/types";

function fileBaseName(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx === -1 ? name : name.slice(0, idx);
}

function formatTemplate(tpl: string, source: string, index: number, region: Region): string {
  return tpl
    .replace(/\{source\}/g, fileBaseName(source))
    .replace(/\{n(?::(\d+))?\}/g, (_m, pad: string | undefined) => {
      const n = String(index);
      return pad ? n.padStart(parseInt(pad), "0") : n;
    })
    .replace(/\{label\}/g, region.label.replace(/[^a-zA-Z0-9_-]+/g, "_"));
}

export async function pickOutputDir(): Promise<string | null> {
  const dir = await openDialog({ directory: true, multiple: false });
  if (typeof dir === "string") {
    useStore.getState().setOutputDir(dir);
    return dir;
  }
  return null;
}

export async function exportRegion(file: AudioFile, region: Region, fmt: ExportFormat, outDir: string, outName: string): Promise<string> {
  const s = useStore.getState();
  let buf = await processBuffer(file.buffer, region.start, region.end, s.effects);
  buf = convertChannels(buf, fmt.channels);
  buf = await resampleBuffer(buf, fmt.sampleRate);

  if (!await exists(outDir)) {
    await mkdir(outDir, { recursive: true });
  }

  const ext = fmt.container;
  const outputPath = await join(outDir, `${outName}.${ext}`);

  if (fmt.container === "wav") {
    const wav = encodeWav(buf, fmt.bitDepth);
    await writeFile(outputPath, wav);
  } else {
    await encodeViaFfmpeg(buf, outputPath, fmt);
  }

  return outputPath;
}

export async function exportActiveRegion(): Promise<string | null> {
  const s = useStore.getState();
  const file = s.getActiveFile();
  const region = s.getActiveRegion();
  if (!file || !region) return null;

  const fmt = s.exportFmt;
  if (fmt.container !== "wav") {
    const status = await getFfmpegStatus();
    if (!status.available) {
      throw new Error(`FFmpeg required for ${fmt.container.toUpperCase()} export. WAV works without it. See src-tauri/binaries/README.md.`);
    }
  }

  const defaultName = formatTemplate(s.nameTemplate, file.name, 1, region) + "." + fmt.container;
  const target = await save({
    defaultPath: s.outputDir ? `${s.outputDir}\\${defaultName}` : defaultName,
    filters: [{ name: fmt.container.toUpperCase(), extensions: [fmt.container] }],
  });
  if (!target) return null;

  s.setIsExporting(true);
  try {
    const dir = await dirname(target);
    const filenameWithExt = await basename(target);
    const nameOnly = fileBaseName(filenameWithExt);
    const out = await exportRegion(file, region, fmt, dir, nameOnly);
    s.setOutputDir(dir);
    return out;
  } finally {
    s.setIsExporting(false);
  }
}

export async function exportAllRegions(): Promise<string[]> {
  const s = useStore.getState();
  if (s.regions.length === 0) return [];

  const fmt = s.exportFmt;
  if (fmt.container !== "wav") {
    const status = await getFfmpegStatus();
    if (!status.available) {
      throw new Error(`FFmpeg required for ${fmt.container.toUpperCase()} export.`);
    }
  }

  let outDir = s.outputDir;
  if (!outDir) {
    const picked = await pickOutputDir();
    if (!picked) return [];
    outDir = picked;
  }

  s.setIsExporting(true);
  s.setExportProgress({ current: 0, total: s.regions.length });
  const exported: string[] = [];

  try {
    const byFile = new Map<string, Region[]>();
    for (const r of s.regions) {
      const arr = byFile.get(r.fileId) ?? [];
      arr.push(r);
      byFile.set(r.fileId, arr);
    }

    let done = 0;
    for (const [fileId, regions] of byFile) {
      const file = s.files.find((f) => f.id === fileId);
      if (!file) continue;
      regions.sort((a, b) => a.start - b.start);
      for (let i = 0; i < regions.length; i++) {
        const region = regions[i];
        const name = formatTemplate(s.nameTemplate, file.name, i + 1, region);
        const out = await exportRegion(file, region, fmt, outDir, name);
        exported.push(out);
        done++;
        s.setExportProgress({ current: done, total: s.regions.length });
      }
    }
  } finally {
    s.setIsExporting(false);
    s.setExportProgress(null);
  }

  return exported;
}

export async function saveProject(): Promise<void> {
  const s = useStore.getState();
  const target = await save({
    defaultPath: "sound-editor-project.json",
    filters: [{ name: "Sound Editor Project", extensions: ["json"] }],
  });
  if (!target) return;
  const data = {
    version: 1,
    files: s.files.map((f) => ({ id: f.id, name: f.name, path: f.path })),
    regions: s.regions,
    effects: s.effects,
    exportFmt: s.exportFmt,
    activePresetId: s.activePresetId,
    nameTemplate: s.nameTemplate,
    outputDir: s.outputDir,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(data, null, 2));
  await writeFile(target, bytes);
}

export async function loadProject(): Promise<void> {
  const target = await openDialog({
    multiple: false,
    filters: [{ name: "Sound Editor Project", extensions: ["json"] }],
  });
  if (!target || Array.isArray(target)) return;
  const { readTextFile } = await import("@tauri-apps/plugin-fs");
  const text = await readTextFile(target);
  const data = JSON.parse(text);
  const s = useStore.getState();
  const { loadPaths } = await import("./fileLoader");
  await loadPaths(data.files.map((f: { path: string }) => f.path));

  for (const r of data.regions ?? []) {
    const reloadedFile = useStore.getState().files.find((f) =>
      f.name === data.files.find((df: { id: string; name: string }) => df.id === r.fileId)?.name
    );
    if (reloadedFile) {
      s.addRegion(reloadedFile.id, r.start, r.end, r.label);
    }
  }
  if (data.effects) s.updateEffects(data.effects);
  if (data.exportFmt) s.updateExportFmt(data.exportFmt);
  if (data.activePresetId) s.applyPreset(data.activePresetId);
  if (data.nameTemplate) s.setNameTemplate(data.nameTemplate);
  if (data.outputDir) s.setOutputDir(data.outputDir);
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
