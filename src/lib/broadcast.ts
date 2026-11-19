import anchorMaster from "@/assets/anchor-master.jpg.asset.json";

/** The one fixed anchor in his base look; every era look is edited from this face. */
export const ANCHOR_MASTER_URL = anchorMaster.url;

export type MediaState = "idle" | "loading" | "ready" | "error";

/** Longest the broadcast waits for the era outfit before going live in the base look. */
export const ANCHOR_WAIT_SECONDS = 120;

/**
 * The broadcast stays on the "getting ready" screen while the voice or the era
 * outfit is still being made, so the anchor appears already dressed for the era.
 */
export function shouldHoldBroadcast(s: { voice: MediaState; anchor: MediaState; timedOut: boolean }): boolean {
  if (s.timedOut) return false;
  return s.voice === "loading" || s.anchor === "loading";
}
