import * as z from "zod/v4";

export const SCHEMA_VERSION = "0.1.0" as const;

export const SeveritySchema = z.enum([
  "info",
  "low",
  "medium",
  "high",
  "unknown",
]);

export const PrioritySchema = z.enum(["P0", "P1", "P2"]);

export const FindingSchema = z
  .object({
    id: z.string().min(1).max(200),
    severity: SeveritySchema,
    title: z.string().min(1).max(500),
    rationale: z.string().min(1).max(2000),
    evidenceIds: z.array(z.string().min(1).max(200)).max(100),
  })
  .strict();

export const RecommendationSchema = z
  .object({
    priority: PrioritySchema,
    action: z.string().min(1).max(1000),
  })
  .strict();

export const SourceSchema = z
  .object({
    id: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    url: z.string().url().max(2000),
    lastReviewed: z.string().min(1).max(32),
  })
  .strict();

export const CommonAssessmentOutputSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    knowledgeVersion: z.string().min(1).max(100),
    findings: z.array(FindingSchema).max(100),
    recommendations: z.array(RecommendationSchema).max(100),
    limitations: z.array(z.string().min(1).max(1000)).max(100),
    sources: z.array(SourceSchema).max(100),
  })
  .strict();

export type Finding = z.infer<typeof FindingSchema>;
export type Recommendation = z.infer<typeof RecommendationSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type CommonAssessmentOutput = z.infer<
  typeof CommonAssessmentOutputSchema
>;
