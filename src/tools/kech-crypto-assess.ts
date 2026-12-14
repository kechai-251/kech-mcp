import type { McpServer } from "@modelcontextprotocol/server";
import { assessCryptoAssets } from "../domain/crypto-assess.js";
import type { KnowledgeStore } from "../domain/knowledge-loader.js";
import {
  CryptoAssessInputSchema,
  CryptoAssessOutputSchema,
} from "../schemas/crypto-assess.js";

export const KECH_CRYPTO_ASSESS = "kech_crypto_assess" as const;

export function registerCryptoAssessTool(
  server: McpServer,
  store: KnowledgeStore,
): void {
  server.registerTool(
    KECH_CRYPTO_ASSESS,
    {
      title: "KECH Crypto Assessment",
      description:
        "Assess a synthetic cryptographic inventory for classical public-key quantum exposure, algorithm/function mismatches, and unknowns. AES is not classical public-key exposure. Does not predict Q-day or certify implementations.",
      inputSchema: CryptoAssessInputSchema,
      outputSchema: CryptoAssessOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async (input) => {
      const result = assessCryptoAssets(store, input.assets);
      return {
        content: [
          {
            type: "text" as const,
            text: `Assessed ${result.assessedAssetCount} assets; classicalPk=${result.classicalPublicKeyExposureCount}; mismatches=${result.mismatchCount}; unknowns=${result.unknownInventoryCount}; knowledgeVersion=${result.knowledgeVersion}`,
          },
        ],
        structuredContent: result,
      };
    },
  );
}
