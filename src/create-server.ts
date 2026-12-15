import { McpServer } from "@modelcontextprotocol/server";
import {
  loadKnowledgeStore,
  type KnowledgeStore,
} from "./domain/knowledge-loader.js";
import { registerAgentRiskAssessTool } from "./tools/kech-agent-risk-assess.js";
import { registerCryptoAssessTool } from "./tools/kech-crypto-assess.js";
import { registerMcpAuditTool } from "./tools/kech-mcp-audit.js";
import { registerPqcReadinessTool } from "./tools/kech-pqc-readiness.js";
import { registerPqcStandardLookupTool } from "./tools/kech-pqc-standard-lookup.js";

export const SERVER_NAME = "kech-mcp";
export const SERVER_VERSION = "0.1.0";

let knowledgeStorePromise: Promise<KnowledgeStore> | undefined;

export function getKnowledgeStore(
  knowledgeDir?: string | undefined,
): Promise<KnowledgeStore> {
  if (knowledgeDir) {
    return loadKnowledgeStore(knowledgeDir);
  }
  knowledgeStorePromise ??= loadKnowledgeStore();
  return knowledgeStorePromise;
}

/** Reset cached knowledge (tests only). */
export function resetKnowledgeCache(): void {
  knowledgeStorePromise = undefined;
}

function registerBaselineTools(
  server: McpServer,
  store: KnowledgeStore,
): void {
  registerPqcStandardLookupTool(server, store);
  registerCryptoAssessTool(server, store);
  registerPqcReadinessTool(server, store);
  registerMcpAuditTool(server, store);
  registerAgentRiskAssessTool(server, store);
}

/**
 * Builds a fresh McpServer for one request/session.
 * Knowledge is loaded once and closed over (fail-closed at first load).
 */
export async function createKechServer(
  knowledgeDir?: string | undefined,
): Promise<McpServer> {
  const store = await getKnowledgeStore(knowledgeDir);
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });
  registerBaselineTools(server, store);
  return server;
}

/**
 * Sync factory for createMcpHandler once knowledge is preloaded.
 * Prefer {@link createKechHandler} which preloads at startup.
 */
export function createKechServerFromStore(store: KnowledgeStore): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });
  registerBaselineTools(server, store);
  return server;
}
