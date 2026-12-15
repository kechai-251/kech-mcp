import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import {
  RULE_HIGH_IMPACT_NO_APPROVAL,
  RULE_RESTRICTED_NO_ISOLATION,
  assessAgentRisk,
} from "../../src/domain/agent-risk.js";
import {
  loadKnowledgeStore,
  type KnowledgeStore,
} from "../../src/domain/knowledge-loader.js";
import { AgentRiskInputSchema } from "../../src/schemas/agent-risk.js";

const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

describe("AgentRiskInputSchema", () => {
  it("rejects extra fields", () => {
    expect(() =>
      AgentRiskInputSchema.parse({
        autonomy: "advisory",
        tools: ["read"],
        dataSensitivity: "public",
        controls: {
          leastPrivilege: "yes",
          humanApproval: "yes",
          auditLogs: "yes",
          tenantIsolation: "yes",
          injectionDefense: "yes",
        },
        extra: true,
      }),
    ).toThrow();
  });
});

describe("assessAgentRisk", () => {
  let store: KnowledgeStore;

  beforeAll(async () => {
    store = await loadKnowledgeStore(FIXTURE_DIR);
  });

  it("flags autonomous destructive tools without approval", () => {
    const result = assessAgentRisk(store, {
      autonomy: "autonomous",
      tools: ["read", "write", "delete"],
      dataSensitivity: "internal",
      controls: {
        leastPrivilege: "yes",
        humanApproval: "no",
        auditLogs: "yes",
        tenantIsolation: "yes",
        injectionDefense: "yes",
      },
    });

    expect(result.highImpactWithoutApproval).toBe(true);
    expect(
      result.findings.some((f) => f.id === RULE_HIGH_IMPACT_NO_APPROVAL),
    ).toBe(true);
  });

  it("flags restricted data without isolation", () => {
    const result = assessAgentRisk(store, {
      autonomy: "approval_gated",
      tools: ["read"],
      dataSensitivity: "restricted",
      controls: {
        leastPrivilege: "yes",
        humanApproval: "yes",
        auditLogs: "yes",
        tenantIsolation: "no",
        injectionDefense: "yes",
      },
    });

    expect(result.restrictedWithoutIsolation).toBe(true);
    expect(
      result.findings.some((f) => f.id === RULE_RESTRICTED_NO_ISOLATION),
    ).toBe(true);
  });
});
