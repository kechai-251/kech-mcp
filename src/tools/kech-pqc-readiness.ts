import type { McpServer } from "@modelcontextprotocol/server";
import type { KnowledgeStore } from "../domain/knowledge-loader.js";
import { assessPqcReadiness } from "../domain/pqc-readiness.js";
import {
  PqcReadinessInputSchema,
  PqcReadinessOutputSchema,
} from "../schemas/pqc-readiness.js";

export const KECH_PQC_READINESS = "kech_pqc_readiness" as const;

export function registerPqcReadinessTool(
  server: McpServer,
  store: KnowledgeStore,
): void {
  server.registerTool(
    KECH_PQC_READINESS,
    {
      title: "KECH PQC Readiness Checklist",
      description:
        "Evaluate six self-reported PQC readiness controls (inventory, ownership, migrationPlan, vendorDependencies, pilot, rollback). Returns yes/6 coverage as a checklist proxy only — not certification. Unknown never counts as yes.",
      inputSchema: PqcReadinessInputSchema,
      outputSchema: PqcReadinessOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async (input) => {
      const result = assessPqcReadiness(store, input);
      return {
        content: [
          {
            type: "text" as const,
            text: `PQC readiness coverage=${result.coverage} (yes=${result.yesCount}, no=${result.noCount}, unknown=${result.unknownCount}); checklist proxy only — not certification; knowledgeVersion=${result.knowledgeVersion}`,
          },
        ],
        structuredContent: result,
      };
    },
  );
}
