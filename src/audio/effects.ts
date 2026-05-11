import type { EffectSettings, FadeCurve } from "./types";

export function sliceBuffer(
  source: AudioBuffer,
  startSec: number,
  endSec: number,
): AudioBuffer {
  const sampleRate = source.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(source.length, Math.ceil(endSec * sampleRate));
  const length = Math.max(1, endSample - startSample);
  const numChannels = source.numberOfChannels;

  const out = new AudioContext().createBuffer(numChannels, length, sampleRate);
  for (let c = 0; c < numChannels; c++) {
    const src = source.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < length; i++) dst[i] = src[startSample + i];
  }
  return out;
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function fadeShape(t: number, curve: FadeCurve): number {
  const x = Math.max(0, Math.min(1, t));
  switch (curve) {
    case "linear":
      return x;
    case "exponential":
      return x * x;
    case "logarithmic":
      return Math.sqrt(x);
    case "scurve":
      return x * x * (3 - 2 * x);
  }
}

export function applyFades(
  buffer: AudioBuffer,
  fadeInMs: number,
  fadeOutMs: number,
  curve: FadeCurve,
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const fadeInSamples = Math.min(buffer.length, Math.floor((fadeInMs / 1000) * sampleRate));
  const fadeOutSamples = Math.min(buffer.length, Math.floor((fadeOutMs / 1000) * sampleRate));
  if (fadeInSamples === 0 && fadeOutSamples === 0) return buffer;

  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < fadeInSamples; i++) {
      data[i] *= fadeShape(i / fadeInSamples, curve);
    }
    const start = buffer.length - fadeOutSamples;
    for (let i = 0; i < fadeOutSamples; i++) {
      data[start + i] *= fadeShape(1 - i / fadeOutSamples, curve);
    }
  }
  return buffer;
}

export function applyGain(buffer: AudioBuffer, gainDb: number): AudioBuffer {
  if (gainDb === 0) return buffer;
  const factor = dbToLinear(gainDb);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] *= factor;
  }
  return buffer;
}

export function applyNormalize(buffer: AudioBuffer, targetDb: number): AudioBuffer {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
    }
  }
  if (peak === 0) return buffer;
  const target = dbToLinear(targetDb);
  const factor = target / peak;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] *= factor;
  }
  return buffer;
}

export function trimSilence(
  buffer: AudioBuffer,
  thresholdDb: number,
  trimStart: boolean,
  trimEnd: boolean,
): AudioBuffer {
  if (!trimStart && !trimEnd) return buffer;
  const threshold = dbToLinear(thresholdDb);
  const ch0 = buffer.getChannelData(0);
  const len = buffer.length;

  let start = 0;
  let end = len;

  if (trimStart) {
    for (let i = 0; i < len; i++) {
      let amp = Math.abs(ch0[i]);
      for (let c = 1; c < buffer.numberOfChannels; c++) {
        amp = Math.max(amp, Math.abs(buffer.getChannelData(c)[i]));
      }
      if (amp > threshold) { start = i; break; }
    }
  }
  if (trimEnd) {
    for (let i = len - 1; i >= start; i--) {
      let amp = Math.abs(ch0[i]);
      for (let c = 1; c < buffer.numberOfChannels; c++) {
        amp = Math.max(amp, Math.abs(buffer.getChannelData(c)[i]));
      }
      if (amp > threshold) { end = i + 1; break; }
    }
  }
  if (start === 0 && end === len) return buffer;

  const out = new AudioContext().createBuffer(buffer.numberOfChannels, end - start, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < end - start; i++) dst[i] = src[start + i];
  }
  return out;
}

export async function applyFilters(
  buffer: AudioBuffer,
  highPassHz: number,
  lowPassHz: number,
): Promise<AudioBuffer> {
  if (highPassHz <= 0 && lowPassHz <= 0) return buffer;
  const ctx = new OfflineAudioContext(
    buffer.numberOfChannels,
    buffer.length,
    buffer.sampleRate,
  );
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  let node: AudioNode = src;
  if (highPassHz > 0) {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = highPassHz;
    node.connect(hp);
    node = hp;
  }
  if (lowPassHz > 0) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lowPassHz;
    node.connect(lp);
    node = lp;
  }
  node.connect(ctx.destination);
  src.start();
  return ctx.startRendering();
}

export async function applySpeed(buffer: AudioBuffer, speed: number): Promise<AudioBuffer> {
  if (Math.abs(speed - 1.0) < 0.001) return buffer;
  const newLength = Math.ceil(buffer.length / speed);
  const ctx = new OfflineAudioContext(
    buffer.numberOfChannels,
    newLength,
    buffer.sampleRate,
  );
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = speed;
  src.connect(ctx.destination);
  src.start();
  return ctx.startRendering();
}

export function convertChannels(buffer: AudioBuffer, target: "mono" | "stereo" | "source"): AudioBuffer {
  if (target === "source") return buffer;
  if (target === "mono" && buffer.numberOfChannels === 1) return buffer;
  if (target === "stereo" && buffer.numberOfChannels === 2) return buffer;

  const ctx = new AudioContext();
  if (target === "mono") {
    const out = ctx.createBuffer(1, buffer.length, buffer.sampleRate);
    const dst = out.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      let sum = 0;
      for (let c = 0; c < buffer.numberOfChannels; c++) sum += buffer.getChannelData(c)[i];
      dst[i] = sum / buffer.numberOfChannels;
    }
    return out;
  }
  // mono -> stereo
  const out = ctx.createBuffer(2, buffer.length, buffer.sampleRate);
  const src = buffer.getChannelData(0);
  out.getChannelData(0).set(src);
  out.getChannelData(1).set(src);
  return out;
}

export async function resampleBuffer(buffer: AudioBuffer, targetSampleRate: number): Promise<AudioBuffer> {
  if (buffer.sampleRate === targetSampleRate) return buffer;
  const newLength = Math.ceil(buffer.length * targetSampleRate / buffer.sampleRate);
  const ctx = new OfflineAudioContext(buffer.numberOfChannels, newLength, targetSampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  return ctx.startRendering();
}

export async function processBuffer(
  source: AudioBuffer,
  startSec: number,
  endSec: number,
  effects: EffectSettings,
): Promise<AudioBuffer> {
  let buf = sliceBuffer(source, startSec, endSec);
  buf = trimSilence(buf, effects.silenceThresholdDb, effects.trimSilenceStart, effects.trimSilenceEnd);
  if (effects.highPassHz > 0 || effects.lowPassHz > 0) {
    buf = await applyFilters(buf, effects.highPassHz, effects.lowPassHz);
  }
  if (Math.abs(effects.speed - 1.0) > 0.001) {
    buf = await applySpeed(buf, effects.speed);
  }
  buf = applyGain(buf, effects.gainDb);
  if (effects.normalize) {
    buf = applyNormalize(buf, effects.normalizeTargetDb);
  }
  buf = applyFades(buf, effects.fadeInMs, effects.fadeOutMs, effects.fadeCurve);
  return buf;
}

export function getPeakDb(buffer: AudioBuffer): number {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
    }
  }
  if (peak === 0) return -Infinity;
  return 20 * Math.log10(peak);
}

export function getRmsDb(buffer: AudioBuffer): number {
  let sum = 0;
  let count = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      sum += data[i] * data[i];
      count++;
    }
  }
  if (count === 0) return -Infinity;
  const rms = Math.sqrt(sum / count);
  if (rms === 0) return -Infinity;
  return 20 * Math.log10(rms);
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
