import { segmentWeights } from "./broadcast";

/**
 * Records the finished broadcast into one video file in the browser: the anchor's HeyGen video,
 * cut to each guest's HeyGen clip on their turn, with the broadcast voice. Runs in real time.
 */
export async function exportBroadcastVideo(opts: {
  audioUrl: string;
  anchorVideoUrl: string;
  segments: { line: string; speaker: string; role: string }[];
  guestVideos: Record<number, string>;
  onProgress?: (p: number) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; ext: string }> {
  const W = 720, H = 1280;
  const weights = segmentWeights(opts.segments);
  const load = (src: string) =>
    new Promise<HTMLVideoElement>((ok, bad) => {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.onloadeddata = () => ok(v);
      v.onerror = () => bad(new Error("video load failed"));
      v.src = src;
    });
  const anchor = await load(opts.anchorVideoUrl);
  const guests: Record<number, HTMLVideoElement> = {};
  for (const [i, url] of Object.entries(opts.guestVideos)) {
    try { guests[Number(i)] = await load(url); } catch { /* that guest falls back to the anchor shot */ }
  }
  const audio = new Audio(opts.audioUrl);
  audio.preload = "auto";
  await new Promise<void>((ok, bad) => { audio.oncanplaythrough = () => ok(); audio.onerror = () => bad(new Error("audio load failed")); audio.load(); });

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d")!;
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  ctx.createMediaElementSource(audio).connect(dest);
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
  const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 5_000_000 } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  const cover = (v: HTMLVideoElement) => {
    const s = Math.max(W / v.videoWidth, H / v.videoHeight);
    const w = v.videoWidth * s, h = v.videoHeight * s;
    g.drawImage(v, (W - w) / 2, (H - h) * 0.2, w, h);
  };
  const sync = (v: HTMLVideoElement, t: number) => {
    if (Math.abs(v.currentTime - t) > 0.3) v.currentTime = Math.max(0, t);
    if (v.paused) void v.play().catch(() => {});
  };

  const done = new Promise<void>((ok) => { rec.onstop = () => ok(); });
  rec.start(1000);
  await ctx.resume();
  await audio.play();
  await new Promise<void>((finish) => {
    let current: HTMLVideoElement | null = null;
    const frame = () => {
      if (opts.signal?.aborted || audio.ended) return finish();
      const d = audio.duration || 1, t = audio.currentTime, f = t / d;
      const idx = Math.max(0, weights.findIndex((w) => f >= w.start && f < w.end));
      const gv = guests[idx];
      const v = gv ?? anchor;
      if (current && current !== v) current.pause();
      current = v;
      sync(v, gv ? t - weights[idx]!.start * d : t);
      g.fillStyle = "#011009";
      g.fillRect(0, 0, W, H);
      if (v.readyState >= 2) cover(v);
      const seg = opts.segments[idx];
      if (seg) {
        g.fillStyle = "rgba(1,16,9,0.72)";
        g.fillRect(0, H - 120, W, 120);
        g.fillStyle = "#EFBA64";
        g.font = "bold 34px sans-serif";
        g.textAlign = "right";
        g.direction = "rtl";
        g.fillText(seg.speaker, W - 32, H - 52);
      }
      opts.onProgress?.(Math.min(1, f));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  audio.pause();
  anchor.pause();
  Object.values(guests).forEach((v) => v.pause());
  rec.stop();
  await done;
  void ctx.close();
  if (opts.signal?.aborted) throw new Error("cancelled");
  const mime = rec.mimeType || type || "video/webm";
  return { blob: new Blob(chunks, { type: mime }), ext: mime.includes("mp4") ? "mp4" : "webm" };
}
