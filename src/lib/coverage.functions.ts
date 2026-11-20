import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { coverageInputSchema, anchorLookSchema, guestInputSchema } from "./coverage";
import { answerAnchorQuestion, createAnchorPortrait, createGuestPortrait, createCoverage, createVoice } from "./coverage.server";

export const generateCoverage = createServerFn({ method: "POST" })
  .inputValidator((data) => coverageInputSchema.parse(data))
  .handler(async ({ data }) => createCoverage(data));

export const generateVoice = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ script: z.string().min(1).max(900) }).parse(data))
  .handler(async ({ data }) => createVoice(data.script));

export const generateAnchor = createServerFn({ method: "POST" })
  .inputValidator((data) => anchorLookSchema.extend({ pose: z.enum(["stand", "point"]).default("stand") }).parse(data))
  .handler(async ({ data }) => createAnchorPortrait({ costume: data.costume, backdrop: data.backdrop }, data.pose));

export const generateGuest = createServerFn({ method: "POST" })
  .inputValidator((data) => guestInputSchema.parse(data))
  .handler(async ({ data }) => createGuestPortrait(data));

export const askAnchor = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        question: z.string().trim().min(2).max(500),
        context: z.string().max(3000),
        history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(1200) })).max(10),
      })
      .parse(data),
  )
  .handler(async ({ data }) => answerAnchorQuestion(data));
