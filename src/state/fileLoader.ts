import { open } from "@tauri-apps/plugin-dialog";
import { basename } from "@tauri-apps/api/path";
import { decodeFile } from "../audio/decoder";
import { useStore, type AudioFile } from "./store";

const AUDIO_EXTS = ["wav", "mp3", "ogg", "flac", "m4a", "aac", "wma", "opus", "aiff", "aif"];

let fileCounter = 0;
function newId(): string {
  return `f${++fileCounter}_${Date.now().toString(36)}`;
}

export async function pickAndLoadFiles(): Promise<void> {
  const selected = await open({
    multiple: true,
    filters: [
      {
        name: "Audio",
        extensions: AUDIO_EXTS,
      },
    ],
  });
  if (!selected) return;
  const paths = Array.isArray(selected) ? selected : [selected];
  await loadPaths(paths);
}

export async function pickAndLoadFolder(): Promise<void> {
  const selected = await open({
    directory: true,
    multiple: false,
  });
  if (!selected || Array.isArray(selected)) return;
  const { readDir } = await import("@tauri-apps/plugin-fs");
  const entries = await readDir(selected);
  const paths: string[] = [];
  for (const entry of entries) {
    if (!entry.isFile) continue;
    const ext = entry.name.split(".").pop()?.toLowerCase();
    if (ext && AUDIO_EXTS.includes(ext)) {
      const { join } = await import("@tauri-apps/api/path");
      paths.push(await join(selected, entry.name));
    }
  }
  await loadPaths(paths);
}

export async function loadPaths(paths: string[]): Promise<void> {
  for (const path of paths) {
    try {
      const buffer = await decodeFile(path);
      const name = await basename(path);
      const file: AudioFile = {
        id: newId(),
        name,
        path,
        buffer,
        duration: buffer.duration,
      };
      useStore.getState().addFile(file);
    } catch (e) {
      console.error("Failed to load", path, e);
    }
  }
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
