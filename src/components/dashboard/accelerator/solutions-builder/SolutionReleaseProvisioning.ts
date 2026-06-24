import type { AcceleratorWorkspaceReleaseProvisioningModel } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorSolutionEditorPayload } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type {
  PublishReleaseIntent,
  PublishReleaseProvisioningResult,
} from "./SolutionReleaseProvisioningTypes";

export type { CreatePortalResult, PublishReleaseIntent, PublishReleaseProvisioningResult } from "./SolutionReleaseProvisioningTypes";

export function buildCreatePortalRequestBody(args: {
  solution: Pick<AcceleratorSolutionEditorPayload, "connectorBindings" | "solutionDesignSessionId" | "title" | "updatedAt">;
  tenantSlug: string;
}) {
  return {
    connectorBindings: args.solution.connectorBindings,
    expectedUpdatedAt: args.solution.updatedAt,
    portalCreateIdempotencyKey: args.solution.solutionDesignSessionId,
    portalName: args.solution.title,
    tenantSlug: args.tenantSlug,
  };
}

export function buildPublishReleaseRequestBody(args: {
  communitySelfServeConfirmed?: boolean;
  confirmationPhrase: string;
  publishIntent: PublishReleaseIntent;
  solution: Pick<AcceleratorSolutionEditorPayload, "connectorBindings" | "metadata" | "portalId" | "solutionDesignSessionId" | "title" | "updatedAt">;
  selectedUserIds?: readonly string[];
  tenantSlug: string;
}) {
  return {
    ...buildPublishIntentRequestBody({
      ...args,
      createPortalIfMissing: false,
      portalIdOverride: args.publishIntent.evidence.portal.portalId,
    }),
    confirmationPhrase: args.confirmationPhrase,
    publishIntent: args.publishIntent,
  };
}

export function buildPublishIntentRequestBody(args: {
  communitySelfServeConfirmed?: boolean;
  createPortalIfMissing?: boolean;
  portalIdOverride?: string | null;
  solution: Pick<AcceleratorSolutionEditorPayload, "connectorBindings" | "metadata" | "portalId" | "solutionDesignSessionId" | "title" | "updatedAt">;
  selectedUserIds?: readonly string[];
  tenantSlug: string;
}) {
  const selectedUserIds = normalizeUserIds(args.selectedUserIds ?? readSelectedReleaseUserIds(args.solution.metadata));
  const communitySelfServe = selectedUserIds.length === 0;
  if (communitySelfServe && args.communitySelfServeConfirmed !== true) {
    throw new Error("Confirm community self-serve access before publishing without selected users.");
  }
  const portalId = args.portalIdOverride ?? args.solution.portalId;
  const shouldCreatePortal = !portalId && args.createPortalIfMissing !== false;
  return {
    accessMode: communitySelfServe ? "community_self_serve" : "selected_users",
    ...(communitySelfServe ? { communitySelfServeConfirmed: true } : {}),
    connectorBindings: args.solution.connectorBindings,
    ...(shouldCreatePortal
      ? {
          createPortal: true,
          expectedUpdatedAt: args.solution.updatedAt,
          portalCreateIdempotencyKey: args.solution.solutionDesignSessionId,
        }
      : {}),
    ...(selectedUserIds.length > 0 ? { selectedUserIds } : {}),
    portalName: args.solution.title,
    ...(portalId ? { portalId } : {}),
    tenantSlug: args.tenantSlug,
  };
}

export function readSelectedReleaseUserIds(metadata: Record<string, unknown>) {
  const source = readNestedStringList(metadata, ["memberAccess", "selectedUserIds"])
    ?? readNestedStringList(metadata, ["release", "selectedUserIds"])
    ?? readNestedStringList(metadata, ["selectedUserIds"]);
  return normalizeUserIds(source ?? []);
}

function normalizeUserIds(userIds: readonly string[]) {
  return [...new Set(userIds.map((value) => value.trim()).filter(Boolean))];
}

function readNestedStringList(root: Record<string, unknown>, path: readonly string[]) {
  let value: unknown = root;
  for (const key of path) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    value = (value as Record<string, unknown>)[key];
  }
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : null;
}

export function readProvisioningResult(
  payload: Partial<PublishReleaseProvisioningResult>,
): PublishReleaseProvisioningResult | null {
  if (typeof payload.generatedAppUrl !== "string") return null;
  if (!payload.temporal || typeof payload.temporal.workflowId !== "string") return null;
  return {
    generatedAppUrl: payload.generatedAppUrl,
    generatedAppHref: typeof payload.generatedAppHref === "string" ? payload.generatedAppHref : payload.generatedAppUrl,
    tenantPortal: readTenantPortal(payload.tenantPortal),
    portalInstance: readPortalInstance(payload.portalInstance),
    portalApp: readPortalApp(payload.portalApp),
    temporal: payload.temporal,
    dataSources: Array.isArray(payload.dataSources) ? payload.dataSources : [],
    packageArtifact: payload.packageArtifact ?? null,
    memberAccess: payload.memberAccess ?? null,
    sharedWidgetSync: payload.sharedWidgetSync ?? null,
    negationAudit: payload.negationAudit ?? null,
  };
}

export function buildReleaseProvisioningModelFromResult(
  result: PublishReleaseProvisioningResult,
): AcceleratorWorkspaceReleaseProvisioningModel {
  const tenantPortalLabel = result.tenantPortal
    ? `${result.tenantPortal.name ?? result.tenantPortal.portalId} · ${result.tenantPortal.phase ?? "phase unknown"} · ${result.tenantPortal.url ?? "no public slug"}`
    : fallbackTenantPortalLabel(result);
  const portalInstanceLabel = result.portalInstance
    ? `${result.portalInstance.portalId} · ${result.portalInstance.runtimeState} · ${memberTargetLabel(result.portalInstance.selectedUserCount)}`
    : "missing";
  const portalAppLabel = result.portalApp
    ? `${result.portalApp.appId} · ${memberTargetLabel(result.portalApp.selectedUserCount)} · setup=${result.portalApp.setupPrimitive ?? "missing"} · ingest=${result.portalApp.ingestionPrimitive ?? "missing"}`
    : "missing";
  const artifactLabel = result.packageArtifact
    ? `${result.packageArtifact.storageStatus} via ${result.packageArtifact.storageProvider} · ${result.packageArtifact.objectStoreKey}`
    : "missing";
  const memberAccessLabel = result.memberAccess
    ? `${result.memberAccess.productionReady ? "ready" : "degraded"} · ${result.memberAccess.membershipCount} memberships · ${result.memberAccess.relationshipTupleCount} relationships · ${result.memberAccess.failedCount} failed`
    : "missing";
  const syncLabel = result.sharedWidgetSync?.persistedCounts
    ? `${result.sharedWidgetSync.status} · ${result.sharedWidgetSync.persistedCounts.sharedWidgetSyncJobs} jobs · ${result.sharedWidgetSync.result?.queuedWidgetCount ?? 0} widgets`
    : result.sharedWidgetSync?.status ?? "missing";
  const dataSourceLabel = result.dataSources.length > 0
    ? result.dataSources.map((source) => `${source.displayName || source.sourceKind}: ${source.connectionState}, widgets=${source.widgetRequirementCount}`).join(" · ")
    : "missing";

  return {
    appUrl: result.generatedAppUrl,
    eyebrow: "Generated app",
    facts: [
      { label: "App URL", value: result.generatedAppUrl },
      { label: "Tenant portal", value: tenantPortalLabel },
      { label: "Portal instance", value: portalInstanceLabel },
      { label: "Portal app", value: portalAppLabel },
      { label: "Temporal workflow", value: result.temporal.workflowId },
      { label: "Temporal run", value: result.temporal.runId ?? "completed without run id" },
      { label: "Temporal start", value: temporalStartLabel(result) },
      { label: "Data sources", value: dataSourceLabel },
      { label: "Package artifact", value: artifactLabel },
      { label: "Artifact URI", value: result.packageArtifact?.objectStoreUri ?? "missing" },
      { label: "Archive SHA", value: result.packageArtifact?.archiveSha256 ?? "missing" },
      { label: "Member access", value: memberAccessLabel },
      { label: "Member access jobs", value: memberAccessJobLabel(result) },
      { label: "Sync status", value: syncLabel },
      { label: "Widget sync jobs", value: syncJobLabel(result) },
      { label: "Negation audit", value: auditLabel(result) },
    ],
    linkLabel: "Open app",
    title: "Temporal provisioning completed",
  };
}

function temporalStartLabel(result: PublishReleaseProvisioningResult) {
  if (result.temporal.attached) return "attached to existing execution";
  if (result.temporal.started) return "started new execution";
  return "not reported";
}

function memberAccessJobLabel(result: PublishReleaseProvisioningResult) {
  const jobs = result.memberAccess?.jobResults ?? [];
  if (jobs.length === 0 && result.portalApp?.selectedUserCount === 0 && result.memberAccess?.productionReady) {
    return "community self-serve · member records are created when each member signs in";
  }
  if (jobs.length === 0) return "missing per-member results";
  const completed = jobs.filter((job) => job.status === "completed").length;
  const failed = jobs.filter((job) => job.status === "failed").length;
  const targets = new Set(jobs.map((job) => job.targetUserId).filter(Boolean));
  const kinds = new Set(jobs.map((job) => job.jobKind).filter(Boolean));
  return `${targets.size} members · ${completed}/${jobs.length} completed · ${failed} failed · ${[...kinds].join(", ")}`;
}

function memberTargetLabel(selectedUserCount: number) {
  return selectedUserCount > 0 ? `${selectedUserCount} selected users` : "community self-serve";
}

function syncJobLabel(result: PublishReleaseProvisioningResult) {
  const jobs = result.sharedWidgetSync?.jobs ?? [];
  if (!Array.isArray(jobs)) {
    const jobSummary = readRecord(jobs);
    const count = typeof jobSummary?.count === "number" ? jobSummary.count : 0;
    return count === 0 ? "none required" : `${count} jobs recorded`;
  }
  if (jobs.length === 0) return result.sharedWidgetSync?.status === "none" ? "none required" : "missing per-widget jobs";
  const records = jobs.map(readRecord).filter((job): job is Record<string, unknown> => Boolean(job));
  const pending = records.filter((job) => readString(job.status) === "pending").length;
  const completed = records.filter((job) => readString(job.status) === "completed").length;
  const widgets = new Set(records.map((job) => readString(job.widgetId)).filter(Boolean));
  return `${widgets.size} widgets · ${pending} pending · ${completed} completed`;
}

function auditLabel(result: PublishReleaseProvisioningResult) {
  if (!result.negationAudit) return "missing";
  return `${result.negationAudit.productionReady ? "production ready" : "blocked"} · ${result.negationAudit.blockingWeaknesses.length} findings`;
}

function fallbackTenantPortalLabel(result: Pick<PublishReleaseProvisioningResult, "generatedAppUrl" | "portalInstance">) {
  if (result.portalInstance?.portalId) {
    return `${result.portalInstance.portalId} · generated app · ${result.generatedAppUrl}`;
  }
  const portalId = readPortalIdFromGeneratedAppUrl(result.generatedAppUrl);
  return portalId ? `${portalId} · generated app · ${result.generatedAppUrl}` : "missing";
}

function readPortalIdFromGeneratedAppUrl(value: string) {
  try {
    const url = new URL(value);
    const [, app, portal, portalId] = url.pathname.split("/");
    return app === "app" && portal === "portal" && portalId ? portalId : null;
  } catch {
    return null;
  }
}

function readTenantPortal(value: unknown): PublishReleaseProvisioningResult["tenantPortal"] {
  const record = readRecord(value);
  const portalId = readString(record?.portalId);
  if (!record || !portalId) return null;
  return {
    portalId,
    name: readString(record.name),
    slug: readString(record.slug),
    phase: readString(record.phase),
    url: readString(record.url),
  };
}

function readPortalInstance(value: unknown): PublishReleaseProvisioningResult["portalInstance"] {
  const record = readRecord(value);
  const portalInstanceId = readString(record?.portalInstanceId);
  const portalId = readString(record?.portalId);
  const runtimeState = readString(record?.runtimeState);
  const blueprintReleaseId = readString(record?.blueprintReleaseId);
  if (!portalInstanceId || !portalId || !runtimeState || !blueprintReleaseId) return null;
  return {
    portalInstanceId,
    portalId,
    runtimeState,
    blueprintReleaseId,
    selectedUserCount: readNumber(record?.selectedUserCount) ?? 0,
  };
}

function readPortalApp(value: unknown): PublishReleaseProvisioningResult["portalApp"] {
  const record = readRecord(value);
  const appId = readString(record?.appId);
  const blueprintReleaseId = readString(record?.blueprintReleaseId);
  if (!record || !appId || !blueprintReleaseId) return null;
  const login = readRecord(record.login);
  const memberSetup = readRecord(record.memberSetup);
  return {
    appId,
    blueprintReleaseId,
    selectedUserCount: readNumber(login?.selectedUserCount) ?? 0,
    setupPrimitive: readString(memberSetup?.portalSetupPrimitive),
    ingestionPrimitive: readString(memberSetup?.ingestionPrimitive),
  };
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
