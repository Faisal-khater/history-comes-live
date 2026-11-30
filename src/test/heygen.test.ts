import { afterEach, describe, expect, it, vi } from "vitest";
import { startAvatarVideo } from "@/lib/heygen.server";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("HeyGen Avatar 6 requests", () => {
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