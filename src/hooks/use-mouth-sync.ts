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
    let round = 0.5; // 0 = wide vowel (ee), 1 = rounded (oo)
    let env = 0; // slow speech envelope
    let talk = 0;
    let nod = 0, brow = 0, hand = 0, handSide = 1;
    let lastPeak = 0, lastLoud = 0, lastGesture = 0;
    let buf: Uint8Array<ArrayBuffer> | null = null;
    let peak = 0.08, floor = 0.02, sylStart = 0, sylEnd = 0, sylAmp = 0;

    function analyserFor(audio: HTMLAudioElement): AnalyserNode | null {
      try {
        const ctx = (ctxRef.current ??= new AudioContext());
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
        const key: object = audio.srcObject ?? audio;
        const hit = sources.current.get(key);
        if (hit) return hit.analyser;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.2;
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

    let lastT = 0;
    function frame(t: number) {
      // Frame-rate independent smoothing: same lip timing at 20, 60 or 120 fps.
      const k = Math.min(4, lastT ? (t - lastT) / 16.67 : 1);
      lastT = t;
      const ease = (a: number) => 1 - Math.pow(1 - a, k);
      const { target, speaking, getAudio } = latest.current;
      let goal = 0;
      if (speaking) {
        const audio = getAudio();
        const analyser = audio && !audio.paused ? analyserFor(audio) : null;
        let measured = -1;
        if (analyser) {
          // Energy in the speech band only (~250–3500 Hz), so breath/hiss don't move the lips.
          if (!buf || buf.length !== analyser.frequencyBinCount) buf = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(buf);
          const hz = analyser.context.sampleRate / analyser.fftSize;
          const lo = Math.max(1, Math.floor(250 / hz)), hi = Math.min(buf.length - 1, Math.ceil(3500 / hz));
          let sum = 0, low = 0;
          const mid = Math.round(900 / hz);
          for (let i = lo; i <= hi; i++) {
            sum += buf[i]!;
            if (i < mid) low += buf[i]!;
          }
          // Vowel shape: energy in the low band means rounder lips, high band means wider lips.
          if (sum > 0) round += (low / sum - round) * 0.25; // per analyser read
          const raw = sum / ((hi - lo + 1) * 255);
          // Adaptive range: follow the loudest recent speech so quiet and loud voices both use the full mouth.
          peak = Math.max(raw, peak * 0.995, 0.08);
          floor = raw < floor ? raw : floor + (raw - floor) * 0.002;
          const n = (raw - floor * 1.15) / (peak - floor * 1.15 || 1);
          measured = n < 0.12 ? 0 : Math.min(0.85, Math.pow(n, 1.1) * 1.05);
        }
        // Silent timeline or unreadable stream: syllable-like opening/closing (~5 per second).
        if (measured < 0) {
          if (t >= sylEnd) {
            sylStart = t;
            sylEnd = t + 140 + Math.random() * 130;
            sylAmp = Math.random() < 0.15 ? 0 : 0.25 + Math.random() * 0.45;
          }
          // Lips meet briefly between syllables (last ~30% of each beat), like real speech.
          const ph = (t - sylStart) / (sylEnd - sylStart);
          measured = ph > 0.7 ? 0 : sylAmp * Math.sin((Math.PI * ph) / 0.7);
        }
        goal = measured;
      }
      // Close fast when he stops or gets interrupted, so the lips never hang open over silence.
      level += (goal - level) * ease(goal > level ? 0.5 : speaking ? 0.32 : 0.6);
      env += (level - env) * ease(0.04);
      talk += ((speaking ? 1 : 0) - talk) * ease(0.05);
      // Emphasis: a syllable clearly louder than the running speech -> nod + raised brows.
      if (speaking && level > 0.32 && level > env * 1.5 && t - lastPeak > 380) {
        lastPeak = t;
        nod = Math.min(1, nod + 0.7);
        if (Math.random() < 0.55) brow = 1;
      }
      // Hand gesture at the start of a phrase (after a short pause) and now and then while explaining.
      if (speaking && level > 0.2) {
        if ((t - lastLoud > 300 || t - lastGesture > 1500) && t - lastGesture > 700) {
          lastGesture = t;
          hand = 0.75 + Math.random() * 0.25;
          handSide = -handSide; // alternate sides like a real presenter
        }
        lastLoud = t;
      }
      nod *= Math.pow(0.9, k);
      brow *= Math.pow(0.955, k);
      hand *= Math.pow(0.965, k);
      const tilt = talk * (Math.sin(t / 1400) * 0.7 + Math.sin(t / 610) * 0.3);
      const el = target.current;
      if (el) {
        el.style.setProperty("--mouth", level.toFixed(3));
        el.style.setProperty("--round", round.toFixed(3));
        el.style.setProperty("--talk", talk.toFixed(3));
        el.style.setProperty("--nod", nod.toFixed(3));
        el.style.setProperty("--brow", brow.toFixed(3));
        el.style.setProperty("--hand", (hand * handSide).toFixed(3));
        el.style.setProperty("--hand-lift", hand.toFixed(3));
        el.style.setProperty("--tilt", tilt.toFixed(3));
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
}
