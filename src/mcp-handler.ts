import { createMcpHandler } from "@modelcontextprotocol/server";
import {
  createKechServerFromStore,
  getKnowledgeStore,
} from "./create-server.js";
import type { KnowledgeStore } from "./domain/knowledge-loader.js";

export type KechMcpHandler = ReturnType<typeof createMcpHandler>;

/**
 * Preloads and validates knowledge, then returns a stateless MCP HTTP handler.
 * Fails closed if knowledge is missing or malformed.
 */
export async function createKechHandler(
  knowledgeDir?: string | undefined,
): Promise<{ handler: KechMcpHandler; store: KnowledgeStore }> {
  const store = await getKnowledgeStore(knowledgeDir);
  const handler = createMcpHandler(() => createKechServerFromStore(store));
  return { handler, store };
}
