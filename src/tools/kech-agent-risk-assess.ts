import type { McpServer } from "@modelcontextprotocol/server";
import { assessAgentRisk } from "../domain/agent-risk.js";
import type { KnowledgeStore } from "../domain/knowledge-loader.js";
import {
  AgentRiskInputSchema,
  AgentRiskOutputSchema,
} from "../schemas/agent-risk.js";

export const KECH_AGENT_RISK_ASSESS = "kech_agent_risk_assess" as const;

export function registerAgentRiskAssessTool(
  server: McpServer,
  store: KnowledgeStore,
): void {
  server.registerTool(
    KECH_AGENT_RISK_ASSESS,
    {
      title: "KECH Agent Risk Assessment",
      description:
        "Assess a self-reported agent permission model for high-impact actions without approval, restricted data without isolation, and missing least-privilege, logging, or injection controls. No live attack testing.",
      inputSchema: AgentRiskInputSchema,
      outputSchema: AgentRiskOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async (input) => {
      const result = assessAgentRisk(store, input);
      return {
        content: [
          {
            type: "text" as const,
            text: `Agent risk: highImpactWithoutApproval=${result.highImpactWithoutApproval}; restrictedWithoutIsolation=${result.restrictedWithoutIsolation}; missingControls=${result.missingControlCount}`,
          },
        ],
        structuredContent: result,
      };
    },
  );
}
