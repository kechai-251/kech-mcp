import * as z from "zod/v4";
import { CommonAssessmentOutputSchema } from "./common.js";

export const ControlAnswerSchema = z.enum(["yes", "no", "unknown"]);

export const READINESS_CONTROLS = [
  "inventory",
  "ownership",
  "migrationPlan",
  "vendorDependencies",
  "pilot",
  "rollback",
] as const;

export type ReadinessControl = (typeof READINESS_CONTROLS)[number];

export const PqcReadinessInputSchema = z
  .object({
    inventory: ControlAnswerSchema,
    ownership: ControlAnswerSchema,
    migrationPlan: ControlAnswerSchema,
    vendorDependencies: ControlAnswerSchema,
    pilot: ControlAnswerSchema,
    rollback: ControlAnswerSchema,
  })
  .strict();

export const ControlGapSchema = z
  .object({
    control: z.enum(READINESS_CONTROLS),
    answer: ControlAnswerSchema,
    status: z.enum(["met", "gap", "unknown"]),
  })
  .strict();

export const PqcReadinessOutputSchema = CommonAssessmentOutputSchema.extend({
  yesCount: z.number().int().min(0).max(6),
  noCount: z.number().int().min(0).max(6),
  unknownCount: z.number().int().min(0).max(6),
  /** Checklist proxy only — not a security score or certification. */
  coverage: z.string().regex(/^\d+\/6$/),
  controls: z.array(ControlGapSchema).length(6),
}).strict();

export type ControlAnswer = z.infer<typeof ControlAnswerSchema>;
export type PqcReadinessInput = z.infer<typeof PqcReadinessInputSchema>;
export type PqcReadinessOutput = z.infer<typeof PqcReadinessOutputSchema>;
export type ControlGap = z.infer<typeof ControlGapSchema>;
