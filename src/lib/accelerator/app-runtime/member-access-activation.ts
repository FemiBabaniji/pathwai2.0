import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION } from "@/lib/accelerator/authorization";
import type {
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import {
  createTenantInvitation,
  type TenantInvitationRow,
} from "@/lib/tenant/invitations";

type ActivationDb = SupabaseClient;

export const GENERATED_PORTAL_APP_INVITATION_KIND = "accelerator_portal_app_member";

export type TenantPortalAppInvitationMetadata = {
  invitationKind: typeof GENERATED_PORTAL_APP_INVITATION_KIND;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  portalMemberRole: "member";
  tenantMemberRole: "viewer";
  targetUserId: string;
  inviteJobId: string | null;
  membershipJobId: string | null;
  relationshipTupleJobId: string | null;
  redirectHref: string;
  requiredRelationship: {
    relation: "can_read" | "can_write";
    objectType: "portal" | "portal_object";
    objectId: string;
  };
};

export type TenantPortalAppMemberAccessActivationResult = {
  schema: "accelerator.tenant_portal_app_member_access_activation_result";
  version: 1;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  mode: "activated" | "dry_run_no_database";
  activatedAt: string;
  entrypointHref: string;
  invitationCount: number;
  membershipCount: number;
  relationshipTupleCount: number;
  skippedCount: number;
  failedCount: number;
  jobResults: readonly TenantPortalAppMemberAccessJobActivation[];
  productionReady: boolean;
};

export type TenantPortalAppMemberAccessJobActivation = {
  accessJobId: string;
  jobKind: AcceleratorPortalMemberAccessJobRecord["jobKind"];
  targetUserId: string;
  status: "completed" | "skipped" | "failed";
  reason: string | null;
  artifactId: string | null;
};

export type TenantPortalAppSessionResolution = {
  schema: "accelerator.tenant_portal_app_session_resolution";
  version: 1;
  allowed: boolean;
  deniedReason: string | null;
  tenantId: string | null;
  portalId: string;
  releaseId: string | null;
  sessionId: string | null;
  entrypointHref: string;
  portalApp: AcceleratorTenantPortalAppRuntime | null;
};

export function buildTenantPortalAppEntrypoint(args: {
  portalId: string;
  releaseId: string;
}) {
  if (!args.releaseId || args.releaseId.trim().length === 0) {
    throw new Error("releaseId is required for generated portal app entrypoints.");
  }
  return `/app/portal/${encodeURIComponent(args.portalId)}?releaseId=${encodeURIComponent(args.releaseId)}`;
}

export function buildTenantPortalAppInvitationMetadata(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  targetUserId: string;
  inviteJobId?: string | null;
  membershipJobId?: string | null;
  relationshipTupleJobId?: string | null;
}): TenantPortalAppInvitationMetadata {
  const entrypointHref = buildTenantPortalAppEntrypoint({
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
  });
  const requiredRelationship = args.portalApp.login.accessPolicy.requiredRelationship;
  return {
    invitationKind: GENERATED_PORTAL_APP_INVITATION_KIND,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    portalMemberRole: "member",
    tenantMemberRole: "viewer",
    targetUserId: args.targetUserId,
    inviteJobId: args.inviteJobId ?? null,
    membershipJobId: args.membershipJobId ?? null,
    relationshipTupleJobId: args.relationshipTupleJobId ?? null,
    redirectHref: entrypointHref,
    requiredRelationship: {
      relation: requiredRelationship.relation,
      objectType: requiredRelationship.objectType,
      objectId: args.portalApp.hierarchy.portalId,
    },
  };
}

export function readTenantPortalAppInvitationMetadata(
  metadata: Record<string, unknown> | null | undefined,
): TenantPortalAppInvitationMetadata | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  if (metadata.invitationKind !== GENERATED_PORTAL_APP_INVITATION_KIND) return null;
  if (typeof metadata.appId !== "string") return null;
  if (typeof metadata.tenantId !== "string") return null;
  if (typeof metadata.portalId !== "string") return null;
  if (typeof metadata.releaseId !== "string") return null;
  if (typeof metadata.targetUserId !== "string") return null;
  const relationship = metadata.requiredRelationship;
  if (!relationship || typeof relationship !== "object" || Array.isArray(relationship)) return null;
  const requiredRelationship = relationship as Record<string, unknown>;
  if (requiredRelationship.relation !== "can_read" && requiredRelationship.relation !== "can_write") return null;
  if (requiredRelationship.objectType !== "portal" && requiredRelationship.objectType !== "portal_object") return null;
  if (typeof requiredRelationship.objectId !== "string") return null;
  return {
    invitationKind: GENERATED_PORTAL_APP_INVITATION_KIND,
    appId: metadata.appId,
    tenantId: metadata.tenantId,
    portalId: metadata.portalId,
    releaseId: metadata.releaseId,
    portalMemberRole: "member",
    tenantMemberRole: "viewer",
    targetUserId: metadata.targetUserId,
    inviteJobId: typeof metadata.inviteJobId === "string" ? metadata.inviteJobId : null,
    membershipJobId: typeof metadata.membershipJobId === "string" ? metadata.membershipJobId : null,
    relationshipTupleJobId: typeof metadata.relationshipTupleJobId === "string" ? metadata.relationshipTupleJobId : null,
    redirectHref: buildTenantPortalAppEntrypoint({
      portalId: metadata.portalId,
      releaseId: metadata.releaseId,
    }),
    requiredRelationship: {
      relation: requiredRelationship.relation,
      objectType: requiredRelationship.objectType,
      objectId: requiredRelationship.objectId,
    },
  };
}

export async function activateTenantPortalAppMemberAccess(args: {
  db: ActivationDb | null;
  portalApp: AcceleratorTenantPortalAppRuntime;
  jobs: readonly AcceleratorPortalMemberAccessJobRecord[];
  tenantName?: string | null;
  invitedByUserId?: string | null;
  inviterEmail?: string | null;
  acceptUrlBase?: string | null;
  now?: () => string;
  recordJobResult?: (job: AcceleratorPortalMemberAccessJobRecord) => Promise<void> | void;
}): Promise<TenantPortalAppMemberAccessActivationResult> {
  const activatedAt = args.now?.() ?? new Date().toISOString();
  const entrypointHref = buildTenantPortalAppEntrypoint({
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
  });

  if (!args.db) {
    return {
      schema: "accelerator.tenant_portal_app_member_access_activation_result",
      version: 1,
      appId: args.portalApp.appId,
      tenantId: args.portalApp.tenantId,
      portalId: args.portalApp.hierarchy.portalId,
      releaseId: args.portalApp.blueprintReleaseId,
      mode: "dry_run_no_database",
      activatedAt,
      entrypointHref,
      invitationCount: 0,
      membershipCount: 0,
      relationshipTupleCount: 0,
      skippedCount: args.jobs.length,
      failedCount: 0,
      jobResults: args.jobs.map((job) => ({
        accessJobId: job.accessJobId,
        jobKind: job.jobKind,
        targetUserId: job.targetUserId,
        status: "skipped",
        reason: "No database configured for activation.",
        artifactId: null,
      })),
      productionReady: false,
    };
  }

  const grouped = groupJobsByTarget(args.jobs);
  const jobResults: TenantPortalAppMemberAccessJobActivation[] = [];
  for (const target of grouped.values()) {
    const metadata = buildTenantPortalAppInvitationMetadata({
      portalApp: args.portalApp,
      targetUserId: target.targetUserId,
      inviteJobId: target.invite?.accessJobId ?? null,
      membershipJobId: target.membership?.accessJobId ?? null,
      relationshipTupleJobId: target.relationshipTuple?.accessJobId ?? null,
    });

    if (target.invite) {
      const inviteResult = await activateInviteJob({
        db: args.db,
        portalApp: args.portalApp,
        job: target.invite,
        metadata,
        tenantName: args.tenantName ?? args.portalApp.solutionSlug,
        invitedByUserId: uuidOrNull(args.invitedByUserId),
        inviterEmail: args.inviterEmail ?? null,
        acceptUrlBase: args.acceptUrlBase ?? defaultAcceptUrlBase(),
      });
      jobResults.push(inviteResult);
      await maybeRecordJobResult(args.recordJobResult, target.invite, inviteResult, activatedAt);
    }

    if (target.membership) {
      const membershipResult = await activateMembershipJob({
        db: args.db,
        job: target.membership,
        invitedByUserId: uuidOrNull(args.invitedByUserId),
        now: activatedAt,
      });
      jobResults.push(membershipResult);
      await maybeRecordJobResult(args.recordJobResult, target.membership, membershipResult, activatedAt);
    }

    if (target.relationshipTuple) {
      const tupleResult = await activateRelationshipTupleJob({
        db: args.db,
        job: target.relationshipTuple,
        metadata,
        now: activatedAt,
      });
      jobResults.push(tupleResult);
      await maybeRecordJobResult(args.recordJobResult, target.relationshipTuple, tupleResult, activatedAt);
    }
  }

  const count = (kind: AcceleratorPortalMemberAccessJobRecord["jobKind"]) => (
    jobResults.filter((job) => job.jobKind === kind && job.status === "completed").length
  );
  const skippedCount = jobResults.filter((job) => job.status === "skipped").length;
  const failedCount = jobResults.filter((job) => job.status === "failed").length;
  const productionReady = args.portalApp.login.accessPolicy.mode === "tenant_members" && args.jobs.length === 0
    ? true
    : isMemberAccessActivationProductionReady(jobResults);

  return {
    schema: "accelerator.tenant_portal_app_member_access_activation_result",
    version: 1,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    mode: "activated",
    activatedAt,
    entrypointHref,
    invitationCount: count("invite"),
    membershipCount: count("membership"),
    relationshipTupleCount: count("relationship_tuple"),
    skippedCount,
    failedCount,
    jobResults,
    productionReady,
  };
}

export async function finalizeTenantPortalAppInvitationAcceptance(args: {
  db: ActivationDb;
  invitation: TenantInvitationRow;
  userId: string;
  userEmail: string | null;
  now?: () => string;
}): Promise<TenantPortalAppSessionResolution | null> {
  const metadata = readTenantPortalAppInvitationMetadata(args.invitation.metadata);
  if (!metadata) return null;
  const issuedAt = args.now?.() ?? new Date().toISOString();

  await upsertRelationshipTuple(args.db, {
    tenantId: metadata.tenantId,
    portalId: metadata.portalId,
    userId: args.userId,
    relation: metadata.requiredRelationship.relation,
    objectType: metadata.requiredRelationship.objectType,
    objectId: metadata.requiredRelationship.objectId,
    source: "accelerator_portal_app_invitation",
    metadata: {
      appId: metadata.appId,
      releaseId: metadata.releaseId,
      acceptedInvitationId: args.invitation.id,
      acceptedEmail: args.userEmail,
    },
    now: issuedAt,
  });

  await Promise.all([
    metadata.inviteJobId ? markAccessJobCompleted(args.db, metadata.inviteJobId, issuedAt, { acceptedBy: args.userId }) : null,
    metadata.membershipJobId ? markAccessJobCompleted(args.db, metadata.membershipJobId, issuedAt, { acceptedBy: args.userId }) : null,
    metadata.relationshipTupleJobId ? markAccessJobCompleted(args.db, metadata.relationshipTupleJobId, issuedAt, { acceptedBy: args.userId }) : null,
  ].filter(Boolean));

  const sessionId = await createTenantPortalSession(args.db, {
    tenantId: metadata.tenantId,
    userId: args.userId,
    portalId: metadata.portalId,
    releaseId: metadata.releaseId,
    appId: metadata.appId,
    issuedAt,
    reason: "invitation_acceptance",
  });

  return {
    schema: "accelerator.tenant_portal_app_session_resolution",
    version: 1,
    allowed: true,
    deniedReason: null,
    tenantId: metadata.tenantId,
    portalId: metadata.portalId,
    releaseId: metadata.releaseId,
    sessionId,
    entrypointHref: metadata.redirectHref,
    portalApp: null,
  };
}

export async function resolveTenantPortalAppSession(args: {
  db: ActivationDb;
  portalId: string;
  releaseId: string;
  userId: string;
  now?: () => string;
}): Promise<TenantPortalAppSessionResolution> {
  const issuedAt = args.now?.() ?? new Date().toISOString();
  const entrypointHref = buildTenantPortalAppEntrypoint({
    portalId: args.portalId,
    releaseId: args.releaseId,
  });
  const query = args.db
    .from("accelerator_portal_instances")
    .select("*")
    .eq("portal_id", args.portalId)
    .eq("runtime_state", "published")
    .eq("blueprint_release_id", args.releaseId);
  const { data: instanceRow, error: instanceError } = await query
    .order("instantiated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (instanceError || !instanceRow) {
    return denyPortalAppSession(args.portalId, args.releaseId, entrypointHref, "portal_app_not_found");
  }

  const row = instanceRow as Record<string, unknown>;
  const portalApp = readPortalAppRuntime(row.app_runtime_json);
  const tenantId = typeof row.tenant_id === "string" ? row.tenant_id : portalApp?.tenantId ?? null;
  if (!portalApp || !tenantId) {
    return denyPortalAppSession(args.portalId, args.releaseId, entrypointHref, "portal_app_runtime_missing");
  }
  if (!portalAppMatchesPublishedRow(portalApp, row, {
    portalId: args.portalId,
    releaseId: args.releaseId,
    tenantId,
  })) {
    return denyPortalAppSession(args.portalId, args.releaseId, entrypointHref, "portal_app_runtime_missing");
  }

  const { data: membership, error: membershipError } = await args.db
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", args.userId)
    .maybeSingle();
  if (membershipError || !membership) {
    return denyPortalAppSession(args.portalId, portalApp.blueprintReleaseId, entrypointHref, "tenant_membership_required", tenantId, portalApp);
  }

  const role = typeof (membership as { role?: unknown }).role === "string"
    ? String((membership as { role?: unknown }).role)
    : "viewer";
  const adminBypass = portalApp.login.accessPolicy.allowTenantAdmins
    && (role === "owner" || role === "admin" || role === "editor");
  const relationship = portalApp.login.accessPolicy.requiredRelationship;

  if (!adminBypass) {
    if (!selectedUserPolicyAllows(portalApp, args.userId)) {
      return denyPortalAppSession(args.portalId, portalApp.blueprintReleaseId, entrypointHref, "selected_user_required", tenantId, portalApp);
    }
    let tupleQuery = args.db
      .from("tenant_relationship_tuples")
      .select("id,relation,expires_at")
      .eq("tenant_id", tenantId)
      .eq("user_id", args.userId)
      .eq("portal_id", args.portalId)
      .eq("object_type", relationship.objectType)
      .eq("object_id", args.portalId);
    tupleQuery = relationship.relation === "can_write"
      ? tupleQuery.eq("relation", "can_write")
      : tupleQuery.in("relation", ["can_read", "can_write"]);
    const { data: tuples, error: tupleError } = await tupleQuery;
    if (tupleError || !hasActiveRelationshipTuple(tuples, issuedAt)) {
      return denyPortalAppSession(args.portalId, portalApp.blueprintReleaseId, entrypointHref, "relationship_required", tenantId, portalApp);
    }
  }

  const sessionId = await createTenantPortalSession(args.db, {
    tenantId,
    userId: args.userId,
    portalId: args.portalId,
    releaseId: portalApp.blueprintReleaseId,
    appId: portalApp.appId,
    issuedAt,
    reason: "portal_app_entry",
  });

  return {
    schema: "accelerator.tenant_portal_app_session_resolution",
    version: 1,
    allowed: true,
    deniedReason: null,
    tenantId,
    portalId: args.portalId,
    releaseId: portalApp.blueprintReleaseId,
    sessionId,
    entrypointHref,
    portalApp,
  };
}

function groupJobsByTarget(jobs: readonly AcceleratorPortalMemberAccessJobRecord[]) {
  const grouped = new Map<string, {
    targetUserId: string;
    invite: AcceleratorPortalMemberAccessJobRecord | null;
    membership: AcceleratorPortalMemberAccessJobRecord | null;
    relationshipTuple: AcceleratorPortalMemberAccessJobRecord | null;
  }>();
  for (const job of jobs) {
    const group = grouped.get(job.targetUserId) ?? {
      targetUserId: job.targetUserId,
      invite: null,
      membership: null,
      relationshipTuple: null,
    };
    if (job.jobKind === "invite") group.invite = job;
    if (job.jobKind === "membership") group.membership = job;
    if (job.jobKind === "relationship_tuple") group.relationshipTuple = job;
    grouped.set(job.targetUserId, group);
  }
  return grouped;
}

function isMemberAccessActivationProductionReady(
  jobResults: readonly TenantPortalAppMemberAccessJobActivation[],
) {
  if (jobResults.length === 0) return false;
  const byTarget = new Map<string, TenantPortalAppMemberAccessJobActivation[]>();
  for (const result of jobResults) {
    byTarget.set(result.targetUserId, [...(byTarget.get(result.targetUserId) ?? []), result]);
  }
  return [...byTarget.values()].every((results) => {
    if (results.some((result) => result.status === "failed")) return false;
    const inviteCompleted = results.some((result) => result.jobKind === "invite" && result.status === "completed");
    const membershipCompleted = results.some((result) => result.jobKind === "membership" && result.status === "completed");
    const relationshipCompleted = results.some((result) => result.jobKind === "relationship_tuple" && result.status === "completed");
    return inviteCompleted || (membershipCompleted && relationshipCompleted);
  });
}

async function activateInviteJob(args: {
  db: ActivationDb;
  portalApp: AcceleratorTenantPortalAppRuntime;
  job: AcceleratorPortalMemberAccessJobRecord;
  metadata: TenantPortalAppInvitationMetadata;
  tenantName: string;
  invitedByUserId: string | null;
  inviterEmail: string | null;
  acceptUrlBase: string;
}): Promise<TenantPortalAppMemberAccessJobActivation> {
  const email = await resolveTargetEmail(args.db, args.job.targetUserId, args.job.email);
  if (!email) {
    return jobResult(args.job, "skipped", "Target has no email; direct membership activation only.", null);
  }

  try {
    const created = await createTenantInvitation(args.db, {
      tenantId: args.portalApp.tenantId,
      tenantName: args.tenantName,
      email,
      role: "viewer",
      invitedByUserId: args.invitedByUserId,
      inviterEmail: args.inviterEmail,
      acceptUrlBase: args.acceptUrlBase,
      metadata: args.metadata,
    });
    return jobResult(args.job, "completed", null, created.invitation.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invitation failed";
    if (/pending invitation already exists/i.test(message)) {
      const pendingId = await findPendingInvitationId(args.db, args.portalApp.tenantId, email);
      return jobResult(args.job, "completed", "Reused existing pending invitation.", pendingId);
    }
    if (/already a workspace member/i.test(message)) {
      return jobResult(args.job, "skipped", "Target is already a tenant member.", null);
    }
    return jobResult(args.job, "failed", message, null);
  }
}

async function activateMembershipJob(args: {
  db: ActivationDb;
  job: AcceleratorPortalMemberAccessJobRecord;
  invitedByUserId: string | null;
  now: string;
}): Promise<TenantPortalAppMemberAccessJobActivation> {
  const userId = uuidOrNull(args.job.targetUserId);
  if (!userId) {
    return jobResult(args.job, "skipped", "Target user id is not a registered auth UUID yet.", null);
  }
  const { error } = await args.db.from("tenant_members").upsert({
    tenant_id: args.job.tenantId,
    user_id: userId,
    role: "viewer",
    invited_by: args.invitedByUserId,
    joined_at: args.now,
  });
  if (error) return jobResult(args.job, "failed", readErrorMessage(error, "Failed to upsert tenant membership"), null);
  return jobResult(args.job, "completed", null, userId);
}

async function activateRelationshipTupleJob(args: {
  db: ActivationDb;
  job: AcceleratorPortalMemberAccessJobRecord;
  metadata: TenantPortalAppInvitationMetadata;
  now: string;
}): Promise<TenantPortalAppMemberAccessJobActivation> {
  const userId = uuidOrNull(args.job.targetUserId);
  if (!userId) {
    return jobResult(args.job, "skipped", "Target user id is not a registered auth UUID yet.", null);
  }
  try {
    await upsertRelationshipTuple(args.db, {
      tenantId: args.job.tenantId,
      portalId: args.job.portalId,
      userId,
      relation: args.metadata.requiredRelationship.relation,
      objectType: args.metadata.requiredRelationship.objectType,
      objectId: args.metadata.requiredRelationship.objectId,
      source: "accelerator_portal_app_activation",
      metadata: {
        appId: args.job.appId,
        releaseId: args.job.releaseId,
        accessJobId: args.job.accessJobId,
      },
      now: args.now,
    });
    return jobResult(args.job, "completed", null, `${args.metadata.requiredRelationship.objectType}:${args.metadata.requiredRelationship.objectId}`);
  } catch (error) {
    return jobResult(args.job, "failed", error instanceof Error ? error.message : "Failed to upsert relationship tuple", null);
  }
}

async function maybeRecordJobResult(
  record: ((job: AcceleratorPortalMemberAccessJobRecord) => Promise<void> | void) | undefined,
  job: AcceleratorPortalMemberAccessJobRecord,
  result: TenantPortalAppMemberAccessJobActivation,
  completedAt: string,
) {
  if (!record) return;
  await record({
    ...job,
    status: result.status === "completed" ? "completed" : result.status === "failed" ? "failed" : job.status,
    completedAt: result.status === "completed" ? completedAt : job.completedAt,
    payload: {
      ...job.payload,
      activation: result,
    },
  });
}

async function resolveTargetEmail(db: ActivationDb, targetUserId: string, fallback: string | null) {
  if (fallback && fallback.includes("@")) return fallback.trim().toLowerCase();
  const userId = uuidOrNull(targetUserId);
  if (!userId) return null;
  const { data } = await db
    .from("profiles")
    .select("email")
    .eq("user_id", userId)
    .maybeSingle();
  const email = data && typeof (data as { email?: unknown }).email === "string"
    ? (data as { email: string }).email
    : null;
  return email && email.includes("@") ? email.trim().toLowerCase() : null;
}

async function findPendingInvitationId(db: ActivationDb, tenantId: string, email: string) {
  const { data } = await db
    .from("tenant_invitations")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("status", "pending")
    .ilike("email", email)
    .maybeSingle();
  return data && typeof (data as { id?: unknown }).id === "string" ? (data as { id: string }).id : null;
}

async function upsertRelationshipTuple(db: ActivationDb, args: {
  tenantId: string;
  portalId: string;
  userId: string;
  relation: "can_read" | "can_write";
  objectType: "portal" | "portal_object";
  objectId: string;
  source: string;
  metadata: Record<string, unknown>;
  now: string;
}) {
  const { error } = await db.from("tenant_relationship_tuples").upsert({
    tenant_id: args.tenantId,
    user_id: args.userId,
    relation: args.relation,
    object_type: args.objectType,
    object_id: args.objectId,
    portal_id: uuidOrNull(args.portalId),
    source: args.source,
    metadata_json: args.metadata,
    created_at: args.now,
  });
  if (error) {
    throw new Error(readErrorMessage(error, "Failed to upsert relationship tuple"));
  }
}

async function markAccessJobCompleted(
  db: ActivationDb,
  accessJobId: string,
  completedAt: string,
  patch: Record<string, unknown>,
) {
  const { error } = await db
    .from("accelerator_portal_member_access_jobs")
    .update({
      status: "completed",
      completed_at: completedAt,
      payload_json: {
        completion: patch,
      },
    })
    .eq("access_job_id", accessJobId);
  if (error) throw new Error(readErrorMessage(error, "Failed to mark member access job complete"));
}

async function createTenantPortalSession(db: ActivationDb, args: {
  tenantId: string;
  userId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  issuedAt: string;
  reason: string;
}) {
  const sessionId = `portal_session_${crypto.randomUUID()}`;
  const { error } = await db.from("tenant_member_sessions").insert({
    session_id: sessionId,
    tenant_id: args.tenantId,
    user_id: args.userId,
    membership_user_id: args.userId,
    access_policy_version: 1,
    relationship_model_version: ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
    risk_level: "low",
    mfa_satisfied: false,
    auth_provider: "supabase",
    issued_at: args.issuedAt,
    metadata_json: {
      appId: args.appId,
      portalId: args.portalId,
      releaseId: args.releaseId,
      reason: args.reason,
    },
  });
  if (error) throw new Error(readErrorMessage(error, "Failed to create tenant member session"));
  return sessionId;
}

function denyPortalAppSession(
  portalId: string,
  releaseId: string | null,
  entrypointHref: string,
  reason: string,
  tenantId: string | null = null,
  portalApp: AcceleratorTenantPortalAppRuntime | null = null,
): TenantPortalAppSessionResolution {
  return {
    schema: "accelerator.tenant_portal_app_session_resolution",
    version: 1,
    allowed: false,
    deniedReason: reason,
    tenantId,
    portalId,
    releaseId,
    sessionId: null,
    entrypointHref,
    portalApp,
  };
}

function readPortalAppRuntime(value: unknown): AcceleratorTenantPortalAppRuntime | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const runtime = value as Partial<AcceleratorTenantPortalAppRuntime>;
  const hierarchy = readRecord(runtime.hierarchy);
  const login = readRecord(runtime.login);
  const accessPolicy = readRecord(login?.accessPolicy);
  return runtime.schema === "accelerator.tenant_portal_app_runtime"
    && readNonEmptyString(runtime.appId)
    && readNonEmptyString(runtime.tenantId)
    && readNonEmptyString(runtime.blueprintReleaseId)
    && readNonEmptyString(hierarchy?.portalId)
    && readNonEmptyString(accessPolicy?.mode)
    ? runtime as AcceleratorTenantPortalAppRuntime
    : null;
}

function portalAppMatchesPublishedRow(
  portalApp: AcceleratorTenantPortalAppRuntime,
  row: Record<string, unknown>,
  expected: { portalId: string; releaseId: string; tenantId: string },
) {
  const rowPortalId = typeof row.portal_id === "string" ? row.portal_id : expected.portalId;
  const rowReleaseId = typeof row.blueprint_release_id === "string" ? row.blueprint_release_id : expected.releaseId;
  return portalApp.tenantId === expected.tenantId
    && portalApp.tenantId === row.tenant_id
    && portalApp.hierarchy.portalId === expected.portalId
    && portalApp.hierarchy.portalId === rowPortalId
    && portalApp.blueprintReleaseId === expected.releaseId
    && portalApp.blueprintReleaseId === rowReleaseId;
}

function selectedUserPolicyAllows(
  portalApp: AcceleratorTenantPortalAppRuntime,
  userId: string,
) {
  const policy = portalApp.login.accessPolicy;
  return policy.mode !== "selected_users" || policy.selectedUserIds.includes(userId);
}

function hasActiveRelationshipTuple(value: unknown, nowIso: string) {
  const rows = Array.isArray(value) ? value : value ? [value] : [];
  return rows.some((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return false;
    const expiresAt = (row as { expires_at?: unknown }).expires_at;
    if (expiresAt == null) return true;
    if (typeof expiresAt !== "string") return false;
    const expiryMs = Date.parse(expiresAt);
    const nowMs = Date.parse(nowIso);
    return Number.isFinite(expiryMs) && Number.isFinite(nowMs) && expiryMs > nowMs;
  });
}

function jobResult(
  job: AcceleratorPortalMemberAccessJobRecord,
  status: TenantPortalAppMemberAccessJobActivation["status"],
  reason: string | null,
  artifactId: string | null,
): TenantPortalAppMemberAccessJobActivation {
  return {
    accessJobId: job.accessJobId,
    jobKind: job.jobKind,
    targetUserId: job.targetUserId,
    status,
    reason,
    artifactId,
  };
}

function defaultAcceptUrlBase() {
  return process.env.NEXT_PUBLIC_APP_URL
    ?? process.env.APP_URL
    ?? "http://localhost:3000";
}

function uuidOrNull(value: string | null | undefined) {
  if (!value) return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

function readErrorMessage(error: unknown, fallback: string) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : fallback;
}

function readNonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
