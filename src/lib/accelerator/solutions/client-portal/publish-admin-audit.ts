import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientPortalSolutionDraft } from "./types";
import type { SignedClientPortalPublishIntent } from "./publish-intent";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  AcceleratorConnectorBindingInput,
  PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";

export type ClientPortalPublishAdminAuditAction =
  | "accelerator.solution_publish_intent.issued"
  | "accelerator.solution_publish_intent.executed";

export type ClientPortalCreateAppAdminAuditAction =
  "accelerator.solution_portal_create.authorized";

export async function recordClientPortalPublishAdminAuditEvent(args: {
  action: ClientPortalPublishAdminAuditAction;
  actorEmail?: string | null;
  actorUserId: string;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  intent: SignedClientPortalPublishIntent;
}) {
  const { error } = await args.db.from("admin_audit_events").insert({
    actor_user_id: args.actorUserId,
    actor_email: args.actorEmail ?? args.intent.evidence.operator.email ?? null,
    action: args.action,
    target_tenant_id: args.intent.evidence.tenant.tenantId,
    target_user_id: args.actorUserId,
    reason: "Super Admin signed client portal release publish",
    metadata_json: {
      schema: "accelerator.super_admin.client_portal_publish_admin_audit",
      version: 1,
      solutionId: args.intent.evidence.solution.solutionId,
      solutionSlug: args.intent.evidence.solution.solutionSlug,
      solutionStatus: args.draft.status,
      expectedUpdatedAt: args.intent.evidence.solution.expectedUpdatedAt,
      tenantSlug: args.intent.evidence.tenant.tenantSlug,
      portalId: args.intent.evidence.portal.portalId,
      releaseId: args.intent.evidence.release.releaseId,
      generatedAppUrl: args.intent.evidence.release.generatedAppUrl,
      generatedAppUrlScope: args.intent.evidence.release.generatedAppUrlScope,
      publishIntentId: args.intent.intentId,
      publishIntentEvidenceHash: args.intent.evidenceHash,
      publishIntentSignatureHash: hashAcceleratorPrimitiveValue(args.intent.signature),
      publishIntentIssuedAt: args.intent.createdAt,
      publishIntentExpiresAt: args.intent.expiresAt,
      releaseInputHash: args.intent.evidence.release.releaseInputHash,
      releaseProvenanceHash: args.intent.evidence.release.releaseProvenanceHash,
      blueprintHash: args.intent.evidence.release.blueprintHash,
      accessMode: args.intent.evidence.access.mode,
      selectedUserCount: args.intent.evidence.access.selectedUserCount,
      selectedUserIdsHash: args.intent.evidence.access.selectedUserIdsHash,
      accessPolicyHash: args.intent.evidence.access.accessPolicyHash,
      communitySelfServeConfirmed: args.intent.evidence.access.communitySelfServeConfirmed,
      selfJoinScope: args.intent.evidence.access.selfJoinScope,
      tenantAdmission: args.intent.evidence.access.tenantAdmission,
      requiredRelationship: args.intent.evidence.access.requiredRelationship,
      connectorBindingHash: args.intent.evidence.connectorReadiness.connectorBindingHash,
      connectorBindingCount: args.intent.evidence.connectorReadiness.bindingCount,
      connectorBindings: args.intent.evidence.connectorReadiness.bindings,
      operator: args.intent.evidence.operator,
    },
  });
  if (error) {
    throw new Error(readAuditErrorMessage(error));
  }
}

export async function recordClientPortalCreateAppAdminAuditEvent(args: {
  accessPolicy?: PortalInstanceAccessPolicy | null;
  action: ClientPortalCreateAppAdminAuditAction;
  actorEmail?: string | null;
  actorUserId: string;
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  idempotencyKey: string;
  portalDescription?: string | null;
  portalName?: string | null;
  portalSlug?: string | null;
  tenant: {
    id: string;
    slug: string;
    name?: string | null;
  };
}) {
  const selectedUserIds = [...(args.accessPolicy?.selectedUserIds ?? [])].sort();
  const { error } = await args.db.from("admin_audit_events").insert({
    actor_user_id: args.actorUserId,
    actor_email: args.actorEmail ?? null,
    action: args.action,
    target_tenant_id: args.tenant.id,
    target_user_id: args.actorUserId,
    reason: "Super Admin authorized client portal creation before signed publish intent",
    metadata_json: {
      schema: "accelerator.super_admin.client_portal_create_admin_audit",
      version: 1,
      solutionId: args.draft.solutionId,
      solutionSlug: args.draft.solutionSlug,
      solutionStatus: args.draft.status,
      expectedUpdatedAt: args.draft.updatedAt ?? null,
      tenantSlug: args.tenant.slug,
      tenantName: args.tenant.name ?? null,
      portalCreateIdempotencyKeyHash: hashAcceleratorPrimitiveValue(args.idempotencyKey),
      portalName: args.portalName ?? args.draft.title,
      portalSlug: args.portalSlug ?? null,
      hasPortalDescription: Boolean(args.portalDescription?.trim()),
      connectorBindingHash: hashAcceleratorPrimitiveValue(args.connectorBindings),
      connectorBindingCount: args.connectorBindings.length,
      connectorBindings: args.connectorBindings.map((binding) => ({
        bindingId: binding.bindingId,
        sourceKind: binding.sourceKind,
        displayName: binding.displayName,
        connectionState: binding.connectionState,
        primitiveRoute: binding.primitiveRoute,
      })),
      accessMode: args.accessPolicy?.mode ?? null,
      selectedUserCount: selectedUserIds.length,
      selectedUserIdsHash: selectedUserIds.length > 0 ? hashAcceleratorPrimitiveValue(selectedUserIds) : null,
      allowTenantAdmins: args.accessPolicy?.allowTenantAdmins ?? null,
      requiredRelationship: args.accessPolicy?.requiredRelationship ?? null,
    },
  });
  if (error) {
    throw new Error(readAuditErrorMessage(error));
  }
}

function readAuditErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Failed to record signed client portal publish audit event.";
}
