import { useEffect, useRef, type RefObject } from "react";

/**
 * Drives the anchor's mouth from the real voice: reads the loudness of the playing
 * audio every frame and writes it to the `--mouth` CSS variable (0..1) on `target`.
 * Falls back to a natural-looking flap when no audio can be measured.
 */
export function useMouthSync(opts: {
  target: RefObject<HTMLElement | null>;
  speaking: boolean;
  /** The audio element whose sound is the anchor's voice right now. */
  getAudio: () => HTMLAudioElement | null;
}) {
  const ctxRef = useRef<AudioContext | null>(null);
  const sources = useRef(new WeakMap<object, { node: AudioNode; analyser: AnalyserNode }>());
  const latest = useRef(opts);
  latest.current = opts;

  useEffect(() => {
    let raf = 0;
    let level = 0;
    let buf: Uint8Array<ArrayBuffer> | null = null;

    function analyserFor(audio: HTMLAudioElement): AnalyserNode | null {
      try {
        const ctx = (ctxRef.current ??= new AudioContext());
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
        const key: object = audio.srcObject ?? audio;
        const hit = sources.current.get(key);
        if (hit) return hit.analyser;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.35;
        let node: AudioNode;
        if (audio.srcObject instanceof MediaStream) {
          if (!audio.srcObject.getAudioTracks().length) return null;
          node = ctx.createMediaStreamSource(audio.srcObject);
          node.connect(analyser); // the <audio> element still plays the call itself
        } else {
          if (!audio.src) return null;
          node = ctx.createMediaElementSource(audio);
          node.connect(analyser);
          analyser.connect(ctx.destination); // element audio now flows through the graph
        }
        sources.current.set(key, { node, analyser });
        return analyser;
      } catch {
        return null;
      }
    }

    function frame(t: number) {
      const { target, speaking, getAudio } = latest.current;
      let goal = 0;
      if (speaking) {
        const audio = getAudio();
        const analyser = audio && !audio.paused ? analyserFor(audio) : null;
        let measured = -1;
        if (analyser) {
          if (!buf || buf.length !== analyser.fftSize) buf = new Uint8Array(analyser.fftSize);
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i]! - 128) / 128;
            sum += v * v;
          }
          measured = Math.min(1, Math.sqrt(sum / buf.length) * 6);
        }
        // Silent timeline or unreadable stream: syllable-like flapping.
        goal =
          measured >= 0
            ? measured < 0.08 ? 0 : measured
            : Math.max(0, Math.sin(t / 95) * 0.5 + Math.sin(t / 37) * 0.35 + 0.15);
      }
      level += (goal - level) * (goal > level ? 0.55 : 0.3);
      target.current?.style.setProperty("--mouth", level.toFixed(3));
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
}
