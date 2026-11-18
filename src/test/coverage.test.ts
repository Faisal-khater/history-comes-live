import { describe, expect, it } from "vitest";
import { buildVoiceScript } from "@/lib/coverage";

describe("buildVoiceScript", () => {
  it("keeps the reporter voice script within 700 characters of spoken lines", () => {
    const segments = Array.from({ length: 6 }, () => ({ line: "أ".repeat(200) }));
    const script = buildVoiceScript({ segments } as never);
    expect(script.replaceAll(" ... ", "").length).toBe(600);
  });
});
