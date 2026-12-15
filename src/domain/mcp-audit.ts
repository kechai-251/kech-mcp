import {
  SCHEMA_VERSION,
  type Finding,
  type Recommendation,
} from "../schemas/common.js";
import type { AuditedTool, McpAuditOutput } from "../schemas/mcp-audit.js";
import { McpAuditOutputSchema } from "../schemas/mcp-audit.js";
import type { KnowledgeStore } from "./knowledge-loader.js";

/** Named rule: readOnlyHint conflicts with write/delete/execute permissions or destructiveHint. */
export const RULE_CONTRADICTORY_ANNOTATIONS = "KECH-MCP-CONTRADICTORY-ANNOTATIONS";
/** Named rule: annotation hints are missing. */
export const RULE_MISSING_ANNOTATIONS = "KECH-MCP-MISSING-ANNOTATIONS";
/** Named rule: write/delete/execute without required approval. */
export const RULE_HIGH_IMPACT_NO_APPROVAL = "KECH-MCP-HIGH-IMPACT-NO-APPROVAL";
/** Named rule: network permission requires review. */
export const RULE_NETWORK_REVIEW = "KECH-MCP-NETWORK-REVIEW";

const HIGH_IMPACT = new Set(["write", "delete", "execute"]);

function hasHighImpact(tool: AuditedTool): boolean {
  return tool.permissions.some((p) => HIGH_IMPACT.has(p));
}

function hasNetwork(tool: AuditedTool): boolean {
  return tool.permissions.includes("network");
}

function isContradictory(tool: AuditedTool): boolean {
  const highImpact = hasHighImpact(tool);
  if (tool.readOnlyHint === true && highImpact) {
    return true;
  }
  if (tool.readOnlyHint === true && tool.destructiveHint === true) {
    return true;
  }
  if (tool.destructiveHint === false && highImpact && tool.permissions.includes("delete")) {
    // delete is destructive; claiming non-destructive with delete is contradictory
    return true;
  }
  return false;
}

function missingAnnotationCountFor(tool: AuditedTool): number {
  let missing = 0;
  if (tool.readOnlyHint === undefined) missing += 1;
  if (tool.destructiveHint === undefined) missing += 1;
  if (tool.openWorldHint === undefined) missing += 1;
  return missing;
}

export function auditMcpTools(
  store: KnowledgeStore,
  tools: readonly AuditedTool[],
): McpAuditOutput {
  const findings: Finding[] = [];
  const recommendations: Recommendation[] = [];
  let contradictionCount = 0;
  let missingAnnotationCount = 0;
  let highImpactWithoutApprovalCount = 0;
  let networkReviewCount = 0;

  for (const tool of tools) {
    const missing = missingAnnotationCountFor(tool);
    if (missing > 0) {
      missingAnnotationCount += missing;
      findings.push({
        id: `${RULE_MISSING_ANNOTATIONS}:${tool.name}`,
        severity: "low",
        title: `Missing annotation hints for ${tool.name}`,
        rationale:
          "One or more of readOnlyHint, destructiveHint, or openWorldHint is absent. Annotations are hints only and do not enforce behavior. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    }

    if (isContradictory(tool)) {
      contradictionCount += 1;
      findings.push({
        id: `${RULE_CONTRADICTORY_ANNOTATIONS}:${tool.name}`,
        severity: "high",
        title: `Contradictory metadata for ${tool.name}`,
        rationale:
          "Annotations conflict with declared permissions (for example readOnlyHint with write/delete/execute, or read-only with destructiveHint). Self-reported only — not observed behavior. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    }

    if (hasHighImpact(tool) && tool.approval !== "required") {
      highImpactWithoutApprovalCount += 1;
      findings.push({
        id: `${RULE_HIGH_IMPACT_NO_APPROVAL}:${tool.name}`,
        severity: "high",
        title: `High-impact permissions without required approval (${tool.name})`,
        rationale:
          "write/delete/execute permissions are present while approval is not required. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    }

    if (hasNetwork(tool)) {
      networkReviewCount += 1;
      findings.push({
        id: `${RULE_NETWORK_REVIEW}:${tool.name}`,
        severity: "medium",
        title: `Network permission requires review (${tool.name})`,
        rationale:
          "network permission expands the tool's blast radius and should be reviewed for least privilege and egress controls. (KECH proposed heuristic)",
        evidenceIds: [],
      });
    }
  }

  if (contradictionCount > 0) {
    recommendations.push({
      priority: "P0",
      action:
        "Reconcile contradictory read-only/destructive annotations with declared write/delete/execute permissions.",
    });
  }
  if (highImpactWithoutApprovalCount > 0) {
    recommendations.push({
      priority: "P0",
      action:
        "Require human approval for tools that declare write, delete, or execute permissions.",
    });
  }
  if (networkReviewCount > 0) {
    recommendations.push({
      priority: "P1",
      action:
        "Review network-capable tools for least privilege, allowlists, and egress monitoring.",
    });
  }
  if (missingAnnotationCount > 0) {
    recommendations.push({
      priority: "P2",
      action:
        "Populate readOnlyHint, destructiveHint, and openWorldHint for every tool, matching actual behavior.",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      priority: "P2",
      action:
        "No annotation contradictions detected in supplied metadata; re-audit when tools or permissions change. Metadata cannot prove runtime behavior.",
    });
  }

  const output: McpAuditOutput = {
    schemaVersion: SCHEMA_VERSION,
    knowledgeVersion: store.knowledgeVersion,
    auditedToolCount: tools.length,
    contradictionCount,
    missingAnnotationCount,
    highImpactWithoutApprovalCount,
    networkReviewCount,
    findings,
    recommendations,
    limitations: [
      "Self-reported metadata only; cannot establish actual server behavior.",
      "MCP annotations are hints, not enforcement.",
      "This tool never connects to a target MCP server.",
      "No claim of observed exploitation.",
    ],
    sources: [],
  };

  return McpAuditOutputSchema.parse(output);
}
