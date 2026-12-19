import { afterEach, describe, expect, it, vi } from "vitest";
import { getAvatarVideo, startAvatarVideo } from "@/lib/heygen.server";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("HeyGen Avatar 6 requests", () => {
  it("reports insufficient API balance instead of hiding motion failure", async () => {
    vi.stubEnv("HEYGEN_API_KEY", "test-only-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"message":"insufficient credit"}', { status: 402 })));
    const result = await startAvatarVideo({ image: { type: "url", url: "https://example.com/anchor.jpg" }, audio: { type: "url", url: "https://example.com/speech.wav" } });
    expect(result).toEqual({ error: "رصيد HeyGen غير كافٍ لتوليد الحركة؛ اشحن رصيد API ثم أعد التوليد." });
  });
  it("stops polling when credentials are rejected rather than waiting forever", async () => {
    vi.stubEnv("HEYGEN_API_KEY", "test-only-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{}', { status: 401 })));
    expect(await getAvatarVideo("anchor-video")).toEqual({ status: "failed", error: "مفتاح HeyGen غير صالح أو لا يملك صلاحية توليد الفيديو؛ حدّثه في إعدادات المشروع." });
  });
  it("preserves the credit failure reason for a failed motion job", async () => {
    vi.stubEnv("HEYGEN_API_KEY", "test-only-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: { status: "failed", failure_message: "insufficient balance" } }))));
    expect(await getAvatarVideo("guest-video")).toEqual({ status: "failed", error: "رصيد HeyGen غير كافٍ لتوليد الحركة؛ اشحن رصيد API ثم أعد التوليد." });
  });
  it.each(["anchor", "guest"])("uses a supported resolution for the %s video", async (speaker) => {
    vi.stubEnv("HEYGEN_API_KEY", "test-only-key");
    const fetchMock = vi.fn(async (_url: string, options: RequestInit) => {
      const body = JSON.parse(String(options.body));
      expect(body.model).toBe("heygen-avatar-6");
      expect(body.resolution).toBe("1080p");
      expect(body.reference_images).toEqual([{ type: "url", url: `https://example.com/${speaker}.jpg` }]);
      expect(body.audio).toEqual({ type: "url", url: "https://example.com/speech.wav" });
      return new Response(JSON.stringify({ data: { video_id: `${speaker}-video` } }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await startAvatarVideo({
      image: { type: "url", url: `https://example.com/${speaker}.jpg` },
      audio: { type: "url", url: "https://example.com/speech.wav" },
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(result).toEqual({ videoId: `${speaker}-video` });
  });
});