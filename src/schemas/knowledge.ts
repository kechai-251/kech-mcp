import * as z from "zod/v4";

export const KnowledgeRecordSchema = z
  .object({
    id: z.string().min(1).max(200),
    slug: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    summary: z.string().min(1).max(4000),
    abstract: z.string().min(1).max(8000),
    authors: z.array(z.string().min(1).max(200)).min(1).max(50),
    publicationDate: z.string().min(1).max(32),
    updatedAt: z.string().min(1).max(32),
    lastReviewed: z.string().min(1).max(32),
    researchArea: z.string().min(1).max(100),
    researchType: z.string().min(1).max(100),
    publicationStatus: z.string().min(1).max(100),
    originalResearch: z.boolean(),
    sourceUrl: z.string().url().max(2000),
    standardsRef: z.string().min(1).max(100).optional(),
    tags: z.array(z.string().min(1).max(100)).max(100),
    relatedResearch: z.array(z.string().min(1).max(200)).max(100),
    featured: z.boolean(),
    lab: z.string().min(1).max(100),
  })
  .strict();

export const KnowledgeManifestSchema = z
  .object({
    knowledgeVersion: z.string().min(1).max(100),
    schemaVersion: z.string().min(1).max(32),
    description: z.string().min(1).max(1000),
    lastReviewed: z.string().min(1).max(32),
    records: z.array(z.string().min(1).max(200)).min(1).max(100),
  })
  .strict();

export type KnowledgeRecord = z.infer<typeof KnowledgeRecordSchema>;
export type KnowledgeManifest = z.infer<typeof KnowledgeManifestSchema>;
