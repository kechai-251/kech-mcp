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

describe("MCP B04 tools integration", () => {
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

  it("lists crypto and readiness tools with read-only annotations", async () => {
    const listed = await client.listTools();
    const names = listed.tools.map((t) => t.name).sort();
    expect(names).toEqual(
      [
        KECH_AGENT_RISK_ASSESS,
        KECH_CRYPTO_ASSESS,
        KECH_MCP_AUDIT,
        KECH_PQC_READINESS,
        KECH_PQC_STANDARD_LOOKUP,
      ].sort(),
    );
    for (const name of [KECH_CRYPTO_ASSESS, KECH_PQC_READINESS]) {
      const tool = listed.tools.find((t) => t.name === name);
      expect(tool?.annotations?.readOnlyHint).toBe(true);
      expect(tool?.annotations?.openWorldHint).toBe(false);
    }
  });

  it("assesses a synthetic RSA/AES inventory via MCP", async () => {
    const result = await client.callTool({
      name: KECH_CRYPTO_ASSESS,
      arguments: {
        assets: [
          {
            id: "synth-rsa",
            algorithm: "RSA",
            function: "signature",
            criticality: "high",
          },
          {
            id: "synth-aes",
            algorithm: "AES",
            function: "encryption",
            criticality: "medium",
          },
        ],
      },
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      classicalPublicKeyExposureCount: number;
    };
    expect(structured.classicalPublicKeyExposureCount).toBe(1);
  });

  it("evaluates all-unknown readiness as 0/6", async () => {
    const result = await client.callTool({
      name: KECH_PQC_READINESS,
      arguments: {
        inventory: "unknown",
        ownership: "unknown",
        migrationPlan: "unknown",
        vendorDependencies: "unknown",
        pilot: "unknown",
        rollback: "unknown",
      },
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      coverage: string;
      unknownCount: number;
    };
    expect(structured.coverage).toBe("0/6");
    expect(structured.unknownCount).toBe(6);
  });
});
