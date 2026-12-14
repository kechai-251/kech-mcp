import {
  SCHEMA_VERSION,
  type Finding,
  type Recommendation,
  type Source,
} from "../schemas/common.js";
import {
  READINESS_CONTROLS,
  type ControlAnswer,
  type ControlGap,
  type PqcReadinessInput,
  type PqcReadinessOutput,
  type ReadinessControl,
} from "../schemas/pqc-readiness.js";
import { PqcReadinessOutputSchema } from "../schemas/pqc-readiness.js";
import type { KnowledgeStore } from "./knowledge-loader.js";
import { getRecordById } from "./knowledge-loader.js";

/** Named rule: unknown answers never count toward yes coverage. */
export const RULE_UNKNOWN_NOT_YES = "KECH-READY-UNKNOWN-NOT-YES";
/** Named rule: missing/no controls are readiness gaps. */
export const RULE_CONTROL_GAP = "KECH-READY-CONTROL-GAP";
/** Named rule: coverage is a checklist proxy, never certification. */
export const RULE_NOT_CERTIFICATION = "KECH-READY-NOT-CERTIFICATION";

const CONTROL_ORDER: readonly ReadinessControl[] = READINESS_CONTROLS;

/** Recommended remediation order per foundation spec. */
export const REMEDIATION_ORDER: readonly ReadinessControl[] = [
  "inventory",
  "ownership",
  "vendorDependencies",
  "pilot",
  "rollback",
  "migrationPlan",
];

function statusFor(answer: ControlAnswer): ControlGap["status"] {
  if (answer === "yes") return "met";
  if (answer === "no") return "gap";
  return "unknown";
}

function collectSources(store: KnowledgeStore): Source[] {
  const record = getRecordById(store, "nist-pqc-project");
  if (!record) return [];
  return [
    {
      id: record.id,
      title: record.title,
      url: record.sourceUrl,
      lastReviewed: record.lastReviewed,
    },
  ];
}

export function assessPqcReadiness(
  store: KnowledgeStore,
  input: PqcReadinessInput,
): PqcReadinessOutput {
  const controls: ControlGap[] = CONTROL_ORDER.map((control) => ({
    control,
    answer: input[control],
    status: statusFor(input[control]),
  }));

  let yesCount = 0;
  let noCount = 0;
  let unknownCount = 0;
  for (const gap of controls) {
    if (gap.answer === "yes") yesCount += 1;
    else if (gap.answer === "no") noCount += 1;
    else unknownCount += 1;
  }

  const findings: Finding[] = [];
  for (const gap of controls) {
    if (gap.answer === "unknown") {
      findings.push({
        id: `${RULE_UNKNOWN_NOT_YES}:${gap.control}`,
        severity: "unknown",
        title: `Unknown control: ${gap.control}`,
        rationale:
          "Unknown never counts as yes. Resolve inventory and control status before claiming readiness. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    } else if (gap.answer === "no") {
      findings.push({
        id: `${RULE_CONTROL_GAP}:${gap.control}`,
        severity: "medium",
        title: `Readiness gap: ${gap.control}`,
        rationale: `Control ${gap.control} is marked no. (KECH proposed heuristic)`,
        evidenceIds: [],
      });
    }
  }

  findings.push({
    id: RULE_NOT_CERTIFICATION,
    severity: "info",
    title: "Checklist coverage is not certification",
    rationale: `Coverage ${yesCount}/6 is an optional checklist proxy only. Even ${yesCount}/6 yes answers do not certify PQC readiness or compliance.`,
    evidenceIds: ["nist-pqc-project"],
  });

  const recommendations: Recommendation[] = [];
  for (const control of REMEDIATION_ORDER) {
    const answer = input[control];
    if (answer === "yes") continue;
    const priority =
      control === "inventory"
        ? "P0"
        : control === "ownership" || control === "vendorDependencies"
          ? "P1"
          : "P2";
    recommendations.push({
      priority,
      action: `Establish ${control} (currently ${answer}). Recommended order: inventory → ownership → vendorDependencies → pilot → rollback (with migrationPlan).`,
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      priority: "P2",
      action:
        "All six controls are yes; treat this as a checklist snapshot only — not compliance certification. Reassess as systems change.",
    });
  }

  const output: PqcReadinessOutput = {
    schemaVersion: SCHEMA_VERSION,
    knowledgeVersion: store.knowledgeVersion,
    yesCount,
    noCount,
    unknownCount,
    coverage: `${yesCount}/6`,
    controls,
    findings,
    recommendations,
    limitations: [
      "Coverage is a checklist proxy (yes/6), not a security score.",
      "Unknown never counts as yes.",
      "All-yes results are not compliance certification.",
      "Assessment uses self-reported control answers only.",
    ],
    sources: collectSources(store),
  };

  return PqcReadinessOutputSchema.parse(output);
}
