export function snapToZeroCrossing(
  buffer: AudioBuffer,
  timeSeconds: number,
  maxWindowMs: number = 10,
): number {
  const sampleRate = buffer.sampleRate;
  const centerSample = Math.round(timeSeconds * sampleRate);
  const window = Math.round((maxWindowMs / 1000) * sampleRate);
  const channel = buffer.getChannelData(0);
  const len = channel.length;

  let bestOffset = 0;
  let bestScore = Infinity;

  for (let offset = 0; offset <= window; offset++) {
    for (const sign of offset === 0 ? [0] : [-1, 1]) {
      const idx = centerSample + sign * offset;
      if (idx <= 0 || idx >= len - 1) continue;
      const prev = channel[idx - 1];
      const curr = channel[idx];
      if ((prev <= 0 && curr >= 0) || (prev >= 0 && curr <= 0)) {
        const score = Math.abs(curr) + offset * 0.0001;
        if (score < bestScore) {
          bestScore = score;
          bestOffset = sign * offset;
          if (Math.abs(curr) < 0.001) {
            return (centerSample + bestOffset) / sampleRate;
          }
        }
      }
    }
  }

  if (bestScore === Infinity) return timeSeconds;
  return (centerSample + bestOffset) / sampleRate;
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
