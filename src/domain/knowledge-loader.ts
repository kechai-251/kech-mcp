import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  KnowledgeManifestSchema,
  KnowledgeRecordSchema,
  type KnowledgeManifest,
  type KnowledgeRecord,
} from "../schemas/knowledge.js";

export class KnowledgeLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "KnowledgeLoadError";
  }
}

export type KnowledgeStore = {
  knowledgeVersion: string;
  lastReviewed: string;
  recordsById: ReadonlyMap<string, KnowledgeRecord>;
  contentHash: string;
};

const DEFAULT_KNOWLEDGE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

export function resolveKnowledgeDir(
  overrideDir?: string | undefined,
): string {
  return overrideDir && overrideDir.length > 0
    ? path.resolve(overrideDir)
    : DEFAULT_KNOWLEDGE_DIR;
}

export async function loadKnowledgeStore(
  knowledgeDir?: string | undefined,
): Promise<KnowledgeStore> {
  const dir = resolveKnowledgeDir(knowledgeDir);

  let manifestRaw: string;
  try {
    manifestRaw = await readFile(path.join(dir, "manifest.json"), "utf8");
  } catch (error) {
    throw new KnowledgeLoadError(
      `Failed to read knowledge manifest in ${dir}`,
      { cause: error },
    );
  }

  let manifest: KnowledgeManifest;
  try {
    manifest = KnowledgeManifestSchema.parse(JSON.parse(manifestRaw));
  } catch (error) {
    throw new KnowledgeLoadError("Knowledge manifest failed schema validation", {
      cause: error,
    });
  }

  const entries = await readdir(dir);
  const jsonFiles = new Set(
    entries.filter((name) => name.endsWith(".json") && name !== "manifest.json"),
  );

  for (const recordFile of manifest.records) {
    if (!jsonFiles.has(recordFile)) {
      throw new KnowledgeLoadError(
        `Manifest lists missing knowledge file: ${recordFile}`,
      );
    }
  }

  const recordsById = new Map<string, KnowledgeRecord>();
  const hash = createHash("sha256");
  hash.update(manifestRaw);

  for (const recordFile of [...manifest.records].sort()) {
    const filePath = path.join(dir, recordFile);
    let raw: string;
    try {
      raw = await readFile(filePath, "utf8");
    } catch (error) {
      throw new KnowledgeLoadError(`Failed to read knowledge file ${recordFile}`, {
        cause: error,
      });
    }

    hash.update(recordFile);
    hash.update(raw);

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new KnowledgeLoadError(
        `Knowledge file ${recordFile} is not valid JSON`,
        { cause: error },
      );
    }

    let record: KnowledgeRecord;
    try {
      record = KnowledgeRecordSchema.parse(parsed);
    } catch (error) {
      throw new KnowledgeLoadError(
        `Knowledge file ${recordFile} failed schema validation`,
        { cause: error },
      );
    }

    if (recordsById.has(record.id)) {
      throw new KnowledgeLoadError(
        `Duplicate knowledge record id: ${record.id}`,
      );
    }
    recordsById.set(record.id, record);
  }

  return {
    knowledgeVersion: manifest.knowledgeVersion,
    lastReviewed: manifest.lastReviewed,
    recordsById,
    contentHash: hash.digest("hex"),
  };
}

export function getRecordById(
  store: KnowledgeStore,
  id: string,
): KnowledgeRecord | undefined {
  return store.recordsById.get(id);
}
