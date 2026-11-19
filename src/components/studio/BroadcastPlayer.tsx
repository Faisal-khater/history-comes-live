import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { Coverage } from "@/lib/coverage";
import { SCENES, type SceneId } from "@/lib/scenes";
import { ANCHOR_MASTER_URL, type MediaState } from "@/lib/broadcast";
import { useMouthSync } from "@/hooks/use-mouth-sync";

const ROLE_LABEL: Record<Coverage["segments"][number]["role"], string> = {
  reporter: "مذيع عكاظ AI",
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
  /** The anchor re-dressed for this coverage's era; null until it arrives. */
  anchorUrl: string | null;
  /** True while the voice / era outfit are still being made: show the prep screen, don't play. */
  holding: boolean;
  prep: { voice: MediaState; anchor: MediaState };
  idleLabel?: string | undefined;
  /** A live mic call with the anchor is on: pause the broadcast and keep him full-frame. */
  call?: { active: boolean; speaking: boolean; caption: string };
  /** The live call's audio element, so his lips follow his voice on the call too. */
  callAudioRef?: React.RefObject<HTMLAudioElement | null>;
};

export function BroadcastPlayer({ coverage, scene, audioUrl, anchorUrl, holding, prep, idleLabel, call, callAudioRef }: Props) {
  const faceRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1 over the whole coverage
  const [eraLoaded, setEraLoaded] = useState(false);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const withAudioRef = useRef(false); // which clock the current playback follows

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

  useEffect(() => setEraLoaded(false), [anchorUrl]);

  // Go live once the coverage is in and nothing is being held back.
  useEffect(() => {
    stop();
    setProgress(0);
    if (coverage && !holding) {
      const t = setTimeout(() => play(0), 900);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverage, holding]);

  useEffect(() => () => stop(), []);
  const calling = Boolean(call?.active);
  useEffect(() => {
    if (calling) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calling]);

  function tick() {
    const a = audioRef.current;
    if (withAudioRef.current && a) {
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
    withAudioRef.current = Boolean(audioUrl && a);
    if (withAudioRef.current && a) {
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

  const live = Boolean(coverage && !holding);
  const idx = Math.max(0, weights.findIndex((w) => progress >= w.start && progress < w.end));
  const current = live ? segments[progress >= 1 ? segments.length - 1 : idx] : undefined;
  const w = weights[idx];
  const segProgress = w ? Math.min(1, Math.max(0, (progress - w.start) / (w.end - w.start))) : 0;
  const words = current?.line.split(/\s+/) ?? [];
  const shownWords = progress >= 1 ? words.length : Math.ceil(segProgress * words.length * 1.05);
  const ended = live && progress >= 1;

  // The anchor fills the frame when he speaks (and before going live); guests get the scene with him in a corner window.
  const anchorFull = calling || !live || !current || current.role === "reporter" || ended;
  const anchorSpeaking = calling ? Boolean(call?.speaking) : live && playing && current?.role === "reporter";
  const showEra = Boolean(anchorUrl && eraLoaded);
  useMouthSync({
    target: faceRef,
    speaking: anchorSpeaking,
    getAudio: () => (calling ? (callAudioRef?.current ?? null) : withAudioRef.current ? audioRef.current : null),
  });
  const bg = SCENES[coverage?.scene ?? scene].image;

  const anchorLayer = (cls: string) => (
    <>
      <img src={ANCHOR_MASTER_URL} alt="مذيع عكاظ AI" className={`absolute inset-0 h-full w-full object-cover ${cls}`} />
      {anchorUrl && (
        <img
          key={anchorUrl}
          src={anchorUrl}
          alt={coverage ? `المذيع بزي ${coverage.era}` : ""}
          onLoad={() => setEraLoaded(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ${cls} ${showEra ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </>
  );

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-[2rem] border border-border bg-ink shadow-card ring-8 ring-ink/80">
      <img key={bg} src={bg} alt="" className="absolute inset-0 h-full w-full object-cover animate-kenburns" />

      {/* full-frame anchor */}
      <div className={`absolute inset-0 transition-opacity duration-700 ${anchorFull ? "opacity-100" : "opacity-0"}`}>
        <div className="absolute inset-0 animate-kenburns">
          <div ref={faceRef} className={`anchor-face absolute inset-0 origin-[50%_35%] ${anchorSpeaking ? "anchor-live" : "animate-breathe"}`}>
            {anchorLayer("object-[50%_20%]")}
            {/* lip sync: dark mouth opening + the chin/lower lip dropping with the voice */}
            {/* expression and gestures: raised brows on emphasis, hands moving while he explains */}
            <div aria-hidden className="anchor-hands">{anchorLayer("object-[50%_20%]")}</div>
            <div aria-hidden className="anchor-brows">{anchorLayer("object-[50%_20%]")}</div>
            <div aria-hidden className="anchor-mouth" />
            <div aria-hidden className="anchor-jaw">{anchorLayer("object-[50%_20%]")}</div>
          </div>
        </div>
      </div>

      <div className="absolute inset-0 bg-scrim" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-20">
        <div className="h-1/3 w-full bg-gradient-to-b from-transparent via-primary/30 to-transparent animate-scan" />
      </div>
      {audioUrl && <audio ref={audioRef} src={audioUrl} preload="auto" />}

      {/* story progress */}
      <div className="absolute inset-x-3 top-3 flex gap-1" dir="rtl">
        {(segments.length ? segments : [0, 1, 2, 3]).map((_, i) => {
          const wi = weights[i];
          const fill = !live || !wi ? 0 : progress >= wi.end ? 1 : progress <= wi.start ? 0 : (progress - wi.start) / (wi.end - wi.start);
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

      {/* corner window: the anchor stays on screen while guests speak */}
      <div
        className={`absolute right-3 top-24 w-[34%] overflow-hidden rounded-xl border-2 border-primary/70 shadow-glow transition-all duration-500 ${anchorFull ? "pointer-events-none scale-90 opacity-0" : "scale-100 opacity-100"}`}
      >
        <div className="relative aspect-[3/4]">{anchorLayer("object-[50%_18%]")}</div>
        <span className="absolute inset-x-0 bottom-0 bg-ink/80 px-1.5 py-0.5 text-center text-[10px] text-foreground/90">المذيع</span>
      </div>

      {/* idle / preparing */}
      {!coverage && !calling && (
        <div className="absolute inset-x-0 bottom-0 p-6 text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full border border-primary/50 bg-ink/60 backdrop-blur">
            {idleLabel ? <Loader2 className="size-6 animate-spin text-primary" /> : <Play className="size-6 text-primary" />}
          </div>
          <p className="font-display text-lg [text-shadow:0_2px_12px_var(--ink)]">{idleLabel ?? "في انتظار أمرك…"}</p>
          <p className="mt-1 text-xs text-foreground/70">المذيع يتجسد بزي الزمن اللي تكتبه</p>
        </div>
      )}

      {!calling && coverage && holding && (
        <div className="absolute inset-x-4 bottom-6 animate-rise rounded-2xl bg-ink/80 p-4 backdrop-blur">
          <p className="font-display text-base">المذيع يستعد للبث…</p>
          <p className="mt-0.5 text-xs text-sand">يرتدي زي {coverage.era}</p>
          <ul className="mt-3 space-y-1.5 text-xs">
            <PrepItem state="ready" label="السيناريو والتوثيق" />
            <PrepItem state={prep.anchor} label="زي الحقبة وخلفية الاستوديو" fallback="(بالزي الأساسي)" />
            <PrepItem state={prep.voice} label="صوت المذيع" fallback="(بالنص فقط)" />
          </ul>
        </div>
      )}

      {calling && (
        <div className="absolute inset-x-3 bottom-4 animate-rise">
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-[11px] font-bold text-primary-foreground">
            <span className="size-1.5 rounded-full bg-primary-foreground animate-pulse-live" /> على الهواء معك
          </span>
          <p className="min-h-[3rem] rounded-xl bg-ink/75 p-3 text-[15px] font-semibold leading-relaxed backdrop-blur">
            {call?.caption || "المذيع يسمعك… اسأله عن الحدث"}
          </p>
        </div>
      )}

      {!calling && live && current && (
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
              <span className="flex-1 bg-foreground px-3 py-1.5 text-[13px] font-bold leading-snug text-ink">{coverage!.headline}</span>
            </div>
            <div className="flex items-center justify-between bg-primary px-3 py-1 text-[11px] text-primary-foreground">
              <span className="flex items-center gap-1.5 font-semibold">
                {anchorSpeaking && (
                  <span className="flex h-3 items-end gap-[2px]" aria-hidden>
                    {[0, 1, 2].map((b) => (
                      <span key={b} className="w-[3px] rounded-full bg-primary-foreground animate-pulse-live" style={{ height: `${6 + b * 3}px`, animationDelay: `${b * 0.15}s` }} />
                    ))}
                  </span>
                )}
                {current.speaker}
              </span>
              <span>{ROLE_LABEL[current.role]}</span>
            </div>
          </div>

          {/* ticker */}
          <div className="mt-1.5 overflow-hidden rounded-md bg-ink/85 py-1 text-[11px] text-foreground/80">
            <div className="flex w-max gap-8 whitespace-nowrap animate-ticker">
              {[...coverage!.ticker, ...coverage!.ticker].map((t, i) => (
                <span key={i}>◆ {t}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {!calling && ended && (
        <div className="absolute inset-x-6 top-1/3 animate-rise rounded-2xl bg-ink/85 p-4 text-center backdrop-blur">
          <p className="text-sm font-semibold">انتهى البث 🎬</p>
          <p className="mt-1 text-xs text-muted-foreground">{coverage!.hashtags.join(" ")}</p>
        </div>
      )}

      {/* controls */}
      {!calling && live && (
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

function PrepItem({ state, label, fallback }: { state: MediaState; label: string; fallback?: string }) {
  return (
    <li className={`flex items-center gap-2 ${state === "loading" ? "text-foreground" : "text-foreground/80"}`}>
      {state === "loading" ? (
        <Loader2 className="size-3.5 animate-spin text-primary" />
      ) : state === "error" ? (
        <span className="grid size-3.5 place-items-center text-muted-foreground">–</span>
      ) : (
        <Check className="size-3.5 text-primary" />
      )}
      {label}
      {state === "error" && fallback && <span className="text-muted-foreground">{fallback}</span>}
    </li>
  );
}
