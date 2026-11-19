/** Joins voice clips (WAV or raw 16-bit PCM) into one playable WAV so the long story plays as one track. */
export function mergeWav(clips: Uint8Array[], fallbackRate = 24000): Blob {
  let rate = fallbackRate;
  let channels = 1;
  let bits = 16;
  const pcm: Uint8Array[] = [];
  for (const b of clips) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const tag = (o: number) => String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!);
    if (b.length > 12 && tag(0) === "RIFF") {
      let o = 12;
      while (o + 8 <= b.length) {
        const id = tag(o);
        const size = v.getUint32(o + 4, true);
        if (id === "fmt ") {
          channels = v.getUint16(o + 10, true);
          rate = v.getUint32(o + 12, true);
          bits = v.getUint16(o + 22, true);
        } else if (id === "data") {
          pcm.push(b.subarray(o + 8, Math.min(b.length, o + 8 + size)));
          break;
        }
        o += 8 + size + (size % 2);
      }
    } else pcm.push(b);
  }
  const gap = new Uint8Array(Math.round(rate * 0.35) * channels * (bits / 8)); // short breath between parts
  const parts = pcm.flatMap((p, i) => (i ? [gap, p] : [p]));
  const len = parts.reduce((a, p) => a + p.length, 0);
  const h = new DataView(new ArrayBuffer(44));
  const w = (o: number, s: string) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); h.setUint32(4, 36 + len, true); w(8, "WAVE"); w(12, "fmt ");
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, channels, true);
  h.setUint32(24, rate, true); h.setUint32(28, (rate * channels * bits) / 8, true);
  h.setUint16(32, (channels * bits) / 8, true); h.setUint16(34, bits, true);
  w(36, "data"); h.setUint32(40, len, true);
  return new Blob([h.buffer, ...parts.map((p) => p.slice().buffer)], { type: "audio/wav" });
}
