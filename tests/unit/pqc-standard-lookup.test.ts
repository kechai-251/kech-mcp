import { mkdtemp, mkdir, writeFile, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  KnowledgeLoadError,
  loadKnowledgeStore,
} from "../../src/domain/knowledge-loader.js";
import {
  lookupPqcStandard,
  STANDARD_PURPOSE,
  STANDARD_TO_RECORD_ID,
} from "../../src/domain/pqc-standard-lookup.js";
import { PqcStandardLookupInputSchema } from "../../src/schemas/pqc-lookup.js";

const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

describe("PqcStandardLookupInputSchema", () => {
  it("accepts known standards and rejects unknown fields", () => {
    expect(PqcStandardLookupInputSchema.parse({ standard: "FIPS203" })).toEqual({
      standard: "FIPS203",
    });
    expect(() =>
      PqcStandardLookupInputSchema.parse({
        standard: "FIPS203",
        extra: true,
      }),
    ).toThrow();
    expect(() =>
      PqcStandardLookupInputSchema.parse({ standard: "FIPS999" }),
    ).toThrow();
  });
});

describe("loadKnowledgeStore", () => {
  it("loads and indexes bundled knowledge", async () => {
    const store = await loadKnowledgeStore(FIXTURE_DIR);
    expect(store.knowledgeVersion).toBe("pqc-snapshot-2026-10-26");
    expect(store.recordsById.size).toBe(5);
    expect(store.recordsById.get("nist-fips-203")?.standardsRef).toBe("FIPS 203");
    expect(store.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("fails closed on corrupted knowledge JSON", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "kech-knowledge-"));
    await cp(FIXTURE_DIR, dir, { recursive: true });
    await writeFile(
      path.join(dir, "fips-203-ml-kem.json"),
      "{ not-valid-json",
      "utf8",
    );

    await expect(loadKnowledgeStore(dir)).rejects.toBeInstanceOf(
      KnowledgeLoadError,
    );
  });

  it("fails closed when a required record file is missing", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "kech-knowledge-"));
    await mkdir(dir, { recursive: true });
    await writeFile(
      path.join(dir, "manifest.json"),
      JSON.stringify({
        knowledgeVersion: "broken",
        schemaVersion: "0.1.0",
        description: "broken fixture",
        lastReviewed: "2026-10-26",
        records: ["missing.json"],
      }),
      "utf8",
    );

    await expect(loadKnowledgeStore(dir)).rejects.toBeInstanceOf(
      KnowledgeLoadError,
    );
  });
});

describe("lookupPqcStandard", () => {
  it("maps FIPS203 to key establishment and preserves dates", async () => {
    const store = await loadKnowledgeStore(FIXTURE_DIR);
    const result = lookupPqcStandard(store, "FIPS203");

    expect(result.purpose).toBe("key_establishment");
    expect(result.recordId).toBe(STANDARD_TO_RECORD_ID.FIPS203);
    expect(result.title).toMatch(/FIPS 203/);
    expect(result.lastReviewed).toBe("2026-10-26");
    expect(result.knowledgeVersion).toBe(store.knowledgeVersion);
    expect(result.sources[0]?.url).toContain("fips/203");
    expect(result.findings[0]?.evidenceIds).toContain("nist-fips-203");
  });

  it("maps FIPS204 and FIPS205 to signatures", async () => {
    const store = await loadKnowledgeStore(FIXTURE_DIR);
    expect(lookupPqcStandard(store, "FIPS204").purpose).toBe("signature");
    expect(lookupPqcStandard(store, "FIPS205").purpose).toBe("signature");
    expect(STANDARD_PURPOSE.FIPS204).toBe("signature");
  });

  it("maps NIST_PQC to the project overview record", async () => {
    const store = await loadKnowledgeStore(FIXTURE_DIR);
    const result = lookupPqcStandard(store, "NIST_PQC");
    expect(result.purpose).toBe("standardization_program");
    expect(result.recordId).toBe("nist-pqc-project");
    expect(result.limitations.some((l) => /dated/i.test(l))).toBe(true);
  });
});
