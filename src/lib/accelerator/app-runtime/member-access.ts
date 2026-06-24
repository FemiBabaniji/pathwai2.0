import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorTenantPortalAppRuntime,
  TenantPortalAppProvisioningTarget,
} from "@/lib/accelerator/state-engine";

export type TenantPortalAppMemberAccessPlan = {
  schema: "accelerator.tenant_portal_app_member_access_plan";
  version: 1;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  accessMode: AcceleratorTenantPortalAppRuntime["login"]["accessPolicy"]["mode"];
  targetCount: number;
  inviteJobs: readonly TenantPortalAppInviteJob[];
  membershipJobs: readonly TenantPortalAppMembershipJob[];
  relationshipTuples: readonly TenantPortalAppRelationshipTuple[];
  sessionPolicy: {
    loginSurface: "member_portal";
    startsAt: "login";
    requiresRelationshipCheck: true;
  };
  durability: {
    backingStore: "tenant_invitations_members_relationship_tuples";
    productionReady: true;
    requiredFix: string | null;
  };
};

export type TenantPortalAppInviteJob = {
  inviteJobId: string;
  targetUserId: string;
  email: string | null;
  idempotencyKey: string;
  status: "pending";
};

export type TenantPortalAppMembershipJob = {
  membershipJobId: string;
  targetUserId: string;
  tenantId: string;
  portalId: string;
  role: "member";
  status: "pending";
};

export type TenantPortalAppRelationshipTuple = {
  tupleId: string;
  subject: string;
  relation: "can_read" | "can_write";
  object: string;
};

export function buildTenantPortalAppMemberAccessPlan(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  targets?: readonly TenantPortalAppProvisioningTarget[] | null;
}): TenantPortalAppMemberAccessPlan {
  const targets = normalizeTargets(args);
  const inviteJobs = targets.map((target) => buildInviteJob(args.portalApp, target));
  const membershipJobs = targets.map((target) => buildMembershipJob(args.portalApp, target));
  const relationshipTuples = targets.map((target) => buildRelationshipTuple(args.portalApp, target));

  return {
    schema: "accelerator.tenant_portal_app_member_access_plan",
    version: 1,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    accessMode: args.portalApp.login.accessPolicy.mode,
    targetCount: targets.length,
    inviteJobs,
    membershipJobs,
    relationshipTuples,
    sessionPolicy: {
      loginSurface: "member_portal",
      startsAt: "login",
      requiresRelationshipCheck: true,
    },
    durability: {
      backingStore: "tenant_invitations_members_relationship_tuples",
      productionReady: true,
      requiredFix: null,
    },
  };
}

function normalizeTargets(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  targets?: readonly TenantPortalAppProvisioningTarget[] | null;
}) {
  const explicitTargets = args.targets?.length
    ? args.targets
    : args.portalApp.login.accessPolicy.selectedUserIds.map((userId) => ({ userId }));
  const seen = new Set<string>();
  return explicitTargets
    .map((target) => ({ ...target, userId: target.userId.trim() }))
    .filter((target) => {
      if (!target.userId || seen.has(target.userId)) return false;
      seen.add(target.userId);
      return true;
    });
}

function buildInviteJob(
  portalApp: AcceleratorTenantPortalAppRuntime,
  target: TenantPortalAppProvisioningTarget,
): TenantPortalAppInviteJob {
  const idempotencyKey = [
    "accelerator.portal.member_invite",
    portalApp.tenantId,
    portalApp.hierarchy.portalId,
    portalApp.blueprintReleaseId,
    target.userId,
  ].join(":");
  return {
    inviteJobId: `member_invite_${hashAcceleratorPrimitiveValue(idempotencyKey).slice(0, 24)}`,
    targetUserId: target.userId,
    email: target.email ?? null,
    idempotencyKey,
    status: "pending",
  };
}

function buildMembershipJob(
  portalApp: AcceleratorTenantPortalAppRuntime,
  target: TenantPortalAppProvisioningTarget,
): TenantPortalAppMembershipJob {
  return {
    membershipJobId: `member_membership_${hashAcceleratorPrimitiveValue({
      appId: portalApp.appId,
      tenantId: portalApp.tenantId,
      userId: target.userId,
    }).slice(0, 24)}`,
    targetUserId: target.userId,
    tenantId: portalApp.tenantId,
    portalId: portalApp.hierarchy.portalId,
    role: "member",
    status: "pending",
  };
}

function buildRelationshipTuple(
  portalApp: AcceleratorTenantPortalAppRuntime,
  target: TenantPortalAppProvisioningTarget,
): TenantPortalAppRelationshipTuple {
  const relation = portalApp.login.accessPolicy.requiredRelationship.relation;
  const object = `${portalApp.login.accessPolicy.requiredRelationship.objectType}:${portalApp.hierarchy.portalId}`;
  return {
    tupleId: `relationship_tuple_${hashAcceleratorPrimitiveValue({
      object,
      relation,
      userId: target.userId,
    }).slice(0, 24)}`,
    subject: `user:${target.userId}`,
    relation,
    object,
  };
}
