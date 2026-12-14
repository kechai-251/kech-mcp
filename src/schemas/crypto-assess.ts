import * as z from "zod/v4";
import { CommonAssessmentOutputSchema } from "./common.js";

export const CryptoAlgorithmSchema = z.enum([
  "RSA",
  "ECC",
  "DH",
  "ML-KEM",
  "ML-DSA",
  "SLH-DSA",
  "AES",
  "other",
  "unknown",
]);

export const CryptoFunctionSchema = z.enum([
  "key_establishment",
  "signature",
  "encryption",
  "unknown",
]);

export const CriticalitySchema = z.enum(["low", "medium", "high", "unknown"]);

export const CryptoAssetSchema = z
  .object({
    id: z.string().min(1).max(200),
    algorithm: CryptoAlgorithmSchema,
    function: CryptoFunctionSchema,
    confidentialityYears: z.number().int().min(0).max(100).optional(),
    criticality: CriticalitySchema,
  })
  .strict();

export const CryptoAssessInputSchema = z
  .object({
    assets: z.array(CryptoAssetSchema).min(1).max(100),
  })
  .strict();

export const CryptoAssessOutputSchema = CommonAssessmentOutputSchema.extend({
  assessedAssetCount: z.number().int().min(0).max(100),
  classicalPublicKeyExposureCount: z.number().int().min(0).max(100),
  mismatchCount: z.number().int().min(0).max(100),
  unknownInventoryCount: z.number().int().min(0).max(100),
}).strict();

export type CryptoAlgorithm = z.infer<typeof CryptoAlgorithmSchema>;
export type CryptoFunction = z.infer<typeof CryptoFunctionSchema>;
export type CryptoAsset = z.infer<typeof CryptoAssetSchema>;
export type CryptoAssessInput = z.infer<typeof CryptoAssessInputSchema>;
export type CryptoAssessOutput = z.infer<typeof CryptoAssessOutputSchema>;
