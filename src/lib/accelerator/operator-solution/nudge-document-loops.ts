import {
  buildClientPortalNudgeDelivery,
  buildClientPortalNudgeRequest,
  completeClientPortalNudge,
  type ClientPortalNudgeCompletion,
  type ClientPortalNudgeRequest,
} from "@/lib/accelerator/client-portal";
import type {
  AcceleratorPortalObject,
  AcceleratorSourceEventStore,
} from "@/lib/accelerator/object-system";
import type { ClientPortalDashboardRelease } from "@/lib/accelerator/client-portal";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_OPERATOR_NUDGE_RULE_SCHEMA = "accelerator.operator_solution.nudge_rule";
export const ACCELERATOR_OPERATOR_NUDGE_RULE_VERSION = 1;

export type OperatorNudgeRule = {
  schema: typeof ACCELERATOR_OPERATOR_NUDGE_RULE_SCHEMA;
  version: typeof ACCELERATOR_OPERATOR_NUDGE_RULE_VERSION;
  ruleId: string;
  reason: string;
  requestedAction: "upload_document" | "answer_form" | "update_profile" | "review_resource" | "confirm_next_step";
  documentRequest: {
    requiredDocumentId: string;
    label: string;
    indexOnCompletion: true;
  } | null;
  channels: readonly ("portal_task" | "email" | "operator_queue" | "mcp_warning")[];
  lifecycleStates: readonly ("queued" | "sent" | "viewed" | "completed" | "expired" | "stale")[];
};

export function buildOperatorMissingDocumentRule(args: {
  requiredDocumentId: string;
  label: string;
  reason?: string | null;
}) {
  return {
    schema: ACCELERATOR_OPERATOR_NUDGE_RULE_SCHEMA,
    version: ACCELERATOR_OPERATOR_NUDGE_RULE_VERSION,
    ruleId: `operator_nudge_rule_${hashAcceleratorPrimitiveValue(args).slice(0, 24)}`,
    reason: args.reason ?? `Missing required document: ${args.label}`,
    requestedAction: "upload_document",
    documentRequest: {
      requiredDocumentId: args.requiredDocumentId,
      label: args.label,
      indexOnCompletion: true,
    },
    channels: ["portal_task", "email", "operator_queue", "mcp_warning"],
    lifecycleStates: ["queued", "sent", "viewed", "completed", "expired", "stale"],
  } satisfies OperatorNudgeRule;
}

export function createOperatorNudgeFromRule(args: {
  rule: OperatorNudgeRule;
  object: AcceleratorPortalObject;
  release: ClientPortalDashboardRelease;
}) {
  return buildClientPortalNudgeRequest({
    object: args.object,
    release: args.release,
    reason: args.rule.reason,
    requestedAction: args.rule.requestedAction,
  });
}

export function deliverOperatorNudge(nudge: ClientPortalNudgeRequest) {
  return buildClientPortalNudgeDelivery({
    nudge,
    channel: "email",
    status: "sent",
  });
}

export async function completeOperatorDocumentNudge(args: {
  nudge: ClientPortalNudgeRequest;
  object: AcceleratorPortalObject;
  sourceEventStore: AcceleratorSourceEventStore;
  primitiveRunId: string;
  documentId: string;
  documentContentHash: string;
}) : Promise<ClientPortalNudgeCompletion & { indexed: true }> {
  const completion = await completeClientPortalNudge({
    nudge: args.nudge,
    object: args.object,
    responsePayload: {
      documentId: args.documentId,
      documentContentHash: args.documentContentHash,
      documentIndexed: true,
    },
    sourceEventStore: args.sourceEventStore,
    primitiveRunId: args.primitiveRunId,
  });
  return { ...completion, indexed: true };
}
