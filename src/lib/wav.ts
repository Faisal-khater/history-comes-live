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

/** Cuts the part of a 16-bit PCM WAV between two fractions (0..1) of its length into a new WAV. */
export function sliceWav(wav: Uint8Array, from: number, to: number): Uint8Array {
  const v = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const tag = (o: number) => String.fromCharCode(wav[o]!, wav[o + 1]!, wav[o + 2]!, wav[o + 3]!);
  let o = 12, fmt = -1, data = -1, size = 0;
  while (o + 8 <= wav.length) {
    const id = tag(o), sz = v.getUint32(o + 4, true);
    if (id === "fmt ") fmt = o + 8;
    if (id === "data") { data = o + 8; size = Math.min(sz, wav.length - data); break; }
    o += 8 + sz + (sz % 2);
  }
  if (fmt < 0 || data < 0) throw new Error("Not a WAV");
  const align = v.getUint16(fmt + 12, true) || 2;
  const cut = (f: number) => Math.floor((Math.min(1, Math.max(0, f)) * size) / align) * align;
  const pcm = wav.subarray(data + cut(from), data + cut(to));
  const out = new Uint8Array(44 + pcm.length);
  out.set(wav.subarray(0, 36)); // RIFF + fmt chunk (16-byte PCM fmt)
  out.set(wav.subarray(fmt - 8, fmt + 16), 12);
  const h = new DataView(out.buffer);
  h.setUint32(16, 16, true);
  out.set([0x64, 0x61, 0x74, 0x61], 36);
  h.setUint32(40, pcm.length, true);
  h.setUint32(4, 36 + pcm.length, true);
  out.set(pcm, 44);
  return out;
}
