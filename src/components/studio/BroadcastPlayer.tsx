import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { Coverage } from "@/lib/coverage";
import { SCENES, type SceneId } from "@/lib/scenes";

const ROLE_LABEL: Record<Coverage["segments"][number]["role"], string> = {
  reporter: "مراسل عكاظ AI",
  witness: "شاهد عيان",
  figure: "شخصية تاريخية",
};

/** Seconds a segment stays on screen when no voice track is available. */
function silentDuration(line: string) {
  return Math.max(3.5, line.length * 0.075);
}

type Props = {
  coverage: Coverage | null;
  scene: SceneId;
  audioUrl: string | null;
  idleLabel?: string | undefined;
};

export function BroadcastPlayer({ coverage, scene, audioUrl, idleLabel }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1 over the whole coverage
  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const segments = coverage?.segments ?? [];
  const weights = useMemo(() => {
    const lens = segments.map((s) => Math.max(20, s.line.length));
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return lens.map((l) => {
      const start = acc / total;
      acc += l;
      return { start, end: acc / total };
    });
  }, [segments]);
  const silentTotal = useMemo(() => segments.reduce((a, s) => a + silentDuration(s.line), 0), [segments]);

  // Reset whenever a new coverage or voice arrives.
  useEffect(() => {
    stop();
    setProgress(0);
    if (coverage) setTimeout(() => play(0), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverage, audioUrl]);

  useEffect(() => () => stop(), []);

  function tick() {
    const a = audioRef.current;
    if (audioUrl && a) {
      if (a.duration && isFinite(a.duration)) setProgress(Math.min(1, a.currentTime / a.duration));
      if (a.ended) {
        setPlaying(false);
        setProgress(1);
        return;
      }
    } else {
      const p = (performance.now() - startRef.current) / 1000 / silentTotal;
      setProgress(Math.min(1, p));
      if (p >= 1) {
        setPlaying(false);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function play(from = progress >= 1 ? 0 : progress) {
    if (!coverage) return;
    const a = audioRef.current;
    if (audioUrl && a) {
      if (from === 0) a.currentTime = 0;
      a.muted = muted;
      a.play().catch(() => setPlaying(false));
    } else {
      startRef.current = performance.now() - from * silentTotal * 1000;
    }
    setPlaying(true);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }

  function stop() {
    audioRef.current?.pause();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setPlaying(false);
  }

  const idx = Math.max(0, weights.findIndex((w) => progress >= w.start && progress < w.end));
  const current = segments[progress >= 1 ? segments.length - 1 : idx];
  const w = weights[idx];
  const segProgress = w ? Math.min(1, Math.max(0, (progress - w.start) / (w.end - w.start))) : 0;
  const words = current?.line.split(/\s+/) ?? [];
  const shownWords = progress >= 1 ? words.length : Math.ceil(segProgress * words.length * 1.05);
  const ended = coverage && progress >= 1;

  const bg = SCENES[coverage?.scene ?? scene].image;

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-[2rem] border border-border bg-ink shadow-card ring-8 ring-ink/80">
      <img key={bg} src={bg} alt="" className="absolute inset-0 h-full w-full object-cover animate-kenburns" />
      <div className="absolute inset-0 bg-scrim" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-20">
        <div className="h-1/3 w-full bg-gradient-to-b from-transparent via-primary/30 to-transparent animate-scan" />
      </div>
      {audioUrl && <audio ref={audioRef} src={audioUrl} preload="auto" />}

      {/* story progress */}
      <div className="absolute inset-x-3 top-3 flex gap-1" dir="rtl">
        {(segments.length ? segments : [0, 1, 2, 3]).map((_, i) => {
          const wi = weights[i];
          const fill = !wi ? 0 : progress >= wi.end ? 1 : progress <= wi.start ? 0 : (progress - wi.start) / (wi.end - wi.start);
          return (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/25">
              <span className="block h-full bg-foreground" style={{ width: `${fill * 100}%` }} />
            </span>
          );
        })}
      </div>

      {/* top chrome */}
      <div className="absolute inset-x-3 top-7 flex items-center justify-between">
        <span className="flex items-center gap-1.5 rounded-md bg-live px-2 py-1 text-[11px] font-bold text-live-foreground">
          <span className="size-1.5 rounded-full bg-live-foreground animate-pulse-live" /> مباشر
        </span>
        <span className="font-display text-sm font-bold">
          عكاظ <span className="text-primary">AI</span>
        </span>
      </div>
      {coverage && (
        <div className="absolute right-3 top-16 rounded-md bg-ink/70 px-2.5 py-1 text-[11px] text-sand backdrop-blur">
          📍 {coverage.era}
        </div>
      )}

      {!coverage && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <div>
            <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full border border-primary/50 bg-ink/60 backdrop-blur">
              <Play className="size-6 text-primary" />
            </div>
            <p className="font-display text-lg">{idleLabel ?? "في انتظار أمرك…"}</p>
          </div>
        </div>
      )}

      {coverage && current && (
        <div className="absolute inset-x-0 bottom-0 p-3">
          {/* caption */}
          <p key={idx} className="mb-3 animate-rise px-1 text-[18px] font-bold leading-relaxed [text-shadow:0_2px_12px_var(--ink)]">
            {words.map((wd, i) => (
              <span key={i} className={i < shownWords ? "text-foreground" : "text-foreground/30"}>
                {wd}{" "}
              </span>
            ))}
          </p>
          <p className="mb-2 px-1 text-[11px] text-sand/90">🔊 {current.sfx}</p>

          {/* lower third */}
          <div className="overflow-hidden rounded-lg">
            <div className="flex items-stretch">
              <span className="grid place-items-center bg-live px-2.5 text-xs font-bold text-live-foreground">عاجل</span>
              <span className="flex-1 bg-foreground px-3 py-1.5 text-[13px] font-bold leading-snug text-ink">{coverage.headline}</span>
            </div>
            <div className="flex items-center justify-between bg-primary px-3 py-1 text-[11px] text-primary-foreground">
              <span className="font-semibold">{current.speaker}</span>
              <span>{ROLE_LABEL[current.role]}</span>
            </div>
          </div>

          {/* ticker */}
          <div className="mt-1.5 overflow-hidden rounded-md bg-ink/85 py-1 text-[11px] text-foreground/80">
            <div className="flex w-max gap-8 whitespace-nowrap animate-ticker">
              {[...coverage.ticker, ...coverage.ticker].map((t, i) => (
                <span key={i}>◆ {t}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {ended && (
        <div className="absolute inset-x-6 top-1/3 animate-rise rounded-2xl bg-ink/85 p-4 text-center backdrop-blur">
          <p className="text-sm font-semibold">انتهى البث 🎬</p>
          <p className="mt-1 text-xs text-muted-foreground">{coverage.hashtags.join(" ")}</p>
        </div>
      )}

      {/* controls */}
      {coverage && (
        <div className="absolute left-3 top-16 flex flex-col gap-2">
          <button
            type="button"
            aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
            onClick={() => (playing ? stop() : play())}
            className="grid size-9 place-items-center rounded-full bg-ink/70 text-foreground backdrop-blur transition hover:bg-ink"
          >
            {playing ? <Pause className="size-4" /> : ended ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
          </button>
          {audioUrl && (
            <button
              type="button"
              aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
              onClick={() => {
                const m = !muted;
                setMuted(m);
                if (audioRef.current) audioRef.current.muted = m;
              }}
              className="grid size-9 place-items-center rounded-full bg-ink/70 text-foreground backdrop-blur transition hover:bg-ink"
            >
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
