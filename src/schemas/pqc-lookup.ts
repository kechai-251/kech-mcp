import * as z from "zod/v4";
import { CommonAssessmentOutputSchema } from "./common.js";

export const PqcStandardEnum = z.enum([
  "FIPS203",
  "FIPS204",
  "FIPS205",
  "NIST_PQC",
]);

export const PqcStandardLookupInputSchema = z
  .object({
    standard: PqcStandardEnum,
  })
  .strict();

export const CryptographicPurposeSchema = z.enum([
  "key_establishment",
  "signature",
  "standardization_program",
]);

export const PqcStandardLookupOutputSchema =
  CommonAssessmentOutputSchema.extend({
    standard: PqcStandardEnum,
    title: z.string().min(1).max(500),
    summary: z.string().min(1).max(4000),
    purpose: CryptographicPurposeSchema,
    publicationStatus: z.string().min(1).max(100),
    sourceUrl: z.string().url().max(2000),
    lastReviewed: z.string().min(1).max(32),
    recordId: z.string().min(1).max(200),
  }).strict();

export type PqcStandard = z.infer<typeof PqcStandardEnum>;
export type CryptographicPurpose = z.infer<typeof CryptographicPurposeSchema>;
export type PqcStandardLookupInput = z.infer<
  typeof PqcStandardLookupInputSchema
>;
export type PqcStandardLookupOutput = z.infer<
  typeof PqcStandardLookupOutputSchema
>;
