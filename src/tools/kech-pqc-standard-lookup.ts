import type { McpServer } from "@modelcontextprotocol/server";
import type { KnowledgeStore } from "../domain/knowledge-loader.js";
import { lookupPqcStandard } from "../domain/pqc-standard-lookup.js";
import {
  PqcStandardLookupInputSchema,
  PqcStandardLookupOutputSchema,
} from "../schemas/pqc-lookup.js";

export const KECH_PQC_STANDARD_LOOKUP = "kech_pqc_standard_lookup" as const;

export function registerPqcStandardLookupTool(
  server: McpServer,
  store: KnowledgeStore,
): void {
  server.registerTool(
    KECH_PQC_STANDARD_LOOKUP,
    {
      title: "KECH PQC Standard Lookup",
      description:
        "Exact lookup of bundled NIST PQC FIPS / program snapshot records (FIPS 203–205 or NIST PQC project). Returns dated public summaries with purpose labels. Does not fetch live NIST data or certify readiness.",
      inputSchema: PqcStandardLookupInputSchema,
      outputSchema: PqcStandardLookupOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async (input) => {
      const result = lookupPqcStandard(store, input.standard);
      return {
        content: [
          {
            type: "text" as const,
            text: `${result.standard}: ${result.title} — purpose=${result.purpose}; lastReviewed=${result.lastReviewed}; knowledgeVersion=${result.knowledgeVersion}`,
          },
        ],
        structuredContent: result,
      };
    },
  );
}
