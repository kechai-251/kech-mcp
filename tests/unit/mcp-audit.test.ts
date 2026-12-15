import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import {
  loadKnowledgeStore,
  type KnowledgeStore,
} from "../../src/domain/knowledge-loader.js";
import {
  RULE_CONTRADICTORY_ANNOTATIONS,
  RULE_MISSING_ANNOTATIONS,
  RULE_HIGH_IMPACT_NO_APPROVAL,
  RULE_NETWORK_REVIEW,
  auditMcpTools,
} from "../../src/domain/mcp-audit.js";
import { McpAuditInputSchema } from "../../src/schemas/mcp-audit.js";

const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

describe("McpAuditInputSchema", () => {
  it("rejects extra fields", () => {
    expect(() =>
      McpAuditInputSchema.parse({
        tools: [
          {
            name: "t",
            permissions: ["read"],
            approval: "required",
            extra: true,
          },
        ],
      }),
    ).toThrow();
  });
});

describe("auditMcpTools", () => {
  let store: KnowledgeStore;

  beforeAll(async () => {
    store = await loadKnowledgeStore(FIXTURE_DIR);
  });

  it("catches contradictory read-only/write metadata and missing hints", () => {
    const result = auditMcpTools(store, [
      {
        name: "write-tool",
        readOnlyHint: true,
        permissions: ["write"],
        approval: "not_required",
      },
    ]);

    expect(result.contradictionCount).toBe(1);
    expect(result.missingAnnotationCount).toBeGreaterThan(0);
    expect(result.highImpactWithoutApprovalCount).toBe(1);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_CONTRADICTORY_ANNOTATIONS}:write-tool`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_MISSING_ANNOTATIONS}:write-tool`),
      ),
    ).toBe(true);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_HIGH_IMPACT_NO_APPROVAL}:write-tool`),
      ),
    ).toBe(true);
  });

  it("flags network exposure for review", () => {
    const result = auditMcpTools(store, [
      {
        name: "net-tool",
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: true,
        permissions: ["read", "network"],
        approval: "required",
      },
    ]);
    expect(result.networkReviewCount).toBe(1);
    expect(
      result.findings.some((f) =>
        f.id.startsWith(`${RULE_NETWORK_REVIEW}:net-tool`),
      ),
    ).toBe(true);
  });
});
