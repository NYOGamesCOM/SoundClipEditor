import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useStore, type FfmpegStatus } from "./state/store";
import { loadPaths } from "./state/fileLoader";
import { TitleBar } from "./components/TitleBar";
import { FileQueue } from "./components/FileQueue";
import { Waveform } from "./components/Waveform";
import { Transport } from "./components/Transport";
import { EffectsPanel } from "./components/EffectsPanel";
import { ExportPanel } from "./components/ExportPanel";
import { RegionList } from "./components/RegionList";
import { StatusBar } from "./components/StatusBar";
import { EmptyState } from "./components/EmptyState";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";

export default function App() {
  const activeFile = useStore((s) => s.getActiveFile());
  const setFfmpegStatus = useStore((s) => s.setFfmpegStatus);

  useKeyboardShortcuts();

  useEffect(() => {
    invoke<FfmpegStatus>("check_ffmpeg")
      .then(setFfmpegStatus)
      .catch((e) => console.error("ffmpeg check failed", e));
  }, [setFfmpegStatus]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (event.payload.type === "drop") {
          const paths = event.payload.paths;
          if (paths && paths.length > 0) {
            loadPaths(paths);
          }
        }
      })
      .then((fn) => { unlisten = fn; });
    return () => unlisten?.();
  }, []);

  return (
    <div className="app">
      <TitleBar />
      <div className="app-body">
        <aside className="sidebar sidebar-left">
          <FileQueue />
        </aside>
        <main className="main">
          {activeFile ? (
            <>
              <div className="waveform-container">
                <Waveform file={activeFile} />
              </div>
              <Transport />
              <div className="bottom-panels">
                <EffectsPanel />
                <ExportPanel />
              </div>
            </>
          ) : (
            <EmptyState />
          )}
        </main>
        <aside className="sidebar sidebar-right">
          <RegionList />
        </aside>
      </div>
      <StatusBar />
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
