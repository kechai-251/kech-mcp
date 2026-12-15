import * as z from "zod/v4";
import { CommonAssessmentOutputSchema } from "./common.js";
import { ControlAnswerSchema } from "./pqc-readiness.js";
import { McpPermissionSchema } from "./mcp-audit.js";

export const AutonomySchema = z.enum([
  "advisory",
  "approval_gated",
  "autonomous",
  "unknown",
]);

export const DataSensitivitySchema = z.enum([
  "public",
  "internal",
  "restricted",
  "unknown",
]);

export const AgentControlsSchema = z
  .object({
    leastPrivilege: ControlAnswerSchema,
    humanApproval: ControlAnswerSchema,
    auditLogs: ControlAnswerSchema,
    tenantIsolation: ControlAnswerSchema,
    injectionDefense: ControlAnswerSchema,
  })
  .strict();

export const AgentRiskInputSchema = z
  .object({
    autonomy: AutonomySchema,
    tools: z.array(McpPermissionSchema).min(1).max(100),
    dataSensitivity: DataSensitivitySchema,
    controls: AgentControlsSchema,
  })
  .strict();

export const AgentRiskOutputSchema = CommonAssessmentOutputSchema.extend({
  highImpactWithoutApproval: z.boolean(),
  restrictedWithoutIsolation: z.boolean(),
  missingControlCount: z.number().int().min(0).max(5),
}).strict();

export type Autonomy = z.infer<typeof AutonomySchema>;
export type DataSensitivity = z.infer<typeof DataSensitivitySchema>;
export type AgentControls = z.infer<typeof AgentControlsSchema>;
export type AgentRiskInput = z.infer<typeof AgentRiskInputSchema>;
export type AgentRiskOutput = z.infer<typeof AgentRiskOutputSchema>;
