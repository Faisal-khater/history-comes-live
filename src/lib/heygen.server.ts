// HeyGen Avatar 6: turns the anchor's portrait + the recorded voice into a real talking video.
const API = "https://api.heygen.com";

type Media = { type: "url"; url: string } | { type: "base64"; media_type: string; data: string };

function key() {
  const k = process.env["HEYGEN_API_KEY"];
  if (!k) throw new Error("HEYGEN_API_KEY missing");
  return k;
}

export async function startAvatarVideo(input: { image: Media; audio: Media }) {
  try {
    const res = await fetch(`${API}/v3/models/avatars`, {
      method: "POST",
      headers: { "x-api-key": key(), "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "heygen-avatar-6",
        reference_images: [input.image],
        audio: input.audio,
        // Avatar 6 accepts 1080p or 2k; 720p rejects both anchor and guest jobs.
        resolution: "1080p",
        motion_prompt:
          "A professional TV news anchor speaking to the camera with a confident, warm expression. Lips move clearly and naturally with every syllable. Uses lively, open-handed explanatory gestures with both hands, nods on emphasis, keeps eye contact.",
      }),
    });
    const body = await res.text();
    if (!res.ok) {
      console.error(`HeyGen start failed [${res.status}]: ${body}`);
      return { error: res.status === 402 || body.includes("credit") ? "رصيد HeyGen غير كافٍ" : "تعذّر بدء فيديو المذيع" };
    }
    const id = (JSON.parse(body) as { data?: { video_id?: string } }).data?.video_id;
    return id ? { videoId: id } : { error: "تعذّر بدء فيديو المذيع" };
  } catch (e) {
    console.error("HeyGen start error", e);
    return { error: "تعذّر بدء فيديو المذيع" };
  }
}

export async function getAvatarVideo(videoId: string) {
  try {
    const res = await fetch(`${API}/v3/models/videos/${encodeURIComponent(videoId)}`, { headers: { "x-api-key": key() } });
    const body = await res.text();
    if (!res.ok) {
      console.error(`HeyGen status failed [${res.status}]: ${body}`);
      return { status: "pending" as const };
    }
    const d = (JSON.parse(body) as { data?: { status?: string; video_url?: string; failure_message?: string } }).data ?? {};
    if (d.status === "completed" && d.video_url) return { status: "completed" as const, url: d.video_url };
    if (d.status === "failed" || d.status === "cancelled") {
      console.error("HeyGen video failed", d.failure_message);
      return { status: "failed" as const };
    }
    return { status: "pending" as const };
  } catch {
    return { status: "pending" as const };
  }
}
