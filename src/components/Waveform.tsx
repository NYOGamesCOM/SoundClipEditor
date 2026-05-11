import { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import RegionsPlugin, { type Region as WsRegion } from "wavesurfer.js/dist/plugins/regions.esm.js";
import TimelinePlugin from "wavesurfer.js/dist/plugins/timeline.esm.js";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.esm.js";
import ZoomPlugin from "wavesurfer.js/dist/plugins/zoom.esm.js";
import SpectrogramPlugin from "wavesurfer.js/dist/plugins/spectrogram.esm.js";
import { useShallow } from "zustand/react/shallow";
import { useStore, type AudioFile } from "../state/store";
import { registerWaveSurfer } from "../state/transport";
import { snapToZeroCrossing } from "../audio/zeroCrossing";

interface Props {
  file: AudioFile;
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numChannels * 2;
  const dataSize = numFrames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  let p = 0;
  const writeStr = (s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(p++, s.charCodeAt(i)); };
  writeStr("RIFF");
  view.setUint32(p, 36 + dataSize, true); p += 4;
  writeStr("WAVE");
  writeStr("fmt ");
  view.setUint32(p, 16, true); p += 4;
  view.setUint16(p, 1, true); p += 2;
  view.setUint16(p, numChannels, true); p += 2;
  view.setUint32(p, sampleRate, true); p += 4;
  view.setUint32(p, sampleRate * blockAlign, true); p += 4;
  view.setUint16(p, blockAlign, true); p += 2;
  view.setUint16(p, 16, true); p += 2;
  writeStr("data");
  view.setUint32(p, dataSize, true); p += 4;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      let s = Math.max(-1, Math.min(1, buffer.getChannelData(c)[i]));
      view.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      p += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

export function Waveform({ file }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const regionsRef = useRef<ReturnType<typeof RegionsPlugin.create> | null>(null);
  const wsRegionsRef = useRef<Map<string, WsRegion>>(new Map());
  const [isReady, setIsReady] = useState(false);

  const showSpectrogram = useStore((s) => s.showSpectrogram);
  const regions = useStore(useShallow((s) => s.regions.filter((r) => r.fileId === file.id)));
  const activeRegionId = useStore((s) => s.activeRegionId);
  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const addRegion = useStore((s) => s.addRegion);
  const updateRegion = useStore((s) => s.updateRegion);
  const setActiveRegion = useStore((s) => s.setActiveRegion);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const regionsPlugin = RegionsPlugin.create();
    const plugins: Array<unknown> = [
      regionsPlugin,
      TimelinePlugin.create({
        height: 22,
        timeInterval: 0.5,
        primaryLabelInterval: 5,
        style: { fontSize: "10px", color: "#7e8590" },
      }),
      HoverPlugin.create({
        lineColor: "#a5b4fc",
        lineWidth: 1,
        labelBackground: "#1a1d23",
        labelColor: "#e6e9ef",
        labelSize: "11px",
      }),
      ZoomPlugin.create({ scale: 0.2, maxZoom: 1000 }),
    ];

    if (showSpectrogram) {
      plugins.push(
        SpectrogramPlugin.create({
          labels: true,
          height: 140,
          splitChannels: false,
          scale: "mel",
          frequencyMax: 8000,
          frequencyMin: 0,
          fftSamples: 1024,
          labelsBackground: "#0f1115",
        }),
      );
    }

    const ws = WaveSurfer.create({
      container,
      height: showSpectrogram ? 130 : 220,
      waveColor: "#818cf8",
      progressColor: "#c7d2fe",
      cursorColor: "#f0abfc",
      cursorWidth: 2,
      barWidth: 0,
      barRadius: 0,
      normalize: false,
      minPxPerSec: 100,
      autoCenter: true,
      hideScrollbar: false,
      plugins: plugins as never,
    });

    wsRef.current = ws;
    regionsRef.current = regionsPlugin;
    registerWaveSurfer(ws);

    ws.loadBlob(audioBufferToWavBlob(file.buffer));

    ws.on("ready", () => setIsReady(true));
    ws.on("play", () => setIsPlaying(true));
    ws.on("pause", () => setIsPlaying(false));
    ws.on("finish", () => setIsPlaying(false));

    regionsPlugin.enableDragSelection({ color: "rgba(99,102,241,0.18)" });

    regionsPlugin.on("region-created", (region) => {
      const inMap = Array.from(wsRegionsRef.current.values()).find((r) => r === region);
      if (inMap) return;
      let start = region.start;
      let end = region.end;
      if (useStore.getState().snapToZero) {
        start = snapToZeroCrossing(file.buffer, start, useStore.getState().zeroSnapMs);
        end = snapToZeroCrossing(file.buffer, end, useStore.getState().zeroSnapMs);
        region.setOptions({ start, end });
      }
      const newId = addRegion(file.id, start, end);
      wsRegionsRef.current.set(newId, region);
      region.setOptions({ id: newId, drag: true, resize: true });
    });

    regionsPlugin.on("region-updated", (region) => {
      const entry = Array.from(wsRegionsRef.current.entries()).find(([, r]) => r === region);
      if (!entry) return;
      const [storeId] = entry;
      let start = region.start;
      let end = region.end;
      if (useStore.getState().snapToZero) {
        const snapMs = useStore.getState().zeroSnapMs;
        start = snapToZeroCrossing(file.buffer, start, snapMs);
        end = snapToZeroCrossing(file.buffer, end, snapMs);
        if (Math.abs(start - region.start) > 0.0001 || Math.abs(end - region.end) > 0.0001) {
          region.setOptions({ start, end });
        }
      }
      updateRegion(storeId, { start, end });
    });

    regionsPlugin.on("region-clicked", (region, e) => {
      e.stopPropagation();
      const entry = Array.from(wsRegionsRef.current.entries()).find(([, r]) => r === region);
      if (entry) setActiveRegion(entry[0]);
      region.play();
    });

    return () => {
      registerWaveSurfer(null);
      ws.destroy();
      wsRegionsRef.current.clear();
      wsRef.current = null;
      regionsRef.current = null;
      setIsReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id, showSpectrogram]);

  // Sync store regions → WaveSurfer regions
  useEffect(() => {
    if (!isReady || !regionsRef.current) return;
    const wsRegions = wsRegionsRef.current;

    for (const [id, wsRegion] of wsRegions) {
      if (!regions.find((r) => r.id === id)) {
        wsRegion.remove();
        wsRegions.delete(id);
      }
    }

    for (const r of regions) {
      const existing = wsRegions.get(r.id);
      const color = r.id === activeRegionId ? "rgba(244,114,182,0.22)" : r.color;
      if (existing) {
        if (Math.abs(existing.start - r.start) > 0.0001 || Math.abs(existing.end - r.end) > 0.0001) {
          existing.setOptions({ start: r.start, end: r.end });
        }
        existing.setOptions({ color });
      } else {
        const wsRegion = regionsRef.current.addRegion({
          id: r.id,
          start: r.start,
          end: r.end,
          color,
          content: r.label,
          drag: true,
          resize: true,
        });
        wsRegions.set(r.id, wsRegion);
      }
    }
  }, [regions, activeRegionId, isReady]);

  // Loop active region during playback
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || !isReady) return;
    const handler = () => {
      const s = useStore.getState();
      if (!s.loopRegion) return;
      const active = s.getActiveRegion();
      if (!active) return;
      const t = ws.getCurrentTime();
      if (t >= active.end - 0.005) {
        ws.setTime(active.start);
      }
    };
    ws.on("timeupdate", handler);
    return () => { ws.un("timeupdate", handler); };
  }, [isReady]);

  return (
    <div className="waveform">
      <div ref={containerRef} className="waveform-canvas" />
      <div className="waveform-help">
        Drag on the waveform to create a region · Scroll to zoom · Click region to select & preview
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
