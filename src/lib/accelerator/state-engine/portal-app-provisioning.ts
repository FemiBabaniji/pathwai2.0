import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorTenantPortalAppRuntime,
  PortalInstanceAccessPolicy,
} from "./contracts";
import {
  buildPortalInstanceAccessPolicy,
  MAX_SELECTED_PORTAL_USERS,
} from "./portal-instantiation";

export const DEFAULT_PORTAL_APP_PROVISIONING_BATCH_SIZE = 50;

export type TenantPortalAppProvisioningTarget = {
  userId: string;
  email?: string | null;
  objectId?: string | null;
  portalId?: string | null;
  sourcePayloadRef?: string | null;
};

export type TenantPortalAppProvisioningPlan = {
  schema: "accelerator.tenant_portal_app_provisioning_plan";
  version: 1;
  appId: string;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  blueprintReleaseId: string;
  targetCount: number;
  batchSize: number;
  batches: readonly TenantPortalAppProvisioningBatch[];
  fanOut: {
    strategy: "queued";
    instantiatePrimitive: "accelerator.portal.instantiate_solution";
    ingestionPrimitive: "accelerator.source.capture";
    requestPrimitive: "accelerator.request.create";
    idempotencyScope: "tenant:portal:release:user";
  };
  security: {
    accessMode: AcceleratorTenantPortalAppRuntime["login"]["accessPolicy"]["mode"];
    selectedUsersOnly: boolean;
    communitySelfServe: boolean;
    requiresRelationshipCheck: true;
    draftReadsAllowed: false;
    maxSelectedUsersPerBatch: number;
  };
};

export type TenantPortalAppProvisioningBatch = {
  batchId: string;
  order: number;
  targets: readonly TenantPortalAppProvisioningInstance[];
};

export type TenantPortalAppProvisioningInstance = {
  targetUserId: string;
  email: string | null;
  objectId: string | null;
  portalId: string;
  portalInstanceId: string;
  idempotencyKey: string;
  accessPolicy: PortalInstanceAccessPolicy;
  setupSession: {
    setupSessionId: string;
    steps: AcceleratorTenantPortalAppRuntime["memberSetup"]["steps"];
    startsAt: "login";
    completesWith: "widget_actions";
  };
  ingestion: {
    sourcePayloadRef: string | null;
    primitive: "accelerator.source.capture";
    requiresSourceEventBeforeObjectWrite: true;
  };
};

export function buildTenantPortalAppProvisioningPlan(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  targets: readonly TenantPortalAppProvisioningTarget[];
  batchSize?: number | null;
}): TenantPortalAppProvisioningPlan {
  const targets = dedupeTargets(args.targets);
  const batchSize = normalizeBatchSize(args.batchSize);
  const instances = targets.map((target) => buildProvisioningInstance(args.portalApp, target));
  const batches = chunk(instances, batchSize).map((items, index) => ({
    batchId: `portal_app_batch_${hashAcceleratorPrimitiveValue({
      appId: args.portalApp.appId,
      releaseId: args.portalApp.blueprintReleaseId,
      order: index + 1,
      targetUserIds: items.map((item) => item.targetUserId),
    }).slice(0, 24)}`,
    order: index + 1,
    targets: items,
  } satisfies TenantPortalAppProvisioningBatch));

  return {
    schema: "accelerator.tenant_portal_app_provisioning_plan",
    version: 1,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    solutionId: args.portalApp.solutionId,
    solutionSlug: args.portalApp.solutionSlug,
    blueprintReleaseId: args.portalApp.blueprintReleaseId,
    targetCount: instances.length,
    batchSize,
    batches,
    fanOut: {
      strategy: "queued",
      instantiatePrimitive: "accelerator.portal.instantiate_solution",
      ingestionPrimitive: "accelerator.source.capture",
      requestPrimitive: "accelerator.request.create",
      idempotencyScope: "tenant:portal:release:user",
    },
    security: {
      accessMode: args.portalApp.login.accessPolicy.mode,
      selectedUsersOnly: args.portalApp.login.accessPolicy.mode === "selected_users",
      communitySelfServe: args.portalApp.login.accessPolicy.mode === "tenant_members",
      requiresRelationshipCheck: true,
      draftReadsAllowed: false,
      maxSelectedUsersPerBatch: MAX_SELECTED_PORTAL_USERS,
    },
  };
}

function buildProvisioningInstance(
  portalApp: AcceleratorTenantPortalAppRuntime,
  target: Required<Pick<TenantPortalAppProvisioningTarget, "userId">> & TenantPortalAppProvisioningTarget,
): TenantPortalAppProvisioningInstance {
  const portalId = target.portalId?.trim() || buildPortalId(portalApp, target.userId);
  const accessPolicy = buildPortalInstanceAccessPolicy({
    ...portalApp.login.accessPolicy,
    createdFrom: "operator_selection",
    mode: "selected_users",
    selectedUserIds: [target.userId],
  });

  return {
    targetUserId: target.userId,
    email: target.email ?? null,
    objectId: target.objectId ?? null,
    portalId,
    portalInstanceId: buildPortalInstanceId(portalApp, portalId),
    idempotencyKey: [
      "accelerator.portal.instantiate_solution",
      portalApp.tenantId,
      portalId,
      portalApp.blueprintReleaseId,
      target.userId,
    ].join(":"),
    accessPolicy,
    setupSession: {
      setupSessionId: `portal_setup_${hashAcceleratorPrimitiveValue({
        appId: portalApp.appId,
        portalId,
        userId: target.userId,
      }).slice(0, 24)}`,
      steps: portalApp.memberSetup.steps,
      startsAt: "login",
      completesWith: "widget_actions",
    },
    ingestion: {
      sourcePayloadRef: target.sourcePayloadRef ?? null,
      primitive: portalApp.memberSetup.ingestionPrimitive,
      requiresSourceEventBeforeObjectWrite: true,
    },
  };
}

function buildPortalId(portalApp: AcceleratorTenantPortalAppRuntime, userId: string) {
  return `portal_${hashAcceleratorPrimitiveValue({
    tenantId: portalApp.tenantId,
    solutionId: portalApp.solutionId,
    releaseId: portalApp.blueprintReleaseId,
    userId,
  }).slice(0, 32)}`;
}

function buildPortalInstanceId(portalApp: AcceleratorTenantPortalAppRuntime, portalId: string) {
  return `portal_instance_${hashAcceleratorPrimitiveValue({
    tenantId: portalApp.tenantId,
    portalId,
    releaseId: portalApp.blueprintReleaseId,
  }).slice(0, 32)}`;
}

function dedupeTargets(targets: readonly TenantPortalAppProvisioningTarget[]) {
  const seen = new Set<string>();
  return targets
    .map((target) => ({ ...target, userId: target.userId.trim() }))
    .filter((target) => {
      if (!target.userId || seen.has(target.userId)) return false;
      seen.add(target.userId);
      return true;
    });
}

function normalizeBatchSize(value?: number | null) {
  if (!value || !Number.isFinite(value)) return DEFAULT_PORTAL_APP_PROVISIONING_BATCH_SIZE;
  return Math.min(Math.max(1, Math.floor(value)), MAX_SELECTED_PORTAL_USERS);
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
}
