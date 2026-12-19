import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Check, Copy, Download, Loader2, Mic, Shirt, ShieldCheck, Sparkles, Timer, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/site/Logo";
import { BroadcastPlayer } from "@/components/studio/BroadcastPlayer";
import { AnchorCall, type CallLine } from "@/components/studio/AnchorCall";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { askAnchor, checkTalkingVideo, generateAnchor, generateGuest, generateCoverage, generateVoice, startTalkingVideo } from "@/lib/coverage.functions";
import { ANCHOR_MASTER_URL, ANCHOR_WAIT_SECONDS, segmentWeights, shouldHoldBroadcast, type MediaState } from "@/lib/broadcast";
import { buildVoiceScript, FACT_LABEL, guestSpeakers, lengthForSeconds, splitVoiceChunks, type Coverage, type CoverageLength } from "@/lib/coverage";
import { mergeWav, sliceWav } from "@/lib/wav";
import { exportBroadcastVideo } from "@/lib/export-video";
import { DIALECTS, FORMATS, PRESETS, type CoverageFormat, type Dialect, type SceneId } from "@/lib/scenes";

type Search = { preset?: SceneId };

export const Route = createFileRoute("/studio")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const p = s["preset"];
    return p === "diriyah" || p === "okaz" || p === "caravan" ? { preset: p } : {};
  },
  head: () => ({
    meta: [
      { title: "استوديو عكاظ AI — جرّب التغطية الحية" },
      { name: "description", content: "اكتب حدثاً تاريخياً واحصل على تغطية إخبارية حية بمراسل افتراضي وصوت ولهجة أصيلة وتوثيق تاريخي." },
      { property: "og:title", content: "استوديو عكاظ AI — جرّب التغطية الحية" },
      { property: "og:description", content: "النموذج الأولي لغرفة الأخبار العابرة للزمن: من أمر واحد إلى بث مباشر من الماضي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Studio,
});

const STEPS = ["قراءة الأرشيف واختيار الحدث", "كتابة السيناريو باللهجة", "تدقيق المعلومات التاريخية", "إخراج المشهد الرأسي"];

const FACT_STYLE: Record<Coverage["facts"][number]["status"], string> = {
  verified: "bg-primary/15 text-primary border-primary/30",
  oral: "bg-sand/15 text-sand border-sand/30",
  estimated: "bg-muted text-muted-foreground border-border",
};

/** Most guest answers turned into HeyGen clips per broadcast (each one costs HeyGen credit). */
const MAX_GUEST_CLIPS = 6;
/** A short take is one answer at most, so testing a 15-second clip costs the least of the HeyGen balance. */
const guestClipCap = (seconds: number) => (seconds <= 60 ? 1 : MAX_GUEST_CLIPS);

function toBase64(buf: Uint8Array) {
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function toB64(blob: Blob) {
  return { data: toBase64(new Uint8Array(await blob.arrayBuffer())), type: blob.type };
}

function Studio() {
  const { preset } = Route.useSearch();
  const initial = PRESETS.find((p) => p.id === preset) ?? PRESETS[0]!;
  const [prompt, setPrompt] = useState(initial.prompt);
  const [format, setFormat] = useState<CoverageFormat>(initial.format);
  const [dialect, setDialect] = useState<Dialect>("najdi");
  const [minutes, setMinutes] = useState(0);
  const [secs, setSecs] = useState(15);
  const seconds = Math.min(1200, Math.max(15, minutes * 60 + secs));
  const length: CoverageLength = lengthForSeconds(seconds);
  const [scene, setScene] = useState<SceneId>(initial.id);
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [voiceState, setVoiceState] = useState<MediaState>("idle");
  const [anchorUrl, setAnchorUrl] = useState<string | null>(null);
  const [anchorState, setAnchorState] = useState<MediaState>("idle");
  const [waitedOut, setWaitedOut] = useState(false);
  const genRef = useRef(0); // ignores voice/outfit replies from an older generation
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [vote, setVote] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const autoRan = useRef(false);

  const runCoverage = useServerFn(generateCoverage);
  const runVoice = useServerFn(generateVoice);
  const runAnchor = useServerFn(generateAnchor);
  const runGuest = useServerFn(generateGuest);
  const [guests, setGuests] = useState<Record<string, string>>({});
  const [pointUrl, setPointUrl] = useState<string | null>(null);
  const runAsk = useServerFn(askAnchor);
  const runTalkStart = useServerFn(startTalkingVideo);
  const runTalkCheck = useServerFn(checkTalkingVideo);
  const [talkUrl, setTalkUrl] = useState<string | null>(null);
  const [talkState, setTalkState] = useState<MediaState>("idle");
  const [guestStates, setGuestStates] = useState<Record<number, MediaState>>({});
  const [videoError, setVideoError] = useState<string | null>(null);
  const videoQueue = useRef<Promise<unknown>>(Promise.resolve());
  const [broadcastSeconds, setBroadcastSeconds] = useState(15);
  const [guestVideos, setGuestVideos] = useState<Record<number, string>>({});
  const [exporting, setExporting] = useState<number | null>(null); // 0..1 while recording the one-file video
  const guestJobs = useRef(new Set<string>()); // "gen:segment" already sent to HeyGen

  // Live mic call with the anchor.
  const [callLines, setCallLines] = useState<CallLine[]>([]);
  const [callSpeaking, setCallSpeaking] = useState(false);
  const [callThinking, setCallThinking] = useState(false);
  const voiceCall = useLiveVoice({
    onEvent(e: LiveEvent) {
      if (e.type === "session.input_transcript.delta" || e.type === "session.output_transcript.delta") {
        const role = e.type === "session.input_transcript.delta" ? "user" : "assistant";
        const delta = typeof e["delta"] === "string" ? (e["delta"] as string) : "";
        if (!delta) return;
        setCallLines((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.role === role) return [...prev.slice(0, -1), { role, text: last.text + delta }];
          return [...prev, { role, text: delta.trimStart() }];
        });
        if (role === "user") stopHumain(); // the caller cut in: drop the anchor's queued reply
        if (role === "assistant") {
          queueHumain(delta);
          setCallThinking(false);
        }
      } else if (e.type === "app.delegation.pending") {
        setCallThinking(true);
      } else if (e.type === "app.closed") {
        stopHumain();
        setCallSpeaking(false);
        setCallThinking(false);
      }
    },
  });
  // The call's own voice is muted: each reply sentence is re-spoken with HUMAIN (Gateway TTS fallback inside createVoice).
  const humainAudio = useRef<HTMLAudioElement | null>(null);
  const humainBuf = useRef("");
  const humainTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const humainChain = useRef<Promise<void>>(Promise.resolve());
  const humainGen = useRef(0);
  function stopHumain() {
    humainGen.current++;
    humainBuf.current = "";
    clearTimeout(humainTimer.current);
    humainChain.current = Promise.resolve();
    humainAudio.current?.pause();
  }
  function flushHumain() {
    clearTimeout(humainTimer.current);
    const text = humainBuf.current.trim();
    humainBuf.current = "";
    if (!text) return;
    const g = humainGen.current;
    const voice = runVoice({ data: { script: text.slice(0, 900) } }).catch(() => null);
    humainChain.current = humainChain.current.then(async () => {
      const res = await voice;
      const audio = humainAudio.current;
      if (!res || "error" in res || !audio || g !== humainGen.current) return;
      const bytes = Uint8Array.from(atob(res.audio), (ch) => ch.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: res.mime }));
      await new Promise<void>((done) => {
        audio.src = url;
        audio.onended = audio.onerror = audio.onpause = () => done();
        setCallSpeaking(true);
        audio.play().catch(() => done());
      });
      URL.revokeObjectURL(url);
      if (g === humainGen.current) setCallSpeaking(false);
    });
  }
  function queueHumain(delta: string) {
    humainBuf.current += delta;
    clearTimeout(humainTimer.current);
    if (/[.!؟?،]\s*$/.test(humainBuf.current) && humainBuf.current.length > 40) return flushHumain();
    humainTimer.current = setTimeout(flushHumain, 700);
  }
  useEffect(() => {
    // Silence the live model's own voice; HUMAIN speaks instead.
    const live = voiceCall.audioRef.current;
    if (live) live.volume = 0;
  });

  // Typed questions: the anchor answers on screen with his voice.
  const [asking, setAsking] = useState(false);
  const [answerPlaying, setAnswerPlaying] = useState(false);
  const answerAudio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => answerAudio.current?.pause(), []);

  const calling = voiceCall.status === "connecting" || voiceCall.status === "connected" || answerPlaying;
  const callCaption = [...callLines].reverse().find((l) => l.role === "assistant")?.text.slice(-160) ?? "";

  function callContext() {
    return coverage
      ? [
          `العنوان: ${coverage.headline}`,
          `الزمن والمكان: ${coverage.era} — ${coverage.location}`,
          `زي المذيع: ${coverage.anchor.costume}`,
          "ما قيل في البث:",
          ...coverage.segments.map((x) => `${x.speaker}: ${x.line}`),
          "صمام التوثيق:",
          ...coverage.facts.map((f) => `[${FACT_LABEL[f.status]}] ${f.claim} — ${f.note}`),
        ].join("\n")
      : `المتصل كتب هذا الحدث: ${prompt}`;
  }

  function startCall() {
    answerAudio.current?.pause();
    setAnswerPlaying(false);
    setCallLines([]);
    stopHumain();
    // Created inside the tap so phones allow HUMAIN's replies to play.
    humainAudio.current ??= new Audio();
    void humainAudio.current.play().catch(() => {});
    voiceCall.start(callContext());
  }

  async function ask(question: string) {
    if (asking) return;
    // Created inside the tap so phones allow the answer to play.
    const audio = answerAudio.current ?? new Audio();
    answerAudio.current = audio;
    audio.pause();
    const history = callLines.slice(-8);
    setCallLines((prev) => [...prev, { role: "user", text: question }]);
    setAsking(true);
    try {
      const res = await runAsk({ data: { question, context: callContext().slice(0, 3000), history } });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setCallLines((prev) => [...prev, { role: "assistant", text: res.answer }]);
      if (res.audio) {
        const bytes = Uint8Array.from(atob(res.audio), (ch) => ch.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: res.mime }));
        audio.src = url;
        audio.onended = audio.onerror = () => {
          setAnswerPlaying(false);
          setCallSpeaking(false);
          URL.revokeObjectURL(url);
        };
        setAnswerPlaying(true);
        setCallSpeaking(true);
        await audio.play().catch(() => {
          setAnswerPlaying(false);
          setCallSpeaking(false);
        });
      }
    } catch {
      toast.error("تعذّر وصول سؤالك للمذيع، جرّب مرة ثانية.");
    } finally {
      setAsking(false);
    }
  }
  const requiredGuests = coverage?.segments.flatMap((s, i) => s.role === "reporter" ? [] : [i]).slice(0, guestClipCap(broadcastSeconds)) ?? [];
  const guestState: MediaState = requiredGuests.some((i) => guestStates[i] === "error") ? "error" : requiredGuests.every((i) => guestVideos[i]) ? "ready" : "loading";
  const holding = Boolean(coverage) && shouldHoldBroadcast({ voice: voiceState, anchor: anchorState, talk: talkState, guests: guestState, requireVideo: true, timedOut: waitedOut });

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 2200);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  // Real talking video (HeyGen): once the voice and outfit are settled, animate the anchor's portrait with his voice.
  useEffect(() => {
    if (!audioUrl || voiceState !== "ready" || anchorState !== "ready" || !anchorUrl || talkState !== "idle") return;
    const gen = genRef.current;
    setTalkState("loading");
    void (async () => {
      try {
        const audio = await toB64(await (await fetch(audioUrl)).blob());
        const img = await toB64(await (await fetch(anchorUrl ?? ANCHOR_MASTER_URL)).blob());
        const url = await heygenClip(img, audio.data, gen);
        if (gen !== genRef.current) return;
        if (!url) return setTalkState("error");
        setTalkUrl(url);
        setTalkState("ready");
      } catch (e) {
        if (gen === genRef.current) {
          setVideoError(e instanceof Error ? e.message : "تعذّر تجهيز فيديو المذيع");
          setTalkState("error");
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl, voiceState, anchorState, talkState]);

  // Guests answer on camera: each guest line's slice of the voice track becomes a lip-synced HeyGen clip of that guest.
  useEffect(() => {
    if (!coverage || !audioUrl || voiceState !== "ready" || talkState !== "ready") return; // anchor finishes before optional guest spending
    const gen = genRef.current;
    const weights = segmentWeights(coverage.segments);
    const todo = coverage.segments
      .map((s, i) => ({ s, i }))
      .filter(({ s, i }) => s.role !== "reporter" && guests[s.speaker] && !guestJobs.current.has(`${gen}:${i}`))
      .slice(0, Math.max(0, guestClipCap(broadcastSeconds) - [...guestJobs.current].filter((k) => k.startsWith(`${gen}:`)).length));
    for (const { s, i } of todo) {
      guestJobs.current.add(`${gen}:${i}`);
      setGuestStates((prev) => ({ ...prev, [i]: "loading" }));
      void (async () => {
        try {
          const wav = new Uint8Array(await (await fetch(audioUrl)).arrayBuffer());
          const weight = weights[i];
          const portrait = guests[s.speaker];
          if (!weight || !portrait) return;
          const clip = sliceWav(wav, weight.start, weight.end);
          const img = await toB64(await (await fetch(portrait)).blob());
          const url = await heygenClip(img, toBase64(clip), gen);
          if (gen !== genRef.current) return;
          if (url) setGuestVideos((prev) => ({ ...prev, [i]: url }));
          setGuestStates((prev) => ({ ...prev, [i]: url ? "ready" : "error" }));
        } catch (e) {
          if (gen === genRef.current) {
            setGuestStates((prev) => ({ ...prev, [i]: "error" }));
            setVideoError(e instanceof Error ? e.message : "تعذّر تجهيز فيديو الضيف");
          }
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverage, audioUrl, voiceState, guests, talkState]);

  /** Sends a portrait + speech to HeyGen and waits (up to ~24 min) for the finished clip. */
  async function heygenClip(img: { data: string; type: string }, audioB64: string, gen: number): Promise<string | null> {
    const job = videoQueue.current.catch(() => {}).then(async () => {
    if (gen !== genRef.current) return null;
    const mt = (img.type === "image/jpeg" || img.type === "image/webp" ? img.type : "image/png") as "image/png" | "image/jpeg" | "image/webp";
    const res = await runTalkStart({ data: { image: { type: "base64", media_type: mt, data: img.data }, audio: { type: "base64", media_type: "audio/wav", data: audioB64 } } });
    if ("error" in res) {
      if (gen === genRef.current) setVideoError(res.error);
      return null;
    }
    for (let n = 0; n < 360 && gen === genRef.current; n++) {
      await new Promise((r) => setTimeout(r, 4000));
      const st = await runTalkCheck({ data: { videoId: res.videoId } });
      if (gen !== genRef.current) return null;
      if (st.status === "completed") return st.url;
      if (st.status === "failed") {
        setVideoError(st.error);
        return null;
      }
    }
    if (gen === genRef.current) setVideoError("طال تجهيز الفيديو؛ جرّب لاحقًا.");
    return null;
    });
    videoQueue.current = job;
    return job;
  }

  // Outfit URLs are kept for the session so the player's wardrobe preview can reuse them.

  // Don't keep the audience waiting forever on the outfit: go live in the base look.
  useEffect(() => {
    if (!holding) return;
    const t = setTimeout(() => setWaitedOut(true), ANCHOR_WAIT_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [holding]);

  // Opening the studio from an example card generates it right away (1-click).
  useEffect(() => {
    if (preset && !autoRan.current) {
      autoRan.current = true;
      void generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPreset(id: SceneId) {
    const p = PRESETS.find((x) => x.id === id)!;
    setPrompt(p.prompt);
    setFormat(p.format);
    setScene(p.id);
  }

  async function generate() {
    if (loading) return;
    if (prompt.trim().length < 6) {
      toast.error("اكتب وصفاً أطول للحدث");
      return;
    }
    setLoading(true);
    setCoverage(null);
    setStep(0);
    setVote(null);
    setVoiceState("idle");
    setAudioUrl(null);
    setTalkUrl(null);
    setGuestVideos({});
    setGuestStates({});
    setVideoError(null);
    setBroadcastSeconds(seconds);
    videoQueue.current = Promise.resolve();
    setTalkState("idle");
    setAnchorState("idle");
    setAnchorUrl(null);
    setGuests({});
    setPointUrl(null);
    setWaitedOut(false);
    const gen = ++genRef.current;
    const t0 = performance.now();
    try {
      const res = await runCoverage({ data: { prompt, format, dialect, length, seconds } });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setCoverage(res.coverage);
      setScene(res.coverage.scene);
      setElapsed((performance.now() - t0) / 1000);
      setVoiceState("loading");
      setAnchorState("loading");
      void voice(res.coverage, gen, length);
      void dressAnchor(res.coverage, gen);
      void castGuests(res.coverage, gen);
    } catch {
      toast.error("تعذّر الاتصال، جرّب مرة ثانية.");
    } finally {
      setLoading(false);
    }
  }

  /** Portraits for the people inside the event, plus the anchor pointing to them. Never holds the broadcast. */
  async function castGuests(c: Coverage, gen: number) {
    const toUrl = (b64: string, mime: string) =>
      URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))], { type: mime }));
    const base = { era: c.era.slice(0, 200), location: c.location.slice(0, 200), backdrop: c.anchor.backdrop.slice(0, 400) };
    const look = { costume: c.anchor.costume.slice(0, 400), backdrop: c.anchor.backdrop.slice(0, 400), pose: "point" as const };
    await Promise.all([
      ...guestSpeakers(c).map(async (g) => {
        try {
          const data = { ...base, speaker: g.speaker.slice(0, 120), role: g.role };
          let res = await runGuest({ data });
          if ("error" in res && gen === genRef.current) res = await runGuest({ data });
          if (gen !== genRef.current) return;
          if ("error" in res) throw new Error(res.error);
          setGuests((prev) => ({ ...prev, [g.speaker]: toUrl(res.image, res.mime) }));
        } catch (e) {
          if (gen !== genRef.current) return;
          setGuestStates((prev) => ({ ...prev, ...Object.fromEntries(c.segments.flatMap((s, i) => s.speaker === g.speaker && s.role !== "reporter" ? [[i, "error" as const]] : [])) }));
          setVideoError(e instanceof Error ? e.message : "تعذّر تجهيز صورة الضيف؛ أعد التوليد.");
        }
      }),
      (async () => {
        try {
          const res = await runAnchor({ data: look });
          if (gen === genRef.current && !("error" in res)) setPointUrl(toUrl(res.image, res.mime));
        } catch {}
      })(),
    ]);
  }

  async function dressAnchor(c: Coverage, gen: number) {
    try {
      const look = { costume: c.anchor.costume.slice(0, 400), backdrop: c.anchor.backdrop.slice(0, 400) };
      let res = await runAnchor({ data: look });
      if ("error" in res && gen === genRef.current) res = await runAnchor({ data: look }); // one retry
      if (gen !== genRef.current) return;
      if ("error" in res) {
        setAnchorState("error");
        setVideoError(res.error);
        return;
      }
      const bytes = Uint8Array.from(atob(res.image), (ch) => ch.charCodeAt(0));
      setAnchorUrl(URL.createObjectURL(new Blob([bytes], { type: res.mime })));
      setAnchorState("ready");
    } catch {
      if (gen === genRef.current) {
        setAnchorState("error");
        setVideoError("تعذّر تجهيز زي المذيع؛ أعد التوليد.");
      }
    }
  }

  async function voice(c: Coverage, gen: number, len: CoverageLength) {
    try {
      const toBytes = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
      if (len === "short") {
        const res = await runVoice({ data: { script: buildVoiceScript(c) } });
        if (gen !== genRef.current) return;
        if ("error" in res) {
          setVideoError(res.error);
          return setVoiceState("error");
        }
        setAudioUrl(URL.createObjectURL(new Blob([toBytes(res.audio)], { type: res.mime })));
        return setVoiceState("ready");
      }
      // Full story: record every part (a few at a time), then join them into one track.
      const chunks = splitVoiceChunks(c);
      const clips: (Uint8Array | null)[] = new Array(chunks.length).fill(null);
      let next = 0;
      const worker = async () => {
        while (next < chunks.length && gen === genRef.current) {
          const i = next++;
          let res = await runVoice({ data: { script: chunks[i]! } });
          if ("error" in res) res = await runVoice({ data: { script: chunks[i]! } });
          if ("error" in res) throw new Error(res.error);
          clips[i] = toBytes(res.audio);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, chunks.length) }, worker));
      if (gen !== genRef.current) return;
      setAudioUrl(URL.createObjectURL(mergeWav(clips.filter((x): x is Uint8Array => Boolean(x)))));
      setVoiceState("ready");
    } catch {
      if (gen === genRef.current) {
        setVoiceState("error");
        setVideoError("تعذّر تجهيز الصوت؛ لا يمكن توليد حركة الشفاه دون صوت. أعد التوليد.");
      }
    }
  }

  async function downloadVideo() {
    if (!coverage || !audioUrl || !talkUrl || holding || exporting !== null) return;
    setExporting(0);
    try {
      const { blob, ext } = await exportBroadcastVideo({
        audioUrl,
        anchorVideoUrl: talkUrl,
        segments: coverage.segments,
        guestVideos,
        onProgress: setExporting,
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `okaz-broadcast.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch {
      toast.error("تعذّر تجهيز الفيديو، جرّب مرة ثانية.");
    } finally {
      setExporting(null);
    }
  }

  async function copyScript() {
    if (!coverage) return;
    const text = [coverage.headline, "", ...coverage.segments.map((s) => `${s.speaker}: ${s.line}`), "", coverage.hashtags.join(" ")].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-night">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-3">
            <ArrowRight className="size-4 text-muted-foreground" />
            <Logo />
          </Link>
          <span className="rounded-full border border-border px-3 py-1 font-mono text-[11px] text-primary">MVP · الاستوديو</span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-8 lg:grid-cols-[1fr_400px] lg:py-12">
        {/* control panel */}
        <section className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold md:text-4xl">غرفة الأخبار العابرة للزمن</h1>
            <p className="mt-2 text-muted-foreground">اكتب حدثاً تاريخياً، واختر القالب واللهجة، وعكاظ AI يبثه لك مباشرة.</p>
          </div>

          <div className="panel space-y-5 p-5">
            <div>
              <p className="mb-2 text-sm text-muted-foreground">أمثلة جاهزة</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-sm transition ${prompt === p.prompt ? "border-primary bg-primary/15 text-primary" : "border-border text-foreground/80 hover:border-primary/50"}`}
                  >
                    {p.emoji} {p.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm text-muted-foreground">الأمر</span>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="مثال: غطّ لي دخول الملك عبدالعزيز الرياض كأنه بث مباشر"
                className="resize-none border-border bg-ink/60 text-base leading-relaxed"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <Choice label="القالب" value={format} onChange={setFormat} options={FORMATS} />
              <Choice label="اللهجة" value={dialect} onChange={setDialect} options={DIALECTS} />
            </div>
            <div>
              <span className="mb-2 block text-sm text-muted-foreground">مدة التغطية</span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-sm">
                  <input
                    type="number" min={0} max={20} value={minutes} aria-label="الدقائق"
                    onChange={(e) => setMinutes(Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
                    className="h-10 w-16 rounded-xl border border-border bg-ink/60 px-2 text-center outline-none focus:border-primary"
                  /> دقيقة
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input
                    type="number" min={0} max={59} step={5} value={secs} aria-label="الثواني"
                    onChange={(e) => setSecs(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
                    className="h-10 w-16 rounded-xl border border-border bg-ink/60 px-2 text-center outline-none focus:border-primary"
                  /> ثانية
                </label>
                <div className="flex gap-1">
                  {[[0, 15], [0, 30], [1, 0], [3, 0], [5, 0], [10, 0]].map(([m, sx]) => (
                    <button
                      key={`${m}-${sx}`} type="button"
                      onClick={() => { setMinutes(m!); setSecs(sx!); }}
                      className={`rounded-lg border px-2 py-1 text-xs ${minutes === m && secs === sx ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
                    >
                      {m ? `${m}د` : `${sx}ث`}
                    </button>
                  ))}
                </div>
              </div>
              {minutes * 60 + secs < 15 && <p className="mt-1 text-xs text-sand">أقل مدة 15 ثانية.</p>}
            </div>

            <Button variant="hero" size="xl" className="w-full" onClick={generate} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {loading ? "جارٍ البث من الماضي…" : "ولّد التغطية الحية"}
            </Button>

            {loading && (
              <ol className="space-y-2 text-sm">
                {STEPS.map((s, i) => (
                  <li key={s} className={`flex items-center gap-2 ${i <= step ? "text-foreground" : "text-muted-foreground/50"}`}>
                    {i < step ? <Check className="size-4 text-primary" /> : i === step ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4" />}
                    {s}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {coverage && !loading && (
            <div className="space-y-6 animate-rise">
              <div className="flex flex-wrap gap-2 text-xs">
                {elapsed !== null && (
                  <span className="flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1.5 text-primary">
                    <Timer className="size-3.5" /> السيناريو جاهز في {elapsed.toFixed(1)} ثانية
                  </span>
                )}
                <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-muted-foreground">
                  <Mic className="size-3.5" />
                  {voiceState === "loading" && "جارٍ تسجيل صوت المراسل…"}
                  {voiceState === "ready" && "صوت المراسل جاهز"}
                  {voiceState === "error" && "تعذّر الصوت — البث متوقف"}
                  {voiceState === "idle" && "الصوت"}
                </span>
                <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-muted-foreground">
                  <Shirt className="size-3.5" />
                  {anchorState === "loading" && "المذيع يلبس زي الحقبة…"}
                  {anchorState === "ready" && "المذيع بزي الحقبة"}
                  {anchorState === "error" && "تعذّر الزي — البث متوقف"}
                  {anchorState === "idle" && "زي المذيع"}
                </span>
              </div>

              <div className="panel p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">السيناريو</h2>
                  <Button variant="ghost" size="sm" onClick={copyScript}>
                    {copied ? <Check /> : <Copy />} نسخ
                  </Button>
                </div>
                <p className="mb-4 text-sm text-muted-foreground">
                  {coverage.reporter.name} — {coverage.reporter.title} · {coverage.location}
                </p>
                <div className="mb-5 rounded-xl border border-border bg-ink/40 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1.5 font-semibold text-sand">
                    <Shirt className="size-4" /> تجسيد المذيع
                  </p>
                  <p>
                    <span className="text-muted-foreground">الزي: </span>
                    {coverage.anchor.costume}
                  </p>
                  <p className="mt-0.5">
                    <span className="text-muted-foreground">الخلفية: </span>
                    {coverage.anchor.backdrop}
                  </p>
                </div>
                <ol className="space-y-4">
                  {coverage.segments.map((s, i) => (
                    <li key={i} className="border-r-2 border-primary/40 pr-4">
                      <p className="text-sm font-semibold text-primary">{s.speaker}</p>
                      <p className="mt-1 leading-relaxed">{s.line}</p>
                      <p className="mt-1 text-xs text-sand/80">🔊 {s.sfx}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="panel p-5">
                <h2 className="mb-1 flex items-center gap-2 text-xl font-semibold">
                  <ShieldCheck className="size-5 text-sand" /> صمام التوثيق التاريخي
                </h2>
                <p className="mb-4 text-sm text-muted-foreground">كل معلومة في التغطية مصنّفة حسب درجة ثبوتها.</p>
                <ul className="space-y-3">
                  {coverage.facts.map((f, i) => (
                    <li key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-ink/40 p-3 sm:flex-row sm:items-start">
                      <span className={`w-fit shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${FACT_STYLE[f.status]}`}>{FACT_LABEL[f.status]}</span>
                      <div>
                        <p className="text-sm">{f.claim}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{f.note}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="panel p-5">
                <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold">
                  <Sparkles className="size-5 text-primary" /> تفاعل الجمهور
                </h2>
                <p className="mb-3">{coverage.poll.question}</p>
                <div className="grid gap-2">
                  {coverage.poll.options.map((o, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setVote(i)}
                      className={`rounded-xl border px-4 py-2.5 text-right text-sm transition ${vote === i ? "border-primary bg-primary/15 text-primary" : "border-border hover:border-primary/50"}`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-sm text-primary">{coverage.hashtags.join("  ")}</p>
              </div>
            </div>
          )}
        </section>

        {/* player */}
        <aside className="order-first lg:order-none">
          <div className="lg:sticky lg:top-24">
            <BroadcastPlayer
              coverage={loading ? null : coverage}
              scene={scene}
              audioUrl={audioUrl}
              talkingVideoUrl={talkUrl}
              guestVideos={guestVideos}
              anchorUrl={anchorUrl}
              holding={holding}
              prep={{ voice: voiceState, anchor: anchorState, talk: talkState, guests: guestState }}
              call={{ active: calling, speaking: callSpeaking, caption: callCaption }}
              callAudioRef={humainAudio}
              onInterrupt={startCall}
              guests={guests}
              pointUrl={pointUrl}
              idleLabel={loading ? "جارٍ تجهيز البث…" : undefined}
            />
            <p className="mt-3 text-center text-xs text-muted-foreground">معاينة فيديو رأسي 9:16 — Reels / TikTok</p>
            {coverage && holding && (videoError || waitedOut || guestState === "error") && <p role="alert" className="mt-3 text-center text-sm text-destructive">{videoError ?? "لم تكتمل فيديوهات الحركة؛ البث متوقف بدل عرض صور ثابتة."}</p>}
            {coverage && audioUrl && talkUrl && !holding && (
              <div className="mt-3 text-center">
                <Button variant="outline" size="sm" disabled={exporting !== null} onClick={() => void downloadVideo()}>
                  {exporting !== null ? <Loader2 className="animate-spin" /> : <Download />}
                  {exporting !== null ? `جارٍ تجهيز الفيديو… ${Math.round(exporting * 100)}٪` : "تنزيل البث كفيديو واحد"}
                </Button>
                {exporting !== null && <p className="mt-2 text-xs text-muted-foreground">يتسجّل بنفس مدة البث — خلّ الصفحة مفتوحة.</p>}
              </div>
            )}
            <AnchorCall
              voice={voiceCall}
              lines={callLines}
              thinking={callThinking}
              onStart={startCall}
              onAsk={(q) => void ask(q)}
              asking={asking}
            />
          </div>
        </aside>
      </main>
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">{label}</p>
      <div className="flex rounded-xl border border-border bg-ink/50 p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`flex-1 rounded-lg px-2 py-2 text-xs transition sm:text-sm ${value === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
