export function encodeWav(buffer: AudioBuffer, bitDepth: 16 | 24 | 32): Uint8Array {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const isFloat = bitDepth === 32;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const fmtChunkSize = isFloat ? 18 : 16;
  const factChunkSize = isFloat ? 12 : 0;
  const totalSize = 4 + (8 + fmtChunkSize) + factChunkSize + (8 + dataSize);

  const out = new ArrayBuffer(8 + totalSize);
  const view = new DataView(out);
  let p = 0;

  const writeStr = (s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(p++, s.charCodeAt(i));
  };

  writeStr("RIFF");
  view.setUint32(p, totalSize, true); p += 4;
  writeStr("WAVE");

  writeStr("fmt ");
  view.setUint32(p, fmtChunkSize, true); p += 4;
  view.setUint16(p, isFloat ? 3 : 1, true); p += 2;
  view.setUint16(p, numChannels, true); p += 2;
  view.setUint32(p, sampleRate, true); p += 4;
  view.setUint32(p, byteRate, true); p += 4;
  view.setUint16(p, blockAlign, true); p += 2;
  view.setUint16(p, bitDepth, true); p += 2;
  if (isFloat) {
    view.setUint16(p, 0, true); p += 2;
    writeStr("fact");
    view.setUint32(p, 4, true); p += 4;
    view.setUint32(p, numFrames, true); p += 4;
  }

  writeStr("data");
  view.setUint32(p, dataSize, true); p += 4;

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));

  if (bitDepth === 16) {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        let s = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        p += 2;
      }
    }
  } else if (bitDepth === 24) {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        let s = Math.max(-1, Math.min(1, channels[c][i]));
        const intVal = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
        view.setUint8(p, intVal & 0xff); p++;
        view.setUint8(p, (intVal >> 8) & 0xff); p++;
        view.setUint8(p, (intVal >> 16) & 0xff); p++;
      }
    }
  } else {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        view.setFloat32(p, channels[c][i], true);
        p += 4;
      }
    }
  }

  return new Uint8Array(out);
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
