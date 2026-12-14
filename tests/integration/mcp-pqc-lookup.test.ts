import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetKnowledgeCache } from "../../src/create-server.js";
import {
  createKechHandler,
  type KechMcpHandler,
} from "../../src/mcp-handler.js";
import { KECH_PQC_STANDARD_LOOKUP } from "../../src/tools/kech-pqc-standard-lookup.js";

const KNOWLEDGE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

describe("MCP kech_pqc_standard_lookup integration", () => {
  let handler: KechMcpHandler;
  let client: Client;

  beforeEach(async () => {
    resetKnowledgeCache();
    const created = await createKechHandler(KNOWLEDGE_DIR);
    handler = created.handler;

    const transport = new StreamableHTTPClientTransport(
      new URL("http://test.local/mcp"),
      {
        fetch: (url, init) => handler.fetch(new Request(url, init)),
      },
    );

    client = new Client(
      { name: "kech-test-harness", version: "0.1.0" },
      { versionNegotiation: { mode: "auto" } },
    );
    await client.connect(transport);
  });

  afterEach(async () => {
    await client.close();
    await handler.close();
    resetKnowledgeCache();
  });

  it("lists the PQC lookup tool with read-only annotations", async () => {
    const listed = await client.listTools();
    const tool = listed.tools.find((t) => t.name === KECH_PQC_STANDARD_LOOKUP);
    expect(tool).toBeDefined();
    expect(tool?.annotations?.readOnlyHint).toBe(true);
    expect(tool?.annotations?.destructiveHint).toBe(false);
    expect(tool?.annotations?.openWorldHint).toBe(false);
    expect(tool?.annotations?.idempotentHint).toBe(true);
  });

  it("returns structured FIPS203 key-establishment content", async () => {
    const result = await client.callTool({
      name: KECH_PQC_STANDARD_LOOKUP,
      arguments: { standard: "FIPS203" },
    });

    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      purpose: string;
      standard: string;
      lastReviewed: string;
    };
    expect(structured.standard).toBe("FIPS203");
    expect(structured.purpose).toBe("key_establishment");
    expect(structured.lastReviewed).toBe("2026-10-26");
  });

  it("rejects unknown fields and invalid standards safely", async () => {
    const extraField = await client.callTool({
      name: KECH_PQC_STANDARD_LOOKUP,
      arguments: { standard: "FIPS203", sneak: "x" },
    });
    expect(extraField.isError).toBe(true);

    const badEnum = await client.callTool({
      name: KECH_PQC_STANDARD_LOOKUP,
      arguments: { standard: "NOT_A_STANDARD" },
    });
    expect(badEnum.isError).toBe(true);
  });
});
