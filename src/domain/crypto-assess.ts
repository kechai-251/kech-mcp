import { SCHEMA_VERSION, type Finding, type Recommendation, type Source } from "../schemas/common.js";
import type {
  CryptoAssessOutput,
  CryptoAsset,
  CryptoFunction,
} from "../schemas/crypto-assess.js";
import { CryptoAssessOutputSchema } from "../schemas/crypto-assess.js";
import type { KnowledgeStore } from "./knowledge-loader.js";
import { getRecordById } from "./knowledge-loader.js";

/** Named rule: classical public-key algorithms face cryptanalytically relevant quantum exposure. */
export const RULE_CLASSICAL_PK_EXPOSURE = "KECH-CRYPTO-CLASSICAL-PK-EXPOSURE";
/** Named rule: AES is symmetric and must not be labeled classical public-key exposure. */
export const RULE_AES_NOT_CLASSICAL_PK = "KECH-CRYPTO-AES-NOT-CLASSICAL-PK";
/** Named rule: long-lived confidentiality elevates classical PK migration priority. */
export const RULE_LONG_LIVED_CONFIDENTIALITY =
  "KECH-CRYPTO-LONG-LIVED-CONFIDENTIALITY";
/** Named rule: high criticality elevates classical PK migration priority. */
export const RULE_HIGH_CRITICALITY = "KECH-CRYPTO-HIGH-CRITICALITY";
/** Named rule: algorithm/function pairing is inconsistent. */
export const RULE_FUNCTION_MISMATCH = "KECH-CRYPTO-FUNCTION-MISMATCH";
/** Named rule: unknown algorithm/function requires inventory before assurance. */
export const RULE_UNKNOWN_INVENTORY = "KECH-CRYPTO-UNKNOWN-INVENTORY";
/** Named rule: PQC algorithm labels alone do not prove secure implementation. */
export const RULE_PQC_LABEL_NOT_IMPLEMENTATION =
  "KECH-CRYPTO-PQC-LABEL-NOT-IMPLEMENTATION";

const CLASSICAL_PUBLIC_KEY = new Set(["RSA", "ECC", "DH"]);
const PQC_ALGORITHMS = new Set(["ML-KEM", "ML-DSA", "SLH-DSA"]);

const EXPECTED_FUNCTIONS: Partial<
  Record<CryptoAsset["algorithm"], ReadonlySet<CryptoFunction>>
> = {
  "ML-KEM": new Set(["key_establishment"]),
  "ML-DSA": new Set(["signature"]),
  "SLH-DSA": new Set(["signature"]),
  AES: new Set(["encryption"]),
  DH: new Set(["key_establishment"]),
  // RSA/ECC commonly support multiple functions; mismatch only when function is unknown is handled elsewhere.
};

function isFunctionMismatch(asset: CryptoAsset): boolean {
  if (asset.function === "unknown" || asset.algorithm === "unknown") {
    return false;
  }
  const expected = EXPECTED_FUNCTIONS[asset.algorithm];
  if (!expected) {
    return false;
  }
  return !expected.has(asset.function);
}

function severityForClassical(asset: CryptoAsset): Finding["severity"] {
  const longLived =
    asset.confidentialityYears !== undefined &&
    asset.confidentialityYears >= 10;
  if (asset.criticality === "high" || longLived) {
    return "high";
  }
  if (asset.criticality === "medium") {
    return "medium";
  }
  return "medium";
}

function collectSources(store: KnowledgeStore): Source[] {
  const ids = [
    "nist-pqc-project",
    "nist-fips-203",
    "nist-fips-204",
    "nist-fips-205",
  ];
  const sources: Source[] = [];
  for (const id of ids) {
    const record = getRecordById(store, id);
    if (!record) continue;
    sources.push({
      id: record.id,
      title: record.title,
      url: record.sourceUrl,
      lastReviewed: record.lastReviewed,
    });
  }
  return sources;
}

export function assessCryptoAssets(
  store: KnowledgeStore,
  assets: readonly CryptoAsset[],
): CryptoAssessOutput {
  const findings: Finding[] = [];
  const recommendations: Recommendation[] = [];
  let classicalPublicKeyExposureCount = 0;
  let mismatchCount = 0;
  let unknownInventoryCount = 0;
  let sawAes = false;
  let sawPqc = false;

  for (const asset of assets) {
    if (asset.algorithm === "AES") {
      sawAes = true;
    }

    if (
      asset.algorithm === "unknown" ||
      asset.function === "unknown" ||
      asset.criticality === "unknown"
    ) {
      unknownInventoryCount += 1;
      findings.push({
        id: `${RULE_UNKNOWN_INVENTORY}:${asset.id}`,
        severity: "unknown",
        title: `Inventory incomplete for asset ${asset.id}`,
        rationale:
          "Unknown algorithm, function, or criticality cannot be treated as safe. Complete inventory before migration assurance. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    }

    if (CLASSICAL_PUBLIC_KEY.has(asset.algorithm)) {
      classicalPublicKeyExposureCount += 1;
      const severity = severityForClassical(asset);
      findings.push({
        id: `${RULE_CLASSICAL_PK_EXPOSURE}:${asset.id}`,
        severity,
        title: `Classical public-key exposure: ${asset.algorithm} (${asset.id})`,
        rationale: `${asset.algorithm} is classical public-key cryptography and is exposed to cryptanalytically relevant quantum computers for ${asset.function}. This is not a Q-day prediction.`,
        evidenceIds: ["nist-pqc-project"],
      });

      if (
        asset.confidentialityYears !== undefined &&
        asset.confidentialityYears >= 10
      ) {
        findings.push({
          id: `${RULE_LONG_LIVED_CONFIDENTIALITY}:${asset.id}`,
          severity: "high",
          title: `Long-lived confidentiality on classical PK (${asset.id})`,
          rationale: `confidentialityYears=${asset.confidentialityYears} elevates migration priority for classical public-key material. (KECH proposed heuristic)`,
          evidenceIds: ["nist-pqc-project"],
        });
      }

      if (asset.criticality === "high") {
        findings.push({
          id: `${RULE_HIGH_CRITICALITY}:${asset.id}`,
          severity: "high",
          title: `High-criticality classical PK dependency (${asset.id})`,
          rationale:
            "High criticality classical public-key assets should be prioritized in PQC migration planning. (KECH proposed heuristic)",
          evidenceIds: ["nist-pqc-project"],
        });
      }
    }

    if (isFunctionMismatch(asset)) {
      mismatchCount += 1;
      findings.push({
        id: `${RULE_FUNCTION_MISMATCH}:${asset.id}`,
        severity: "medium",
        title: `Algorithm/function mismatch (${asset.id})`,
        rationale: `${asset.algorithm} paired with function=${asset.function} is inconsistent with the algorithm's typical cryptographic role. (KECH proposed heuristic)`,
        evidenceIds: [],
      });
    }

    if (PQC_ALGORITHMS.has(asset.algorithm)) {
      sawPqc = true;
    }
  }

  if (sawAes) {
    findings.push({
      id: RULE_AES_NOT_CLASSICAL_PK,
      severity: "info",
      title: "AES is not classical public-key exposure",
      rationale:
        "AES is symmetric encryption and is not classified as classical public-key quantum exposure under this assessment. (KECH proposed heuristic)",
      evidenceIds: [],
    });
  }

  if (sawPqc) {
    findings.push({
      id: RULE_PQC_LABEL_NOT_IMPLEMENTATION,
      severity: "info",
      title: "PQC algorithm label is not implementation assurance",
      rationale:
        "ML-KEM, ML-DSA, or SLH-DSA labels alone do not establish a secure, correctly integrated implementation. (KECH proposed heuristic)",
      evidenceIds: ["nist-fips-203", "nist-fips-204", "nist-fips-205"],
    });
  }

  if (classicalPublicKeyExposureCount > 0) {
    recommendations.push({
      priority: "P0",
      action:
        "Inventory and prioritize migration of classical public-key assets (RSA/ECC/DH), especially high-criticality and long-lived confidentiality uses.",
    });
  }
  if (unknownInventoryCount > 0) {
    recommendations.push({
      priority: "P0",
      action:
        "Replace unknown algorithm/function/criticality values with verified inventory data before treating systems as PQC-ready.",
    });
  }
  if (mismatchCount > 0) {
    recommendations.push({
      priority: "P1",
      action:
        "Resolve algorithm/function mismatches in the inventory (for example ML-KEM used as signature, or AES used for key establishment).",
    });
  }
  if (sawPqc) {
    recommendations.push({
      priority: "P2",
      action:
        "Validate PQC implementations against FIPS 203/204/205 and integration controls; do not treat labels as certification.",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      priority: "P2",
      action:
        "Maintain inventory currency and reassess when algorithms, functions, or criticality change.",
    });
  }

  const output: CryptoAssessOutput = {
    schemaVersion: SCHEMA_VERSION,
    knowledgeVersion: store.knowledgeVersion,
    assessedAssetCount: assets.length,
    classicalPublicKeyExposureCount,
    mismatchCount,
    unknownInventoryCount,
    findings,
    recommendations,
    limitations: [
      "Assessment is heuristic over supplied metadata only; no runtime observation.",
      "No Q-day prediction or exploitation claim is made.",
      "PQC labels do not certify secure implementation.",
      "AES is excluded from classical public-key exposure classification.",
    ],
    sources: collectSources(store),
  };

  return CryptoAssessOutputSchema.parse(output);
}
