import anchorMaster from "@/assets/anchor-master.jpg.asset.json";

/** The one fixed anchor in his base look; every era look is edited from this face. */
export const ANCHOR_MASTER_URL = anchorMaster.url;

export type MediaState = "idle" | "loading" | "ready" | "error";

/** Longest the broadcast waits for the era outfit before going live in the base look. */
export const ANCHOR_WAIT_SECONDS = 300;

/**
 * The broadcast stays on the "getting ready" screen while the voice or the era
 * outfit is still being made, so the anchor appears already dressed for the era.
 */
export function shouldHoldBroadcast(s: { voice: MediaState; anchor: MediaState; talk?: MediaState; guests?: MediaState; requireVideo?: boolean; timedOut: boolean }): boolean {
  if (s.requireVideo) return s.voice !== "ready" || s.anchor !== "ready" || s.talk !== "ready" || s.guests !== "ready";
  if (s.timedOut) return false;
  if (s.voice === "loading" || s.anchor === "loading") return true;
  // With a voice track, also wait for the real talking video (HeyGen) so he talks and gestures from the first second.
  return s.voice === "ready" && (s.talk === "loading" || s.talk === "idle");
}

/** Share of the broadcast each segment takes (0..1), by line length; the player and guest clips use the same split. */
export function segmentWeights(segments: { line: string }[]) {
  const lens = segments.map((s) => Math.max(20, s.line.length));
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return lens.map((l) => {
    const start = acc / total;
    acc += l;
    return { start, end: acc / total };
  });
}
