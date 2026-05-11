import { Command } from "@tauri-apps/plugin-shell";
import { invoke } from "@tauri-apps/api/core";
import { writeFile, remove } from "@tauri-apps/plugin-fs";
import { tempDir, join } from "@tauri-apps/api/path";
import { encodeWav } from "./wavExport";
import type { ExportFormat } from "./types";

interface FfmpegStatus {
  available: boolean;
  path: string | null;
  source: "bundled" | "system" | "none";
}

let cachedStatus: FfmpegStatus | null = null;

export async function getFfmpegStatus(force = false): Promise<FfmpegStatus> {
  if (cachedStatus && !force) return cachedStatus;
  cachedStatus = await invoke<FfmpegStatus>("check_ffmpeg");
  return cachedStatus;
}

export async function encodeViaFfmpeg(
  buffer: AudioBuffer,
  outputPath: string,
  fmt: ExportFormat,
): Promise<void> {
  const status = await getFfmpegStatus();
  if (!status.available) {
    throw new Error("FFmpeg not found. Drop ffmpeg.exe into src-tauri/binaries/ or install via winget.");
  }

  const tmpWav = await join(await tempDir(), `sound-editor-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`);
  const wavBytes = encodeWav(buffer, 32);
  await writeFile(tmpWav, wavBytes);

  const args: string[] = ["-y", "-i", tmpWav, "-ar", String(fmt.sampleRate)];

  if (fmt.channels === "mono") args.push("-ac", "1");
  else if (fmt.channels === "stereo") args.push("-ac", "2");

  if (fmt.container === "mp3") {
    args.push("-codec:a", "libmp3lame", "-b:a", `${fmt.mp3Bitrate}k`);
  } else if (fmt.container === "ogg") {
    args.push("-codec:a", "libvorbis", "-q:a", String(fmt.oggQuality));
  } else if (fmt.container === "flac") {
    args.push("-codec:a", "flac");
    if (fmt.bitDepth === 16) args.push("-sample_fmt", "s16");
    else if (fmt.bitDepth === 24) args.push("-sample_fmt", "s32");
  }

  args.push(outputPath);

  const cmd = Command.create("ffmpeg", args);
  const output = await cmd.execute();
  try { await remove(tmpWav); } catch { /* ignore */ }

  if (output.code !== 0) {
    throw new Error(`FFmpeg failed (exit ${output.code}): ${output.stderr.slice(-500)}`);
  }
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
