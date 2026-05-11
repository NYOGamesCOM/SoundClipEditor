import { create } from "zustand";
import type { EffectSettings, ExportFormat, ExportPreset } from "../audio/types";
import { DEFAULT_EFFECTS, DEFAULT_EXPORT, BUILT_IN_PRESETS } from "../audio/types";

export interface AudioFile {
  id: string;
  name: string;
  path: string;
  buffer: AudioBuffer;
  duration: number;
}

export interface Region {
  id: string;
  fileId: string;
  start: number;
  end: number;
  label: string;
  color: string;
}

const REGION_COLORS = [
  "rgba(99,102,241,0.18)",
  "rgba(244,114,182,0.18)",
  "rgba(34,211,238,0.18)",
  "rgba(250,204,21,0.18)",
  "rgba(74,222,128,0.18)",
  "rgba(251,113,133,0.18)",
];

export interface FfmpegStatus {
  available: boolean;
  path: string | null;
  source: "bundled" | "system" | "none";
}

interface State {
  files: AudioFile[];
  activeFileId: string | null;

  regions: Region[];
  activeRegionId: string | null;

  effects: EffectSettings;
  exportFmt: ExportFormat;
  outputDir: string | null;
  nameTemplate: string;

  presets: ExportPreset[];
  activePresetId: string | null;

  showSpectrogram: boolean;
  snapToZero: boolean;
  zeroSnapMs: number;
  loopRegion: boolean;

  isPlaying: boolean;
  isExporting: boolean;
  exportProgress: { current: number; total: number } | null;

  ffmpegStatus: FfmpegStatus | null;

  addFile: (file: AudioFile) => void;
  removeFile: (id: string) => void;
  setActiveFile: (id: string | null) => void;

  addRegion: (fileId: string, start: number, end: number, label?: string) => string;
  updateRegion: (id: string, patch: Partial<Region>) => void;
  removeRegion: (id: string) => void;
  setActiveRegion: (id: string | null) => void;

  updateEffects: (patch: Partial<EffectSettings>) => void;
  resetEffects: () => void;

  updateExportFmt: (patch: Partial<ExportFormat>) => void;
  applyPreset: (id: string | null) => void;
  setOutputDir: (dir: string | null) => void;
  setNameTemplate: (tpl: string) => void;

  toggleSpectrogram: () => void;
  toggleSnap: () => void;
  setZeroSnapMs: (ms: number) => void;
  toggleLoop: () => void;

  setIsPlaying: (p: boolean) => void;
  setIsExporting: (e: boolean) => void;
  setExportProgress: (p: { current: number; total: number } | null) => void;

  setFfmpegStatus: (s: FfmpegStatus) => void;

  getActiveFile: () => AudioFile | null;
  getActiveRegion: () => Region | null;
  getRegionsForFile: (fileId: string) => Region[];
}

let regionCounter = 0;

export const useStore = create<State>((set, get) => ({
  files: [],
  activeFileId: null,
  regions: [],
  activeRegionId: null,
  effects: { ...DEFAULT_EFFECTS },
  exportFmt: { ...DEFAULT_EXPORT },
  outputDir: null,
  nameTemplate: "{source}_clip{n:02}",
  presets: BUILT_IN_PRESETS,
  activePresetId: "unity-sfx",
  showSpectrogram: false,
  snapToZero: true,
  zeroSnapMs: 10,
  loopRegion: true,
  isPlaying: false,
  isExporting: false,
  exportProgress: null,
  ffmpegStatus: null,

  addFile: (file) => {
    set((s) => {
      if (s.files.some((f) => f.path === file.path)) return s;
      const isFirst = s.files.length === 0;
      return {
        files: [...s.files, file],
        activeFileId: isFirst ? file.id : s.activeFileId,
      };
    });
  },

  removeFile: (id) => {
    set((s) => {
      const remainingFiles = s.files.filter((f) => f.id !== id);
      const remainingRegions = s.regions.filter((r) => r.fileId !== id);
      const newActive =
        s.activeFileId === id
          ? remainingFiles[0]?.id ?? null
          : s.activeFileId;
      return {
        files: remainingFiles,
        regions: remainingRegions,
        activeFileId: newActive,
        activeRegionId:
          s.activeRegionId && remainingRegions.find((r) => r.id === s.activeRegionId)
            ? s.activeRegionId
            : null,
      };
    });
  },

  setActiveFile: (id) => set({ activeFileId: id, activeRegionId: null }),

  addRegion: (fileId, start, end, label) => {
    const id = `r${++regionCounter}_${Date.now().toString(36)}`;
    const existingForFile = get().regions.filter((r) => r.fileId === fileId).length;
    const region: Region = {
      id,
      fileId,
      start,
      end,
      label: label ?? `Clip ${existingForFile + 1}`,
      color: REGION_COLORS[existingForFile % REGION_COLORS.length],
    };
    set((s) => ({
      regions: [...s.regions, region],
      activeRegionId: id,
    }));
    return id;
  },

  updateRegion: (id, patch) => {
    set((s) => ({
      regions: s.regions.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  },

  removeRegion: (id) => {
    set((s) => ({
      regions: s.regions.filter((r) => r.id !== id),
      activeRegionId: s.activeRegionId === id ? null : s.activeRegionId,
    }));
  },

  setActiveRegion: (id) => set({ activeRegionId: id }),

  updateEffects: (patch) =>
    set((s) => ({ effects: { ...s.effects, ...patch } })),

  resetEffects: () => set({ effects: { ...DEFAULT_EFFECTS } }),

  updateExportFmt: (patch) =>
    set((s) => ({ exportFmt: { ...s.exportFmt, ...patch }, activePresetId: null })),

  applyPreset: (id) => {
    if (!id) {
      set({ activePresetId: null });
      return;
    }
    const preset = get().presets.find((p) => p.id === id);
    if (!preset) return;
    set((s) => ({
      activePresetId: id,
      exportFmt: { ...preset.format },
      effects: preset.effectsOverride ? { ...s.effects, ...preset.effectsOverride } : s.effects,
    }));
  },

  setOutputDir: (dir) => set({ outputDir: dir }),
  setNameTemplate: (tpl) => set({ nameTemplate: tpl }),

  toggleSpectrogram: () => set((s) => ({ showSpectrogram: !s.showSpectrogram })),
  toggleSnap: () => set((s) => ({ snapToZero: !s.snapToZero })),
  setZeroSnapMs: (ms) => set({ zeroSnapMs: ms }),
  toggleLoop: () => set((s) => ({ loopRegion: !s.loopRegion })),

  setIsPlaying: (p) => set({ isPlaying: p }),
  setIsExporting: (e) => set({ isExporting: e }),
  setExportProgress: (p) => set({ exportProgress: p }),

  setFfmpegStatus: (s) => set({ ffmpegStatus: s }),

  getActiveFile: () => {
    const s = get();
    return s.files.find((f) => f.id === s.activeFileId) ?? null;
  },
  getActiveRegion: () => {
    const s = get();
    return s.regions.find((r) => r.id === s.activeRegionId) ?? null;
  },
  getRegionsForFile: (fileId) => get().regions.filter((r) => r.fileId === fileId),
}));

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
