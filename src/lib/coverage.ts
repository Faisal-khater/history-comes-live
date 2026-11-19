import { z } from "zod";

export const coverageInputSchema = z.object({
  prompt: z.string().trim().min(6, "اكتب وصفاً أطول قليلاً").max(400),
  format: z.enum(["breaking", "debate", "live"]),
  dialect: z.enum(["najdi", "hijazi", "fusha"]),
});
export type CoverageInput = z.infer<typeof coverageInputSchema>;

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
          description: "وصف دقيق بالإنجليزية (12 إلى 25 كلمة) لزي المذيع الكامل في هذا الزمن والمكان: نوع الثوب ولونه، غطاء الرأس المختلف عن الشماغ الأحمر الحديث، الحزام أو السلاح أو الإكسسوار المميز للحقبة",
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
    "Keep the exact same person: identical face, identity, skin tone, beard and camera framing.",
    `Completely replace his entire outfit, including the head covering, with authentic period attire: ${a.costume}.`,
    "Remove every modern item: no red-checkered shemagh unless the period description asks for it, no white modern thobe, no lapel microphone, no modern desk.",
    `Replace the whole background with: ${a.backdrop}.`,
    "The change of clothes and setting must be obvious at first glance. Photorealistic vertical 9:16 portrait. No text, no logos, no watermarks. Do not alter the face.",
  ].join(" ");
}
