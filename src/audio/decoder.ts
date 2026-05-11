import { readFile } from "@tauri-apps/plugin-fs";

let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
  }
  return ctx;
}

export async function decodeFile(path: string): Promise<AudioBuffer> {
  const bytes = await readFile(path);
  const audioCtx = getAudioContext();
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return audioCtx.decodeAudioData(arrayBuffer);
}

export async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const audioCtx = getAudioContext();
  const arrayBuffer = await blob.arrayBuffer();
  return audioCtx.decodeAudioData(arrayBuffer);
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
