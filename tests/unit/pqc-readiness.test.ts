import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import {
  loadKnowledgeStore,
  type KnowledgeStore,
} from "../../src/domain/knowledge-loader.js";
import {
  RULE_NOT_CERTIFICATION,
  assessPqcReadiness,
} from "../../src/domain/pqc-readiness.js";
import { PqcReadinessInputSchema } from "../../src/schemas/pqc-readiness.js";

const FIXTURE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../knowledge/pqc",
);

const ALL_UNKNOWN = {
  inventory: "unknown",
  ownership: "unknown",
  migrationPlan: "unknown",
  vendorDependencies: "unknown",
  pilot: "unknown",
  rollback: "unknown",
} as const;

const ALL_YES = {
  inventory: "yes",
  ownership: "yes",
  migrationPlan: "yes",
  vendorDependencies: "yes",
  pilot: "yes",
  rollback: "yes",
} as const;

describe("PqcReadinessInputSchema", () => {
  it("rejects extra fields", () => {
    expect(() =>
      PqcReadinessInputSchema.parse({ ...ALL_UNKNOWN, extra: true }),
    ).toThrow();
  });
});

describe("assessPqcReadiness", () => {
  let store: KnowledgeStore;

  beforeAll(async () => {
    store = await loadKnowledgeStore(FIXTURE_DIR);
  });

  it("all unknown yields 0/6 and six unknowns", () => {
    const result = assessPqcReadiness(store, { ...ALL_UNKNOWN });
    expect(result.yesCount).toBe(0);
    expect(result.unknownCount).toBe(6);
    expect(result.noCount).toBe(0);
    expect(result.coverage).toBe("0/6");
    expect(result.controls).toHaveLength(6);
    expect(result.recommendations[0]?.action).toMatch(/inventory/i);
    expect(
      result.findings.some((f) => f.id === RULE_NOT_CERTIFICATION),
    ).toBe(true);
  });

  it("all yes is still not certification", () => {
    const result = assessPqcReadiness(store, { ...ALL_YES });
    expect(result.coverage).toBe("6/6");
    expect(result.yesCount).toBe(6);
    expect(result.limitations.some((l) => /not compliance certification/i.test(l))).toBe(
      true,
    );
    expect(
      result.findings.some((f) => f.id === RULE_NOT_CERTIFICATION),
    ).toBe(true);
    expect(result.recommendations[0]?.action).toMatch(/not compliance certification/i);
  });

  it("unknown never counts as yes", () => {
    const result = assessPqcReadiness(store, {
      inventory: "yes",
      ownership: "unknown",
      migrationPlan: "no",
      vendorDependencies: "yes",
      pilot: "unknown",
      rollback: "no",
    });
    expect(result.yesCount).toBe(2);
    expect(result.unknownCount).toBe(2);
    expect(result.noCount).toBe(2);
    expect(result.coverage).toBe("2/6");
  });
});
