import type WaveSurfer from "wavesurfer.js";
import { useStore } from "./store";

let activeWs: WaveSurfer | null = null;
const listeners = new Set<() => void>();

export function registerWaveSurfer(ws: WaveSurfer | null) {
  activeWs = ws;
  listeners.forEach((l) => l());
}

export function getActiveWaveSurfer(): WaveSurfer | null {
  return activeWs;
}

export function subscribeTransport(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export const transport = {
  play() {
    activeWs?.play();
  },
  pause() {
    activeWs?.pause();
  },
  playPause() {
    if (!activeWs) return;
    if (activeWs.isPlaying()) activeWs.pause();
    else activeWs.play();
  },
  stop() {
    if (!activeWs) return;
    activeWs.pause();
    activeWs.setTime(0);
  },
  playRegion() {
    const region = useStore.getState().getActiveRegion();
    if (!activeWs || !region) return;
    activeWs.setTime(region.start);
    activeWs.play();
  },
  seek(time: number) {
    activeWs?.setTime(time);
  },
  getCurrentTime(): number {
    return activeWs?.getCurrentTime() ?? 0;
  },
  getDuration(): number {
    return activeWs?.getDuration() ?? 0;
  },
  zoomIn() {
    if (!activeWs) return;
    const options = (activeWs as unknown as { options: { minPxPerSec: number } }).options;
    const next = Math.min(2000, options.minPxPerSec * 1.5);
    activeWs.zoom(next);
  },
  zoomOut() {
    if (!activeWs) return;
    const options = (activeWs as unknown as { options: { minPxPerSec: number } }).options;
    const next = Math.max(20, options.minPxPerSec / 1.5);
    activeWs.zoom(next);
  },
  zoomFit() {
    if (!activeWs) return;
    activeWs.zoom(20);
  },
  nudgeRegion(side: "start" | "end", deltaSec: number) {
    const s = useStore.getState();
    const region = s.getActiveRegion();
    if (!region) return;
    if (side === "start") {
      const newStart = Math.max(0, Math.min(region.end - 0.01, region.start + deltaSec));
      s.updateRegion(region.id, { start: newStart });
    } else {
      const file = s.getActiveFile();
      const maxEnd = file?.duration ?? region.end + 1;
      const newEnd = Math.max(region.start + 0.01, Math.min(maxEnd, region.end + deltaSec));
      s.updateRegion(region.id, { end: newEnd });
    }
  },
  shiftRegion(deltaSec: number) {
    const s = useStore.getState();
    const region = s.getActiveRegion();
    if (!region) return;
    const file = s.getActiveFile();
    if (!file) return;
    const width = region.end - region.start;
    let newStart = region.start + deltaSec;
    let newEnd = region.end + deltaSec;
    if (newStart < 0) { newStart = 0; newEnd = width; }
    if (newEnd > file.duration) { newEnd = file.duration; newStart = newEnd - width; }
    s.updateRegion(region.id, { start: newStart, end: newEnd });
  },
};

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
