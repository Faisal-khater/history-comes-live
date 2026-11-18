import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { coverageInputSchema, anchorLookSchema } from "./coverage";
import { createAnchorPortrait, createCoverage, createVoice } from "./coverage.server";

export const generateCoverage = createServerFn({ method: "POST" })
  .inputValidator((data) => coverageInputSchema.parse(data))
  .handler(async ({ data }) => createCoverage(data));

export const generateVoice = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ script: z.string().min(1).max(900) }).parse(data))
  .handler(async ({ data }) => createVoice(data.script));

export const generateAnchor = createServerFn({ method: "POST" })
  .inputValidator((data) => anchorLookSchema.parse(data))
  .handler(async ({ data }) => createAnchorPortrait(data));
