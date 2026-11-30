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
  it("requires moving anchor and guest videos before starting, even after timeout", () => {
    const ready = { voice: "ready", anchor: "ready", talk: "ready", guests: "ready", requireVideo: true, timedOut: false } as const;
    expect(shouldHoldBroadcast(ready)).toBe(false);
    expect(shouldHoldBroadcast({ ...ready, guests: "loading" })).toBe(true);
    expect(shouldHoldBroadcast({ ...ready, guests: "error" })).toBe(true);
    expect(shouldHoldBroadcast({ ...ready, talk: "error" })).toBe(true);
    expect(shouldHoldBroadcast({ ...ready, talk: "loading", timedOut: true })).toBe(true);
  });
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
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "ready", talk: "loading", timedOut: false })).toBe(true);
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "ready", talk: "error", timedOut: false })).toBe(false);
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "ready", talk: "loading", timedOut: true })).toBe(false);
  });

  it("goes live in the base look once the wait times out or the outfit fails", () => {
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "loading", timedOut: true })).toBe(false);
    expect(shouldHoldBroadcast({ voice: "ready", anchor: "error", timedOut: false })).toBe(false);
  });
});

import { coverageJsonSchemaFor, splitVoiceChunks } from "@/lib/coverage";
describe("full story length", () => {
  it("asks for at least 18 segments so the story runs 5+ minutes", () => {
    expect(coverageJsonSchemaFor("full").properties.segments.minItems).toBe(18);
    expect(coverageJsonSchemaFor("short").properties.segments.maxItems).toBe(6);
  });
  it("voices every segment of the full story, nothing dropped", () => {
    const segments = Array.from({ length: 20 }, (_, i) => ({ line: `${i}`.padEnd(300, "ب") }));
    const chunks = splitVoiceChunks({ segments } as never);
    expect(chunks.every((c) => c.length <= 850)).toBe(true);
    expect(chunks.join(" ... ").split(" ... ").length).toBe(20);
  });
});

import { lengthForSeconds, segmentsForSeconds } from "@/lib/coverage";
describe("chosen duration", () => {
  it("treats one minute or less as a short clip", () => {
    expect(lengthForSeconds(60)).toBe("short");
    expect(lengthForSeconds(90)).toBe("full");
  });
  it("asks for about 15 segments for five minutes", () => {
    expect(segmentsForSeconds(300)).toEqual({ min: 13, max: 18 });
  });
});
