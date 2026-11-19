import { describe, expect, it } from "vitest";
import { buildAnchorPrompt, buildVoiceScript } from "@/lib/coverage";
import { shouldHoldBroadcast } from "@/lib/broadcast";

describe("buildVoiceScript", () => {
  it("keeps the reporter voice script within 700 characters of spoken lines", () => {
    const segments = Array.from({ length: 6 }, () => ({ line: "أ".repeat(200) }));
    const script = buildVoiceScript({ segments } as never);
    expect(script.replaceAll(" ... ", "").length).toBe(600);
  });
});

describe("era anchor", () => {
  it("asks for the era costume and backdrop while locking the same face", () => {
    const prompt = buildAnchorPrompt({ costume: "Najdi wool thobe and white turban", backdrop: "mud walls of Turaif" });
    expect(prompt).toContain("Najdi wool thobe and white turban");
    expect(prompt).toContain("mud walls of Turaif");
    expect(prompt).toContain("identical face");
    expect(prompt).toContain("head covering entirely");
  });

  it("never lets the era look fall back to a white thobe and red shemagh", () => {
    const prompt = buildAnchorPrompt({ costume: "brown bisht", backdrop: "Diriyah" });
    expect(prompt).toContain("must NOT wear a plain white thobe");
    expect(prompt).toContain("must NOT wear a red-and-white checkered shemagh");
  });

  it("holds the broadcast until the outfit is ready", () => {
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "loading", timedOut: false })).toBe(true);
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "ready", timedOut: false })).toBe(false);
  });

  it("goes live in the base look once the wait times out or the outfit fails", () => {
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "loading", timedOut: true })).toBe(false);
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "error", timedOut: false })).toBe(false);
  });
});
