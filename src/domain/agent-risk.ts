import {
  SCHEMA_VERSION,
  type Finding,
  type Recommendation,
} from "../schemas/common.js";
import type { AgentRiskInput, AgentRiskOutput } from "../schemas/agent-risk.js";
import { AgentRiskOutputSchema } from "../schemas/agent-risk.js";
import type { KnowledgeStore } from "./knowledge-loader.js";

/** Named rule: high-impact tools without adequate approval gating. */
export const RULE_HIGH_IMPACT_NO_APPROVAL = "KECH-AGENT-HIGH-IMPACT-NO-APPROVAL";
/** Named rule: restricted data without tenant isolation. */
export const RULE_RESTRICTED_NO_ISOLATION = "KECH-AGENT-RESTRICTED-NO-ISOLATION";
/** Named rule: least privilege control missing. */
export const RULE_MISSING_LEAST_PRIVILEGE = "KECH-AGENT-MISSING-LEAST-PRIVILEGE";
/** Named rule: audit logging control missing. */
export const RULE_MISSING_AUDIT_LOGS = "KECH-AGENT-MISSING-AUDIT-LOGS";
/** Named rule: injection defense control missing. */
export const RULE_MISSING_INJECTION_DEFENSE =
  "KECH-AGENT-MISSING-INJECTION-DEFENSE";

const HIGH_IMPACT = new Set(["write", "delete", "execute"]);

function hasHighImpactTools(tools: readonly string[]): boolean {
  return tools.some((t) => HIGH_IMPACT.has(t));
}

function pushUnique(
  recommendations: Recommendation[],
  item: Recommendation,
): void {
  if (!recommendations.some((r) => r.action === item.action)) {
    recommendations.push(item);
  }
}

export function assessAgentRisk(
  store: KnowledgeStore,
  input: AgentRiskInput,
): AgentRiskOutput {
  const findings: Finding[] = [];
  const recommendations: Recommendation[] = [];
  let missingControlCount = 0;

  const highImpact = hasHighImpactTools(input.tools);

  // Autonomous (or unknown) high-impact tools without humanApproval=yes.
  // Also flag explicit humanApproval no/unknown whenever high-impact tools exist.
  const highImpactWithoutApproval =
    highImpact &&
    ((input.autonomy === "autonomous" || input.autonomy === "unknown"
      ? input.controls.humanApproval !== "yes"
      : false) ||
      input.controls.humanApproval === "no" ||
      input.controls.humanApproval === "unknown");

  if (highImpactWithoutApproval) {
    findings.push({
      id: RULE_HIGH_IMPACT_NO_APPROVAL,
      severity: "high",
      title: "High-impact agent actions without adequate approval",
      rationale: `Agent autonomy=${input.autonomy} with tools=[${input.tools.join(",")}] and humanApproval=${input.controls.humanApproval}. Destructive or mutating tools require approval gating. (KECH proposed heuristic)`,
      evidenceIds: [],
    });
    pushUnique(recommendations, {
      priority: "P0",
      action:
        "Require human approval before write/delete/execute tool use; avoid fully autonomous high-impact actions.",
    });
  }

  const restrictedWithoutIsolation =
    input.dataSensitivity === "restricted" &&
    input.controls.tenantIsolation !== "yes";

  if (restrictedWithoutIsolation) {
    findings.push({
      id: RULE_RESTRICTED_NO_ISOLATION,
      severity: "high",
      title: "Restricted data without tenant isolation",
      rationale:
        "dataSensitivity=restricted while tenantIsolation is not yes. Isolate tenants before handling restricted data. (KECH proposed heuristic)",
      evidenceIds: [],
    });
    pushUnique(recommendations, {
      priority: "P0",
      action:
        "Enable tenant isolation before processing restricted data with the agent.",
    });
  }

  if (input.controls.leastPrivilege !== "yes") {
    missingControlCount += 1;
    findings.push({
      id: RULE_MISSING_LEAST_PRIVILEGE,
      severity: "medium",
      title: "Least privilege control not confirmed",
      rationale: `leastPrivilege=${input.controls.leastPrivilege}. (KECH proposed heuristic)`,
      evidenceIds: [],
    });
    pushUnique(recommendations, {
      priority: "P1",
      action: "Enforce least-privilege tool and data access for the agent.",
    });
  }

  if (input.controls.auditLogs !== "yes") {
    missingControlCount += 1;
    findings.push({
      id: RULE_MISSING_AUDIT_LOGS,
      severity: "medium",
      title: "Audit logging control not confirmed",
      rationale: `auditLogs=${input.controls.auditLogs}. (KECH proposed heuristic)`,
      evidenceIds: [],
    });
    pushUnique(recommendations, {
      priority: "P1",
      action:
        "Enable immutable audit logs for agent tool invocations and decisions.",
    });
  }

  if (input.controls.injectionDefense !== "yes") {
    missingControlCount += 1;
    findings.push({
      id: RULE_MISSING_INJECTION_DEFENSE,
      severity: "medium",
      title: "Injection defense control not confirmed",
      rationale: `injectionDefense=${input.controls.injectionDefense}. (KECH proposed heuristic)`,
      evidenceIds: [],
    });
    pushUnique(recommendations, {
      priority: "P1",
      action:
        "Add prompt/tool-injection defenses and treat untrusted content as data, not instructions.",
    });
  }

  if (input.controls.humanApproval !== "yes") {
    missingControlCount += 1;
  }
  if (input.controls.tenantIsolation !== "yes") {
    missingControlCount += 1;
  }

  if (recommendations.length === 0) {
    pushUnique(recommendations, {
      priority: "P2",
      action:
        "No high-priority control gaps detected in supplied model; reassess when autonomy, tools, or data sensitivity change.",
    });
  }

  const output: AgentRiskOutput = {
    schemaVersion: SCHEMA_VERSION,
    knowledgeVersion: store.knowledgeVersion,
    highImpactWithoutApproval,
    restrictedWithoutIsolation,
    missingControlCount,
    findings,
    recommendations,
    limitations: [
      "Assessment uses self-reported autonomy, tools, and controls only.",
      "No actual attack testing or runtime observation is performed.",
      "Assumptions: supplied metadata is accurate and complete.",
      "Approval gating and annotations are not verified against live systems.",
    ],
    sources: [],
  };

  return AgentRiskOutputSchema.parse(output);
}
