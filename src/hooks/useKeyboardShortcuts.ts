import { useEffect } from "react";
import { useStore } from "../state/store";
import { transport } from "../state/transport";
import { pickAndLoadFiles } from "../state/fileLoader";
import { saveProject, exportActiveRegion, exportAllRegions } from "../state/exporter";

function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    const type = (el as HTMLInputElement).type;
    if (type === "range") return false;
    return true;
  }
  return (el as HTMLElement).isContentEditable;
}

export function useKeyboardShortcuts() {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (isInputFocused()) return;
      const s = useStore.getState();
      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl combos
      if (ctrl && !e.shiftKey && !e.altKey) {
        if (e.key === "o") { e.preventDefault(); pickAndLoadFiles(); return; }
        if (e.key === "s") { e.preventDefault(); saveProject(); return; }
        if (e.key === "e") { e.preventDefault(); exportActiveRegion().catch(console.error); return; }
      }
      if (ctrl && e.shiftKey && !e.altKey) {
        if (e.key === "E") { e.preventDefault(); exportAllRegions().catch(console.error); return; }
      }

      if (e.key === " ") {
        e.preventDefault();
        transport.playPause();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        transport.playRegion();
        return;
      }
      if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        s.toggleLoop();
        return;
      }
      if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        s.toggleSnap();
        return;
      }

      // Zoom
      if (e.key === "+" || e.key === "=") { e.preventDefault(); transport.zoomIn(); return; }
      if (e.key === "-" || e.key === "_") { e.preventDefault(); transport.zoomOut(); return; }
      if (e.key === "0") { e.preventDefault(); transport.zoomFit(); return; }

      // Delete active region
      if (e.key === "Delete" || e.key === "Backspace") {
        if (s.activeRegionId) {
          e.preventDefault();
          s.removeRegion(s.activeRegionId);
        }
        return;
      }

      // Region nudge — Arrows
      // Shift = move end edge; default = move start edge; Ctrl/Cmd = shift whole region
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const big = e.altKey;
        const delta = (big ? 0.1 : 0.01) * dir;
        if (ctrl) {
          transport.shiftRegion(delta);
        } else if (e.shiftKey) {
          transport.nudgeRegion("end", delta);
        } else {
          transport.nudgeRegion("start", delta);
        }
        e.preventDefault();
        return;
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
