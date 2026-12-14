import { SCHEMA_VERSION } from "../schemas/common.js";
import type { KnowledgeStore } from "./knowledge-loader.js";
import { getRecordById } from "./knowledge-loader.js";
import type {
  CryptographicPurpose,
  PqcStandard,
  PqcStandardLookupOutput,
} from "../schemas/pqc-lookup.js";
import { PqcStandardLookupOutputSchema } from "../schemas/pqc-lookup.js";

/** Exact lookup map from tool enum to bundled knowledge record IDs. */
export const STANDARD_TO_RECORD_ID: Readonly<Record<PqcStandard, string>> = {
  FIPS203: "nist-fips-203",
  FIPS204: "nist-fips-204",
  FIPS205: "nist-fips-205",
  NIST_PQC: "nist-pqc-project",
};

export const STANDARD_PURPOSE: Readonly<
  Record<PqcStandard, CryptographicPurpose>
> = {
  FIPS203: "key_establishment",
  FIPS204: "signature",
  FIPS205: "signature",
  NIST_PQC: "standardization_program",
};

const PURPOSE_FINDING_ID: Readonly<Record<PqcStandard, string>> = {
  FIPS203: "KECH-PQC-LOOKUP-FIPS203-KEM",
  FIPS204: "KECH-PQC-LOOKUP-FIPS204-SIG",
  FIPS205: "KECH-PQC-LOOKUP-FIPS205-SIG",
  NIST_PQC: "KECH-PQC-LOOKUP-NIST-PROGRAM",
};

export class PqcLookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PqcLookupError";
  }
}

export function lookupPqcStandard(
  store: KnowledgeStore,
  standard: PqcStandard,
): PqcStandardLookupOutput {
  const recordId = STANDARD_TO_RECORD_ID[standard];
  const record = getRecordById(store, recordId);
  if (!record) {
    throw new PqcLookupError(
      `Bundled knowledge missing record ${recordId} for ${standard}`,
    );
  }

  const purpose = STANDARD_PURPOSE[standard];
  const purposeRationale =
    purpose === "key_establishment"
      ? "FIPS 203 (ML-KEM) is a key-encapsulation / key-establishment standard, not a signature standard."
      : purpose === "signature"
        ? `${standard} specifies a digital signature method, not key establishment.`
        : "NIST_PQC refers to the NIST Post-Quantum Cryptography Standardization Project overview, not a single algorithm FIPS.";

  const output: PqcStandardLookupOutput = {
    schemaVersion: SCHEMA_VERSION,
    knowledgeVersion: store.knowledgeVersion,
    standard,
    title: record.title,
    summary: record.summary,
    purpose,
    publicationStatus: record.publicationStatus,
    sourceUrl: record.sourceUrl,
    lastReviewed: record.lastReviewed,
    recordId: record.id,
    findings: [
      {
        id: PURPOSE_FINDING_ID[standard],
        severity: "info",
        title: `Purpose: ${purpose}`,
        rationale: purposeRationale,
        evidenceIds: [record.id],
      },
    ],
    recommendations: [
      {
        priority: "P2",
        action:
          "Treat this result as a dated public snapshot summary; verify against the cited NIST source URL before migration decisions.",
      },
    ],
    limitations: [
      "This is a dated research snapshot, not live NIST status.",
      "Lookup does not certify implementation readiness or compliance.",
      "No live network fetch is performed during tool execution.",
    ],
    sources: [
      {
        id: record.id,
        title: record.title,
        url: record.sourceUrl,
        lastReviewed: record.lastReviewed,
      },
    ],
  };

  return PqcStandardLookupOutputSchema.parse(output);
}
