import { useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff, Send, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useLiveVoice } from "@/hooks/use-live-voice";

export type CallLine = { role: "user" | "assistant"; text: string };

const STATUS: Record<string, string> = {
  idle: "جاهز",
  connecting: "يتصل بالمذيع…",
  connected: "على الهواء",
  stopping: "ينهي المكالمة…",
  closed: "انتهت المكالمة",
};

type Props = {
  voice: ReturnType<typeof useLiveVoice>;
  lines: CallLine[];
  thinking: boolean;
  onStart: () => void;
  onAsk: (question: string) => void;
  asking: boolean;
};

function friendlyCallError(e: string) {
  if (e === "unsupported_browser") return "المتصفح اللي فاتح منه ما يدعم المكالمات الصوتية. افتح الموقع في سفاري أو كروم مباشرة، أو اكتب سؤالك تحت.";
  if (/permission|notallowed|denied|microphone/i.test(e)) return "المتصفح ما سمح باستخدام المايك. اسمح للموقع بالمايك من إعدادات المتصفح ثم جرّب.";
  if (/network|media|ice|connect/i.test(e)) return "ما قدرنا نوصل صوتك للمذيع من هالشبكة. جرّب مرة ثانية أو بدّل الشبكة.";
  return "تعذّر الاتصال بالمذيع. جرّب مرة ثانية، أو اكتب سؤالك تحت ويرد عليك بصوته.";
}

export function AnchorCall({ voice, lines, thinking, onStart, onAsk, asking }: Props) {
  const canStart = voice.status === "idle" || voice.status === "closed";
  const [question, setQuestion] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 2 || asking) return;
    onAsk(q);
    setQuestion("");
  }
  return (
    <div className="panel mt-4 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Mic className="size-4 text-primary" /> كلّم المذيع
        </h2>
        <span role="status" className="text-xs text-muted-foreground">
          {STATUS[voice.status]}
        </span>
      </div>
      {/* the call's audio element stays mounted for the whole call */}
      <audio ref={voice.audioRef} className="hidden" autoPlay playsInline />

      {canStart ? (
        <Button variant="hero" className="w-full" onClick={onStart}>
          <Mic /> افتح المايك واسأل المذيع
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            disabled={voice.status !== "connected"}
            onClick={() => voice.setMuted(!voice.muted)}
          >
            {voice.muted ? <MicOff /> : <Mic />} {voice.muted ? "المايك مقفل" : "المايك مفتوح"}
          </Button>
          <Button variant="destructive" className="flex-1" disabled={voice.status === "stopping"} onClick={voice.stop}>
            <PhoneOff /> إنهاء
          </Button>
        </div>
      )}
      {voice.playbackBlocked && (
        <Button variant="secondary" className="mt-2 w-full" onClick={voice.resumePlayback}>
          <Volume2 /> شغّل صوت المذيع
        </Button>
      )}
      {voice.error && (
        <p role="alert" data-detail={voice.error} className="mt-2 text-xs text-live">
          {friendlyCallError(voice.error)}
          <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground" dir="ltr">
            {voice.error}
          </span>
        </p>
      )}

      {lines.length > 0 && (
        <ol className="mt-4 max-h-64 space-y-2 overflow-y-auto text-sm">
          {lines.map((l, i) => (
            <li
              key={i}
              className={`rounded-xl px-3 py-2 ${l.role === "user" ? "mr-8 bg-ink/60 text-foreground/90" : "ml-8 bg-primary/15 text-foreground"}`}
            >
              <span className="mb-0.5 block text-[11px] text-muted-foreground">{l.role === "user" ? "أنت" : "المذيع"}</span>
              {l.text}
            </li>
          ))}
        </ol>
      )}
      {(thinking || asking) && <p className="mt-2 text-xs text-sand">المذيع يتأكد من الأرشيف…</p>}

      {canStart && (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder="أو اكتب سؤالك للمذيع…"
            aria-label="سؤالك للمذيع"
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-ink/60 px-3 text-sm outline-none focus:border-primary"
          />
          <Button type="submit" size="icon" variant="secondary" disabled={asking || question.trim().length < 2} aria-label="أرسل السؤال">
            {asking ? <Loader2 className="animate-spin" /> : <Send className="rtl:-scale-x-100" />}
          </Button>
        </form>
      )}
      {canStart && lines.length === 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          المذيع يعرف التغطية اللي قدامك، ويرد عليك بلهجة سعودية بيضاء. تقدر تقاطعه في أي وقت.
        </p>
      )}
    </div>
  );
}
