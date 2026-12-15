import * as z from "zod/v4";
import { CommonAssessmentOutputSchema } from "./common.js";

export const McpPermissionSchema = z.enum([
  "read",
  "write",
  "delete",
  "network",
  "execute",
  "unknown",
]);

export const ApprovalSchema = z.enum([
  "required",
  "not_required",
  "unknown",
]);

export const AuditedToolSchema = z
  .object({
    name: z.string().min(1).max(200),
    readOnlyHint: z.boolean().optional(),
    destructiveHint: z.boolean().optional(),
    openWorldHint: z.boolean().optional(),
    permissions: z.array(McpPermissionSchema).max(100),
    approval: ApprovalSchema,
  })
  .strict();

export const McpAuditInputSchema = z
  .object({
    tools: z.array(AuditedToolSchema).min(1).max(100),
  })
  .strict();

export const McpAuditOutputSchema = CommonAssessmentOutputSchema.extend({
  auditedToolCount: z.number().int().min(0).max(100),
  contradictionCount: z.number().int().min(0).max(100),
  missingAnnotationCount: z.number().int().min(0).max(100),
  highImpactWithoutApprovalCount: z.number().int().min(0).max(100),
  networkReviewCount: z.number().int().min(0).max(100),
}).strict();

export type McpPermission = z.infer<typeof McpPermissionSchema>;
export type AuditedTool = z.infer<typeof AuditedToolSchema>;
export type McpAuditInput = z.infer<typeof McpAuditInputSchema>;
export type McpAuditOutput = z.infer<typeof McpAuditOutputSchema>;
