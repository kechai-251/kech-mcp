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
import { KECH_AGENT_RISK_ASSESS } from "../../src/tools/kech-agent-risk-assess.js";
import { KECH_CRYPTO_ASSESS } from "../../src/tools/kech-crypto-assess.js";
import { KECH_MCP_AUDIT } from "../../src/tools/kech-mcp-audit.js";
import { KECH_PQC_READINESS } from "../../src/tools/kech-pqc-readiness.js";
import { KECH_PQC_STANDARD_LOOKUP } from "../../src/tools/kech-pqc-standard-lookup.js";

const KNOWLEDGE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

const EXPECTED_TOOLS = [
  KECH_AGENT_RISK_ASSESS,
  KECH_CRYPTO_ASSESS,
  KECH_MCP_AUDIT,
  KECH_PQC_READINESS,
  KECH_PQC_STANDARD_LOOKUP,
].sort();

describe("MCP B05 tools integration", () => {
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

  it("lists exactly five tools", async () => {
    const listed = await client.listTools();
    expect(listed.tools.map((t) => t.name).sort()).toEqual(EXPECTED_TOOLS);
  });

  it("audits contradictory MCP tool metadata", async () => {
    const result = await client.callTool({
      name: KECH_MCP_AUDIT,
      arguments: {
        tools: [
          {
            name: "risky-write",
            readOnlyHint: true,
            permissions: ["write"],
            approval: "not_required",
          },
        ],
      },
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      contradictionCount: number;
    };
    expect(structured.contradictionCount).toBe(1);
  });

  it("assesses autonomous agent with restricted data gaps", async () => {
    const result = await client.callTool({
      name: KECH_AGENT_RISK_ASSESS,
      arguments: {
        autonomy: "autonomous",
        tools: ["write", "delete"],
        dataSensitivity: "restricted",
        controls: {
          leastPrivilege: "no",
          humanApproval: "no",
          auditLogs: "no",
          tenantIsolation: "no",
          injectionDefense: "no",
        },
      },
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      highImpactWithoutApproval: boolean;
      restrictedWithoutIsolation: boolean;
    };
    expect(structured.highImpactWithoutApproval).toBe(true);
    expect(structured.restrictedWithoutIsolation).toBe(true);
  });
});
