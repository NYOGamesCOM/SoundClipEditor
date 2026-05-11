export type FadeCurve = "linear" | "exponential" | "logarithmic" | "scurve";

export interface EffectSettings {
  fadeInMs: number;
  fadeOutMs: number;
  fadeCurve: FadeCurve;
  gainDb: number;
  normalize: boolean;
  normalizeTargetDb: number;
  trimSilenceStart: boolean;
  trimSilenceEnd: boolean;
  silenceThresholdDb: number;
  speed: number;
  highPassHz: number;
  lowPassHz: number;
}

export const DEFAULT_EFFECTS: EffectSettings = {
  fadeInMs: 0,
  fadeOutMs: 5,
  fadeCurve: "exponential",
  gainDb: 0,
  normalize: false,
  normalizeTargetDb: -1,
  trimSilenceStart: false,
  trimSilenceEnd: false,
  silenceThresholdDb: -50,
  speed: 1.0,
  highPassHz: 0,
  lowPassHz: 0,
};

export interface ExportFormat {
  container: "wav" | "mp3" | "ogg" | "flac";
  sampleRate: number;
  bitDepth: 16 | 24 | 32;
  channels: "source" | "mono" | "stereo";
  mp3Bitrate: number;
  oggQuality: number;
}

export const DEFAULT_EXPORT: ExportFormat = {
  container: "wav",
  sampleRate: 44100,
  bitDepth: 16,
  channels: "source",
  mp3Bitrate: 192,
  oggQuality: 6,
};

export interface ExportPreset {
  id: string;
  name: string;
  format: ExportFormat;
  effectsOverride?: Partial<EffectSettings>;
}

export const BUILT_IN_PRESETS: ExportPreset[] = [
  {
    id: "unity-sfx",
    name: "Unity SFX (44.1kHz 16-bit WAV)",
    format: { ...DEFAULT_EXPORT, container: "wav", sampleRate: 44100, bitDepth: 16 },
  },
  {
    id: "godot-sfx",
    name: "Godot SFX (44.1kHz 16-bit WAV mono)",
    format: { ...DEFAULT_EXPORT, container: "wav", sampleRate: 44100, bitDepth: 16, channels: "mono" },
  },
  {
    id: "unreal-sfx",
    name: "Unreal SFX (48kHz 16-bit WAV)",
    format: { ...DEFAULT_EXPORT, container: "wav", sampleRate: 48000, bitDepth: 16 },
  },
  {
    id: "web-ogg",
    name: "Web OGG (44.1kHz Q6)",
    format: { ...DEFAULT_EXPORT, container: "ogg", sampleRate: 44100, oggQuality: 6 },
  },
  {
    id: "compressed-mp3",
    name: "MP3 (44.1kHz 192kbps)",
    format: { ...DEFAULT_EXPORT, container: "mp3", sampleRate: 44100, mp3Bitrate: 192 },
  },
];

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
