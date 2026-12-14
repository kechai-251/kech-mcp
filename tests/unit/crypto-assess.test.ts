import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import {
  RULE_AES_NOT_CLASSICAL_PK,
  RULE_CLASSICAL_PK_EXPOSURE,
  RULE_FUNCTION_MISMATCH,
  RULE_PQC_LABEL_NOT_IMPLEMENTATION,
  RULE_UNKNOWN_INVENTORY,
  assessCryptoAssets,
} from "../../src/domain/crypto-assess.js";
import {
  loadKnowledgeStore,
  type KnowledgeStore,
} from "../../src/domain/knowledge-loader.js";
import { CryptoAssessInputSchema } from "../../src/schemas/crypto-assess.js";

const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

describe("CryptoAssessInputSchema", () => {
  it("rejects unknown fields and empty assets", () => {
    expect(() =>
      CryptoAssessInputSchema.parse({
        assets: [
          {
            id: "a1",
            algorithm: "RSA",
            function: "signature",
            criticality: "high",
            extra: true,
          },
        ],
      }),
    ).toThrow();
    expect(() => CryptoAssessInputSchema.parse({ assets: [] })).toThrow();
  });
});

describe("assessCryptoAssets", () => {
  let store: KnowledgeStore;

  beforeAll(async () => {
    store = await loadKnowledgeStore(FIXTURE_DIR);
  });

  it("flags RSA/ECC and does not mislabel AES as classical PK", () => {
    const result = assessCryptoAssets(store, [
      {
        id: "rsa-1",
        algorithm: "RSA",
        function: "signature",
        criticality: "high",
        confidentialityYears: 15,
      },
      {
        id: "ecc-1",
        algorithm: "ECC",
        function: "key_establishment",
        criticality: "medium",
      },
      {
        id: "aes-1",
        algorithm: "AES",
        function: "encryption",
        criticality: "high",
      },
    ]);

    expect(result.classicalPublicKeyExposureCount).toBe(2);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_CLASSICAL_PK_EXPOSURE}:rsa-1`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_CLASSICAL_PK_EXPOSURE}:ecc-1`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) => f.id === RULE_AES_NOT_CLASSICAL_PK),
    ).toBe(true);
    expect(
      result.findings.some(
        (f) =>
          f.id.startsWith(RULE_CLASSICAL_PK_EXPOSURE) &&
          f.id.includes("aes-1"),
      ),
    ).toBe(false);
  });

  it("flags mismatches and unknowns without treating unknown as safe", () => {
    const result = assessCryptoAssets(store, [
      {
        id: "bad-kem",
        algorithm: "ML-KEM",
        function: "signature",
        criticality: "low",
      },
      {
        id: "unk-1",
        algorithm: "unknown",
        function: "unknown",
        criticality: "unknown",
      },
    ]);

    expect(result.mismatchCount).toBe(1);
    expect(result.unknownInventoryCount).toBe(1);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_FUNCTION_MISMATCH}:bad-kem`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_UNKNOWN_INVENTORY}:unk-1`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) => f.id === RULE_PQC_LABEL_NOT_IMPLEMENTATION),
    ).toBe(true);
    expect(result.findings.some((f) => f.severity === "unknown")).toBe(true);
  });
});
