import type { McpServer } from "@modelcontextprotocol/server";
import type { KnowledgeStore } from "../domain/knowledge-loader.js";
import { auditMcpTools } from "../domain/mcp-audit.js";
import {
  McpAuditInputSchema,
  McpAuditOutputSchema,
} from "../schemas/mcp-audit.js";

export const KECH_MCP_AUDIT = "kech_mcp_audit" as const;

export function registerMcpAuditTool(
  server: McpServer,
  store: KnowledgeStore,
): void {
  server.registerTool(
    KECH_MCP_AUDIT,
    {
      title: "KECH MCP Tool Audit",
      description:
        "Audit self-reported MCP tool metadata for contradictory annotations, missing hints, high-impact permissions without approval, and network exposure. Never connects to a target server; cannot establish actual behavior.",
      inputSchema: McpAuditInputSchema,
      outputSchema: McpAuditOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async (input) => {
      const result = auditMcpTools(store, input.tools);
      return {
        content: [
          {
            type: "text" as const,
            text: `Audited ${result.auditedToolCount} tools; contradictions=${result.contradictionCount}; missingHints=${result.missingAnnotationCount}; highImpactNoApproval=${result.highImpactWithoutApprovalCount}; networkReview=${result.networkReviewCount}`,
          },
        ],
        structuredContent: result,
      };
    },
  );
}
