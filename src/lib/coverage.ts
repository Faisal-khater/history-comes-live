import { z } from "zod";

export const coverageInputSchema = z.object({
  prompt: z.string().trim().min(6, "اكتب وصفاً أطول قليلاً").max(400),
  format: z.enum(["breaking", "debate", "live"]),
  dialect: z.enum(["najdi", "hijazi", "fusha"]),
  length: z.enum(["short", "full"]).default("short"),
  /** Exact broadcast length the user picked (15 s .. 20 min). */
  seconds: z.number().int().min(15).max(1200).optional(),
});
export type CoverageInput = z.infer<typeof coverageInputSchema>;
export type CoverageLength = CoverageInput["length"];

export const coverageSchema = z.object({
  headline: z.string(),
  era: z.string(),
  location: z.string(),
  scene: z.enum(["diriyah", "okaz", "caravan"]),
  reporter: z.object({ name: z.string(), title: z.string() }),
  anchor: z.object({
    costume: z.string(),
    backdrop: z.string(),
  }),
  segments: z
    .array(
      z.object({
        speaker: z.string(),
        role: z.enum(["reporter", "witness", "figure"]),
        line: z.string(),
        sfx: z.string(),
      }),
    )
    .min(1),
  ticker: z.array(z.string()),
  hashtags: z.array(z.string()),
  facts: z.array(
    z.object({
      claim: z.string(),
      status: z.enum(["verified", "oral", "estimated"]),
      note: z.string(),
    }),
  ),
  poll: z.object({ question: z.string(), options: z.array(z.string()) }),
});
export type Coverage = z.infer<typeof coverageSchema>;

/** Strict JSON schema mirror of coverageSchema for the model's structured output. */
export const coverageJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "era", "location", "scene", "reporter", "anchor", "segments", "ticker", "hashtags", "facts", "poll"],
  properties: {
    headline: { type: "string", description: "عنوان عاجل قصير لا يتجاوز 9 كلمات" },
    era: { type: "string", description: "الزمن مثل: الدرعية — 1727م" },
    location: { type: "string" },
    scene: { type: "string", enum: ["diriyah", "okaz", "caravan"], description: "أقرب خلفية بصرية للحدث" },
    reporter: {
      type: "object",
      additionalProperties: false,
      required: ["name", "title"],
      properties: { name: { type: "string" }, title: { type: "string" } },
    },
    anchor: {
      type: "object",
      additionalProperties: false,
      required: ["costume", "backdrop"],
      properties: {
        costume: {
          type: "string",
          description: "وصف بالإنجليزية (18 إلى 35 كلمة) لزي المذيع يطابق الطلب حرفياً: إذا ذكر الطلب دوراً أو مهنة أو زياً (رائد فضاء، طيار، غواص، جندي، طبيب…) فالبس المذيع ذلك الزي بالكامل بخوذته وأدواته ولو كان حديثاً أو مستقبلياً؛ وإلا فزي الحقبة والمكان: لباس خارجي مميز بغير الثوب الأبيض والشماغ الأحمر، غطاء رأس الحقبة، وقطعتان على الأقل من إكسسواراتها",
        },
        backdrop: {
          type: "string",
          description: "وصف بالإنجليزية (8 إلى 18 كلمة) لمشهد حقيقي من المكان والزمن خلف المذيع، بلا عناصر حديثة",
        },
      },
    },
    segments: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["speaker", "role", "line", "sfx"],
        properties: {
          speaker: { type: "string" },
          role: { type: "string", enum: ["reporter", "witness", "figure"] },
          line: { type: "string", description: "جملة أو جملتان قصيرتان تقال على الهواء" },
          sfx: { type: "string", description: "مؤثر صوتي قصير في الخلفية" },
        },
      },
    },
    ticker: { type: "array", minItems: 3, maxItems: 5, items: { type: "string" } },
    hashtags: { type: "array", minItems: 3, maxItems: 4, items: { type: "string" } },
    facts: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["claim", "status", "note"],
        properties: {
          claim: { type: "string" },
          status: { type: "string", enum: ["verified", "oral", "estimated"] },
          note: { type: "string", description: "مصدر أو ملاحظة توثيق مختصرة" },
        },
      },
    },
    poll: {
      type: "object",
      additionalProperties: false,
      required: ["question", "options"],
      properties: {
        question: { type: "string" },
        options: { type: "array", minItems: 2, maxItems: 3, items: { type: "string" } },
      },
    },
  },
} as const;

/** Full story mode: enough segments for a broadcast of at least five minutes. */
export const FULL_SEGMENTS = { min: 18, max: 30 } as const;
/** Spoken characters needed for ~5 minutes of Arabic narration (~14 chars/second). */
export const FULL_MIN_CHARS = 4200;

/** Short clips are one minute or less; anything longer tells the whole story. */
export function lengthForSeconds(seconds: number): CoverageLength {
  return seconds <= 60 ? "short" : "full";
}

/** Segment count range that fits a chosen duration (~20 s of narration per full segment). */
export function segmentsForSeconds(seconds: number): { min: number; max: number } {
  const n = Math.round(seconds / 20);
  const min = Math.max(4, Math.min(50, n - 2));
  return { min, max: Math.min(60, Math.max(min + 2, n + 3)) };
}

export function coverageJsonSchemaFor(length: CoverageLength, seconds?: number) {
  if (length === "short") return coverageJsonSchema;
  const range = seconds ? segmentsForSeconds(seconds) : FULL_SEGMENTS;
  const props = coverageJsonSchema.properties;
  return {
    ...coverageJsonSchema,
    properties: {
      ...props,
      segments: {
        ...props.segments,
        minItems: range.min,
        maxItems: range.max,
        items: {
          ...props.segments.items,
          properties: {
            ...props.segments.items.properties,
            line: { type: "string", description: "فقرة كاملة على الهواء من 3 إلى 5 جمل (40 إلى 70 كلمة) تروي جزءاً من القصة" },
          },
        },
      },
    },
  };
}

/** Splits the whole spoken story into voice-engine-sized pieces, keeping segments whole. */
export function splitVoiceChunks(c: Pick<Coverage, "segments">, maxChars = 850): string[] {
  const out: string[] = [];
  let cur = "";
  for (const s of c.segments) {
    const piece = s.line.trim().slice(0, maxChars);
    if (!piece) continue;
    if (cur && cur.length + piece.length + 5 > maxChars) {
      out.push(cur);
      cur = "";
    }
    cur = cur ? `${cur} ... ${piece}` : piece;
  }
  if (cur) out.push(cur);
  return out;
}

/** The spoken script sent to the voice engine, capped so audio stays short. */
export function buildVoiceScript(c: Pick<Coverage, "segments">, maxChars = 700): string {
  const out: string[] = [];
  let total = 0;
  for (const s of c.segments) {
    const piece = s.line.trim();
    if (total + piece.length > maxChars) break;
    out.push(piece);
    total += piece.length;
  }
  return out.join(" ... ");
}

export const FACT_LABEL: Record<Coverage["facts"][number]["status"], string> = {
  verified: "موثّق",
  oral: "رواية شفهية",
  estimated: "تقديري",
};

/** The era look the anchor is re-dressed in for each broadcast. */
export const anchorLookSchema = z.object({
  costume: z.string().trim().min(3).max(400),
  backdrop: z.string().trim().min(3).max(400),
});
export type AnchorLook = z.infer<typeof anchorLookSchema>;

/**
 * Prompt for the image edit that re-dresses the anchor. The face reference is
 * always the same master portrait, so the person stays identical across events.
 */
export function buildAnchorPrompt(a: AnchorLook): string {
  return [
    "Keep the exact same person: identical face, identity, skin tone and beard. Do not alter the face.",
    "Keep the exact same camera framing, head size and head position as the reference image (face centered, mouth at the same spot), with the mouth closed and lips relaxed.",
    "Transform him into the character of this event, like a film still.",
    `Dress him exactly in this outfit, replacing his clothes and head covering entirely (if it is a spacesuit, uniform or modern gear, show it fully, never a thobe): ${a.costume}.`,
    "He must NOT wear a plain white thobe and must NOT wear a red-and-white checkered shemagh unless the outfit says so; no lapel microphone, desk or studio.",
    "Show him from the waist up so the whole outfit and the period props are clearly visible.",
    `Replace the whole background with an on-location scene: ${a.backdrop}.`,
    "Cinematic light, rich colours. The transformation must be dramatic and obvious at first glance. Photorealistic vertical 9:16 portrait. No text, no logos, no watermarks.",
  ].join(" ");
}

export const guestInputSchema = z.object({
  speaker: z.string().trim().min(1).max(120),
  role: z.enum(["witness", "figure"]),
  era: z.string().max(200),
  location: z.string().max(200),
  backdrop: z.string().max(400),
});
export type GuestInput = z.infer<typeof guestInputSchema>;

/** Portrait of a person living inside the event, so guests appear on screen when they answer. */
export function buildGuestPrompt(g: GuestInput): string {
  return [
    `Photorealistic vertical 9:16 portrait of ${g.speaker}, a ${g.role === "figure" ? "historical figure" : "local eyewitness"} living in ${g.era} at ${g.location}, with the ethnicity, clothing and setting true to that place and era.`,
    "Period-accurate clothing, head covering and props; weathered realistic skin; looking slightly toward the camera as if answering a reporter's question, mouth closed.",
    `Shown from the chest up, standing on location: ${g.backdrop}.`,
    "Cinematic natural light, costume drama still. No modern items, no text, no logos, no watermarks.",
  ].join(" ");
}

/** Same anchor, same outfit, turning and pointing to the guest standing behind him. */
export function buildPointingPrompt(a: AnchorLook): string {
  return `${buildAnchorPrompt(a)} Pose: he turns his body slightly and points with his open right hand toward a person standing behind him off to the side, as a reporter introducing a guest. Keep the face identical.`;
}

/** Distinct guest speakers in order of first appearance (the reporter excluded). */
export function guestSpeakers(c: Pick<Coverage, "segments">, max = 4): { speaker: string; role: "witness" | "figure" }[] {
  const out: { speaker: string; role: "witness" | "figure" }[] = [];
  for (const s of c.segments) {
    if (s.role === "reporter" || out.some((g) => g.speaker === s.speaker)) continue;
    out.push({ speaker: s.speaker, role: s.role });
    if (out.length >= max) break;
  }
  return out;
}
