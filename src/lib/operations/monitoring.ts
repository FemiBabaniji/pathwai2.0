import { getLogger } from "@/lib/observability/logger";

type PortalRuntimeFamily = "hospitality" | "accelerator" | "immigration";
type QueryResultRow = Record<string, unknown>;
type Awaitable<T> = PromiseLike<T>;
type InsertOptions = { count?: "planned" | "exact" | "estimated" };
type MultiQueryResult = {
  data?: QueryResultRow[] | null;
  error?: { message?: string } | null;
  count?: number | null;
};
type SingleQueryResult = {
  data?: QueryResultRow | null;
  error?: { message?: string } | null;
};

type DbClient = {
  from: (table: string) => {
    insert?: {
      <Row>(values: Row, options?: InsertOptions): Awaitable<{ error?: { message?: string } | null }>;
      <Row>(values: Row[], options?: InsertOptions): Awaitable<{ error?: { message?: string } | null }>;
    };
    select: (..._args: unknown[]) => QueryChain;
  };
};

type OperationRunDbClient = {
  from: (table: string) => {
    insert: {
      <Row>(values: Row, options?: InsertOptions): Awaitable<{ error?: { message?: string } | null }>;
      <Row>(values: Row[], options?: InsertOptions): Awaitable<{ error?: { message?: string } | null }>;
    };
  };
};

type QueryChain = Awaitable<MultiQueryResult> & {
  eq: (column: string, value: unknown) => QueryChain;
  neq: (column: string, value: unknown) => QueryChain;
  in: (column: string, values: unknown[]) => QueryChain;
  order: (column: string, options?: { ascending?: boolean }) => QueryChain;
  limit: (limit: number) => QueryChain;
  maybeSingle: () => Awaitable<SingleQueryResult>;
};

type IntegrationRow = {
  id: string;
  engagement_id: string;
  integration_type: string;
  lifecycle_state?: string | null;
  last_sync_at?: string | null;
  last_failed_sync_at?: string | null;
  last_failure_code?: string | null;
  last_failure_message?: string | null;
  readiness_reasons?: string[] | null;
  is_enabled?: boolean | null;
  settings?: Record<string, unknown> | null;
};

type QueueRow = {
  id: string;
  engagement_id: string;
  source_type: string;
  status: string;
  created_at?: string | null;
};

type JobRow = {
  id: string;
  job_type: string;
  status: string;
  error_message?: string | null;
  attempts?: number | null;
  max_attempts?: number | null;
  locked_at?: string | null;
  scheduled_for?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  payload?: Record<string, unknown> | null;
};

type WebhookRow = {
  id: string;
  integration_id?: string | null;
  provider: string;
  event_type: string;
  processed: boolean;
  received_at?: string | null;
};

type OperationRunRow = {
  operation_type: string;
  status: string;
  payload?: Record<string, unknown> | null;
  created_at?: string | null;
};

type PortalDocumentAuditRow = {
  portal_id?: string | null;
  event_kind?: string | null;
  reason?: string | null;
  resource_id?: string | null;
  metadata_json?: Record<string, unknown> | null;
  created_at?: string | null;
};

type TenantRuntimeRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  metadata?: unknown;
  settings?: unknown;
};

type MonitoringPortalSummary = {
  runtimeFamily: PortalRuntimeFamily;
  published: boolean;
  hasPendingPortalChanges: boolean;
};

type ImmigrationDocumentReplayableJob = {
  jobId: string;
  runtimeFamily: Extract<PortalRuntimeFamily, "accelerator" | "immigration">;
  portalId: string;
  fileRef: string;
  label: string | null;
  idempotencyKey: string;
  replayReason: string;
  replayOfJobId: string | null;
  errorMessage: string | null;
  attempts: number;
  maxAttempts: number;
  updatedAt: string | null;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isOlderThan(value: string | null | undefined, minutes: number) {
  if (!value) return true;
  return new Date(value).getTime() < Date.now() - minutes * 60 * 1000;
}

function formatRelativeLabel(value: string | null | undefined) {
  if (!value) return "Never";
  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60000));
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 48) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

function readWorkspaceJobEngagementId(job: JobRow) {
  if (typeof job.payload?.engagementId === "string") {
    return job.payload.engagementId;
  }

  if (typeof job.payload?.portalId === "string") {
    return job.payload.portalId;
  }

  return null;
}

function looksLikeHospitalityPortalState(value: unknown) {
  const record = asRecord(value);
  if (!record) return false;

  return record.runtimeFamily === "hospitality"
    || "publishedRevenueRoom" in record
    || "publishedRevenueRoomPresentation" in record
    || "revenueRoom" in record
    || "publishedClientRooms" in record;
}

function resolveTenantRuntimeFamily(tenant: TenantRuntimeRow | null): PortalRuntimeFamily {
  const metadata = asRecord(tenant?.metadata);
  const settings = asRecord(tenant?.settings);
  const provisioningType = readString(metadata?.provisioningType) ?? readString(settings?.provisioningType);
  const vertical = readString(metadata?.vertical) ?? readString(settings?.vertical);

  if (
    provisioningType === "immigration_workspace"
    || provisioningType === "immigration"
    || vertical === "immigration"
  ) {
    return "immigration";
  }

  if (provisioningType === "accelerator" || vertical === "accelerator") {
    return "accelerator";
  }

  return "hospitality";
}

function readFounderRuntimeFamilyFromSnapshot(snapshot: unknown) {
  const record = asRecord(snapshot);
  if (!record) return null;
  return record.runtimeFamily === "accelerator" || record.runtimeFamily === "immigration"
    ? record.runtimeFamily
    : null;
}

function resolveFounderPortalSummary(args: {
  portalState?: unknown;
  publishedRuntimeFamily?: unknown;
  publishedRuntimeJson?: unknown;
}) {
  const snapshot = asRecord(args.publishedRuntimeJson) ?? asRecord(args.portalState);
  const runtimeFamily = args.publishedRuntimeFamily === "accelerator" || args.publishedRuntimeFamily === "immigration"
    ? args.publishedRuntimeFamily
    : readFounderRuntimeFamilyFromSnapshot(snapshot);

  if (!runtimeFamily) {
    return null;
  }

  const publishedAt = readString(snapshot?.publishedAt);
  const published = Boolean(
    publishedAt
    || args.publishedRuntimeFamily === "accelerator"
    || args.publishedRuntimeFamily === "immigration"
    || asRecord(args.publishedRuntimeJson),
  );

  return {
    runtimeFamily,
    published,
    hasPendingPortalChanges: false,
  } satisfies MonitoringPortalSummary;
}

function hasHospitalityPortalDraftChanges(portalState: unknown, published: boolean) {
  const record = asRecord(portalState);
  if (!record) return false;

  const draft = asRecord(record.draft);
  const publishedSnapshot = asRecord(record.published);

  if (draft && publishedSnapshot) {
    return JSON.stringify(draft) !== JSON.stringify(publishedSnapshot);
  }

  return Boolean(draft) && !published;
}

function resolvePortalSummary(args: {
  tenantRuntimeFamily: PortalRuntimeFamily;
  engagementId: string;
  portalState?: unknown;
  publishedRuntimeFamily?: unknown;
  publishedRuntimeJson?: unknown;
  hospitalityPublishedEngagementIds?: ReadonlySet<string>;
}) {
  const founderSummary = resolveFounderPortalSummary(args);
  if (founderSummary) {
    return founderSummary;
  }

  const runtimeFamily = looksLikeHospitalityPortalState(args.portalState)
    ? "hospitality"
    : args.tenantRuntimeFamily;
  const published = args.hospitalityPublishedEngagementIds?.has(args.engagementId) ?? false;

  return {
    runtimeFamily,
    published,
    hasPendingPortalChanges: runtimeFamily === "hospitality"
      ? hasHospitalityPortalDraftChanges(args.portalState, published)
      : false,
  } satisfies MonitoringPortalSummary;
}

function readFounderDocumentFileRefPathname(fileRef: string | null | undefined) {
  const normalized = readString(fileRef);
  if (!normalized) return null;

  try {
    return new URL(normalized, "https://coarray.local").pathname;
  } catch {
    return null;
  }
}

function resolveFounderDocumentJobRuntimeFamily(payload: {
  fileRef: string | null | undefined;
  runtimeFamily?: string | null;
}) {
  if (payload.runtimeFamily === "accelerator" || payload.runtimeFamily === "immigration") {
    return payload.runtimeFamily;
  }

  const pathname = readFounderDocumentFileRefPathname(payload.fileRef);
  return pathname?.startsWith("/api/i/portal/") || pathname?.startsWith("/i/portal/")
    ? "immigration"
    : "accelerator";
}

function buildFounderDocumentReplayIdempotencyKey(args: {
  jobId: string;
  portalId: string;
  runtimeFamily: Extract<PortalRuntimeFamily, "accelerator" | "immigration">;
}) {
  return `accelerator.document-context.process:replay:${args.runtimeFamily}:${args.portalId}:${args.jobId}`;
}

const POLICY_DENIAL_REASONS = new Set([
  "retention_expired",
  "retention_missing",
  "owner_access_required",
  "sensitivity_policy_mismatch",
  "access_policy_violation",
  "quarantined",
  "scan_incomplete",
]);

function summarizeImmigrationDocumentOperations(args: {
  auditRows: PortalDocumentAuditRow[];
  jobs: JobRow[];
}) {
  const policyDenials = args.auditRows.filter((row) => (
    row.event_kind === "access_denied" && POLICY_DENIAL_REASONS.has(readString(row.reason) ?? "")
  ));
  const processingFailures = args.auditRows.filter((row) => row.event_kind === "process_failed");
  const latencyBreaches = args.auditRows.filter((row) => row.metadata_json?.budgetStatus === "breached");
  const replayableJobs = args.jobs
    .filter((job) => job.status === "dead_letter" || job.status === "failed")
    .map((job) => {
      const payload = asRecord(job.payload);
      const fileRef = readString(payload?.fileRef);
      const portalId = readString(payload?.portalId);
      if (!fileRef || !portalId) {
        return null;
      }

      const runtimeFamily = resolveFounderDocumentJobRuntimeFamily({
        fileRef,
        runtimeFamily: readString(payload?.runtimeFamily),
      });

      return {
        jobId: job.id,
        runtimeFamily,
        portalId,
        fileRef,
        label: readString(payload?.label),
        idempotencyKey: buildFounderDocumentReplayIdempotencyKey({
          jobId: job.id,
          portalId,
          runtimeFamily,
        }),
        replayReason: readString(payload?.replayReason) ?? "support_replay",
        replayOfJobId: readString(payload?.replayOfJobId),
        errorMessage: readString(job.error_message),
        attempts: typeof job.attempts === "number" ? job.attempts : 0,
        maxAttempts: typeof job.max_attempts === "number" ? job.max_attempts : 0,
        updatedAt: readString(job.updated_at),
      } satisfies ImmigrationDocumentReplayableJob;
    })
    .filter((job): job is ImmigrationDocumentReplayableJob => Boolean(job));

  return {
    summary: {
      accessDenied: args.auditRows.filter((row) => row.event_kind === "access_denied").length,
      policyDenials: policyDenials.length,
      processingFailures: processingFailures.length,
      latencyBreaches: latencyBreaches.length,
      deadLetterJobs: args.jobs.filter((job) => job.status === "dead_letter").length,
      replayableJobs: replayableJobs.length,
    },
    replayableJobs: replayableJobs.slice(0, 5),
    recentPolicyDenials: policyDenials.slice(0, 5).map((row) => ({
      portalId: readString(row.portal_id) ?? "unknown",
      resourceId: readString(row.resource_id) ?? "unknown",
      reason: readString(row.reason),
      createdAt: readString(row.created_at),
    })),
  };
}

async function listPublishedPortalEngagementIds(args: {
  db: DbClient;
  engagementIds: readonly string[];
}) {
  if (args.engagementIds.length === 0) {
    return {
      data: new Set<string>(),
      error: null,
    };
  }

  const { data, error } = await args.db
    .from("portal_instances")
    .select("engagement_id")
    .eq("status", "published")
    .in("engagement_id", [...args.engagementIds]);

  if (error) {
    return {
      data: new Set<string>(),
      error: { message: error.message || "Failed to list published portal engagements" },
    };
  }

  return {
    data: new Set(
      (data ?? [])
        .map((row) => readString((row as { engagement_id?: unknown }).engagement_id))
        .filter((engagementId): engagementId is string => Boolean(engagementId)),
    ),
    error: null,
  };
}

export async function recordOperationRun(
  db: OperationRunDbClient,
  args: {
    operationType:
      | "sync_integrations"
      | "process_jobs"
      | "check_health"
      | "process_live_deal_room"
      | "process_automation_events"
      | "process_automation_batches";
    status: "succeeded" | "failed";
    payload?: Record<string, unknown>;
  },
) {
  if (typeof db.from("operation_runs").insert !== "function") {
    return;
  }

  const { error } = await db
    .from("operation_runs")
    .insert({
      operation_type: args.operationType,
      status: args.status,
      payload: args.payload ?? {},
    });

  if (error) {
    getLogger({ component: "operations.monitoring" }).error(
      { operationType: args.operationType, error: error.message || error },
      "Failed to record operation run",
    );
  }
}

export async function buildWorkspaceOperationsReport(
  db: DbClient,
  workspaceOwnerId: string,
) {
  const { data: engagements, error: engagementError } = await db
    .from("engagements")
    .select("id, tenant_id, name, phase, updated_at, portal_state, portal_state_gated, published_runtime_family, published_runtime_json")
    .eq("owner_id", workspaceOwnerId)
    .neq("phase", "archived")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (engagementError) {
    throw new Error(engagementError.message || "Failed to load engagements");
  }

  const engagementRows = engagements ?? [];
  const engagementIds = engagementRows
    .map((row) => typeof row.id === "string" ? row.id : null)
    .filter((id): id is string => Boolean(id));
  const tenantIds = Array.from(new Set(
    engagementRows
      .map((row) => typeof row.tenant_id === "string" ? row.tenant_id : null)
      .filter((tenantId): tenantId is string => Boolean(tenantId)),
  ));
  const engagementNameById = new Map(
    engagementRows.map((row) => [String(row.id), typeof row.name === "string" ? row.name : "Untitled engagement"]),
  );

  const [
    integrationsResult,
    queueResult,
    jobsResult,
    webhookResult,
    eventsResult,
    documentAuditsResult,
    runsResult,
    tenantsResult,
    hospitalityPublishedEngagementIdsResult,
  ] = await Promise.all([
    engagementIds.length > 0
      ? db.from("engagement_integrations")
          .select("id, engagement_id, integration_type, lifecycle_state, last_sync_at, last_failed_sync_at, last_failure_code, last_failure_message, readiness_reasons, is_enabled, settings")
          .in("engagement_id", engagementIds)
          .order("updated_at", { ascending: false })
          .limit(300)
      : Promise.resolve({ data: [], error: null }),
    engagementIds.length > 0
      ? db.from("ingestion_queue")
          .select("id, engagement_id, source_type, status, created_at")
          .in("engagement_id", engagementIds)
          .order("created_at", { ascending: false })
          .limit(300)
      : Promise.resolve({ data: [], error: null }),
    db.from("background_jobs")
      .select("id, job_type, status, error_message, attempts, max_attempts, locked_at, scheduled_for, created_at, updated_at, payload")
      .order("updated_at", { ascending: false })
      .limit(300),
    db.from("webhook_events")
      .select("id, integration_id, provider, event_type, processed, received_at")
      .order("received_at", { ascending: false })
      .limit(300),
    engagementIds.length > 0
      ? db.from("engagement_events")
          .select("id, engagement_id, event_type, payload, created_at")
          .in("engagement_id", engagementIds)
          .eq("event_type", "portal_publish_failed")
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [], error: null }),
    engagementIds.length > 0
      ? db.from("portal_document_audit_events")
          .select("portal_id, event_kind, reason, resource_id, metadata_json, created_at")
          .in("portal_id", engagementIds)
          .eq("runtime_family", "immigration")
          .order("created_at", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [], error: null }),
    db.from("operation_runs")
      .select("operation_type, status, payload, created_at")
      .order("created_at", { ascending: false })
      .limit(60),
    tenantIds.length > 0
      ? db.from("tenants")
          .select("id, slug, name, metadata, settings")
          .in("id", tenantIds)
      : Promise.resolve({ data: [], error: null }),
    listPublishedPortalEngagementIds({
      db,
      engagementIds,
    }),
  ]);

  const integrations = (integrationsResult.data ?? []) as IntegrationRow[];
  const queueItems = (queueResult.data ?? []) as QueueRow[];
  const allJobs = (jobsResult.data ?? []) as JobRow[];
  const allWebhooks = (webhookResult.data ?? []) as WebhookRow[];
  const failedPublishEvents = eventsResult.data ?? [];
  const documentAudits = (documentAuditsResult.data ?? []) as PortalDocumentAuditRow[];
  const operationRuns = (runsResult.data ?? []) as OperationRunRow[];

  if (tenantsResult.error) {
    throw new Error(tenantsResult.error.message || "Failed to load tenant runtime descriptors");
  }

  if (hospitalityPublishedEngagementIdsResult.error) {
    throw new Error(hospitalityPublishedEngagementIdsResult.error.message || "Failed to load hospitality published portals");
  }

  const runtimeFamilyByTenantId = new Map<string, PortalRuntimeFamily>(
    ((tenantsResult.data ?? []) as TenantRuntimeRow[]).map((tenant) => [
      tenant.id,
      resolveTenantRuntimeFamily(tenant),
    ]),
  );
  const portalSummaryByEngagementId = new Map(
    engagementRows.map((engagement) => {
      const engagementId = String(engagement.id);
      return [
        engagementId,
        resolvePortalSummary({
          tenantRuntimeFamily: runtimeFamilyByTenantId.get(
            typeof engagement.tenant_id === "string" ? engagement.tenant_id : "",
          ) ?? "hospitality",
          engagementId,
          portalState: engagement.portal_state,
          publishedRuntimeFamily: engagement.published_runtime_family,
          publishedRuntimeJson: engagement.published_runtime_json,
          hospitalityPublishedEngagementIds: hospitalityPublishedEngagementIdsResult.data,
        }),
      ] as const;
    }),
  );

  const integrationIds = new Set(integrations.map((row) => row.id));
  const workspaceJobs = allJobs.filter((job) => {
    const engagementId = readWorkspaceJobEngagementId(job);
    return engagementId ? engagementIds.includes(engagementId) : false;
  });
  const workspaceWebhooks = allWebhooks.filter((row) => (
    typeof row.integration_id === "string" && integrationIds.has(row.integration_id)
  ));
  const immigrationDocumentJobs = workspaceJobs.filter((job) => (
    job.job_type === "accelerator.document-context.process"
    && resolveFounderDocumentJobRuntimeFamily({
      fileRef: readString(job.payload?.fileRef),
      runtimeFamily: readString(job.payload?.runtimeFamily),
    }) === "immigration"
  ));
  const immigrationDocumentOperations = summarizeImmigrationDocumentOperations({
    auditRows: documentAudits,
    jobs: immigrationDocumentJobs,
  });

  const degradedIntegrations = integrations.filter((integration) => {
    const healthStatus = typeof integration.settings?.healthStatus === "string" ? integration.settings.healthStatus : null;
    const connectionStatus = typeof integration.settings?.connectionStatus === "string" ? integration.settings.connectionStatus : null;
    return Boolean(
      integration.is_enabled
      && (
        integration.lifecycle_state === "degraded"
        || integration.last_failure_message
        || healthStatus === "unhealthy"
        || connectionStatus === "error"
      )
    );
  });

  const staleIntegrations = integrations.filter((integration) => (
    Boolean(integration.is_enabled)
    && !degradedIntegrations.find((candidate) => candidate.id === integration.id)
    && isOlderThan(integration.last_sync_at, 180)
  ));

  const stalledQueueItems = queueItems.filter((item) => (
    item.status === "pending" && isOlderThan(item.created_at, 120)
  ));
  const pendingQueueItems = queueItems.filter((item) => item.status === "pending");

  const failedJobs = workspaceJobs.filter((job) => job.status === "failed" || job.status === "dead_letter");
  const stuckJobs = workspaceJobs.filter((job) => (
    job.status === "processing" && isOlderThan(job.locked_at, 15)
  ));
  const failedWebhooks = workspaceWebhooks.filter((webhook) => (
    !webhook.processed && isOlderThan(webhook.received_at, 15)
  ));

  const unpublishedPortals = engagementRows.filter((engagement) => {
    const summary = portalSummaryByEngagementId.get(String(engagement.id));
    if (!summary) return false;
    return summary.runtimeFamily === "hospitality"
      ? summary.hasPendingPortalChanges
      : !summary.published;
  });

  const latestRunFor = (operationType: string) => operationRuns.find((row) => row.operation_type === operationType);
  const syncRun = latestRunFor("sync_integrations");
  const jobsRun = latestRunFor("process_jobs");
  const healthRun = latestRunFor("check_health");

  const monitors = [
    {
      key: "sync",
      label: "Background sync",
      status: !syncRun
        ? "blocked"
        : syncRun.status === "failed"
          ? "blocked"
          : isOlderThan(syncRun.created_at, 30)
            ? "warning"
            : "healthy",
      detail: !syncRun
        ? "No integration sync run has been recorded yet."
        : syncRun.status === "failed"
          ? `Last run failed ${formatRelativeLabel(syncRun.created_at)}.`
          : `Last run ${formatRelativeLabel(syncRun.created_at)}.`,
    },
    {
      key: "jobs",
      label: "Background jobs",
      status: failedJobs.length > 0 || stuckJobs.length > 0
        ? "blocked"
        : !jobsRun
          ? "warning"
          : jobsRun.status === "failed"
            ? "blocked"
            : isOlderThan(jobsRun.created_at, 30)
              ? "warning"
              : "healthy",
      detail: failedJobs.length > 0 || stuckJobs.length > 0
        ? `${failedJobs.length} failed, ${stuckJobs.length} stuck.`
        : !jobsRun
          ? "No job worker run has been recorded yet."
          : `Last run ${formatRelativeLabel(jobsRun.created_at)}.`,
    },
    {
      key: "health",
      label: "Connection health",
      status: degradedIntegrations.length > 0
        ? "warning"
        : !healthRun
          ? "warning"
          : healthRun.status === "failed"
            ? "blocked"
            : isOlderThan(healthRun.created_at, 120)
              ? "warning"
              : "healthy",
      detail: degradedIntegrations.length > 0
        ? `${degradedIntegrations.length} integration${degradedIntegrations.length === 1 ? "" : "s"} degraded.`
        : !healthRun
          ? "No health check run has been recorded yet."
          : `Last run ${formatRelativeLabel(healthRun.created_at)}.`,
    },
    {
      key: "documents",
      label: "Immigration documents",
      status: immigrationDocumentOperations.summary.processingFailures > 0 || immigrationDocumentOperations.summary.deadLetterJobs > 0
        ? "blocked"
        : immigrationDocumentOperations.summary.policyDenials > 0 || immigrationDocumentOperations.summary.latencyBreaches > 0
          ? "warning"
          : "healthy",
      detail: immigrationDocumentOperations.summary.processingFailures > 0 || immigrationDocumentOperations.summary.deadLetterJobs > 0
        ? `${immigrationDocumentOperations.summary.processingFailures} failed, ${immigrationDocumentOperations.summary.deadLetterJobs} dead-lettered.`
        : immigrationDocumentOperations.summary.policyDenials > 0 || immigrationDocumentOperations.summary.latencyBreaches > 0
          ? `${immigrationDocumentOperations.summary.policyDenials} denied, ${immigrationDocumentOperations.summary.latencyBreaches} over budget.`
          : "Sensitive document access and processing are within policy and latency budgets.",
    },
  ];

  const alerts = [
    ...degradedIntegrations.slice(0, 3).map((integration) => ({
      id: `integration-${integration.id}`,
      kind: "integration",
      severity: "high",
      title: `${integration.integration_type} is degraded`,
      detail: integration.last_failure_message || integration.readiness_reasons?.[0] || "The provider connection needs attention.",
      engagementId: integration.engagement_id,
      engagementName: engagementNameById.get(integration.engagement_id) || "Unknown engagement",
    })),
    ...failedJobs.slice(0, 2).map((job) => ({
      id: `job-${job.id}`,
      kind: "job",
      severity: "high",
      title: `${job.job_type} job failed`,
      detail: job.error_message || "A background job failed.",
      engagementId: typeof job.payload?.engagementId === "string" ? job.payload.engagementId : null,
      engagementName: typeof job.payload?.engagementId === "string" ? engagementNameById.get(job.payload.engagementId) || "Unknown engagement" : "Workspace job",
    })),
    ...stalledQueueItems.slice(0, 2).map((item) => ({
      id: `queue-${item.id}`,
      kind: "ingestion",
      severity: "medium",
      title: `${item.source_type} item is waiting too long`,
      detail: `Still pending ${formatRelativeLabel(item.created_at)}.`,
      engagementId: item.engagement_id,
      engagementName: engagementNameById.get(item.engagement_id) || "Unknown engagement",
    })),
    ...failedPublishEvents.slice(0, 2).map((event) => ({
      id: `portal-${String(event.id)}`,
      kind: "portal",
      severity: "high",
      title: "Portal publish failed",
      detail: typeof (event.payload as Record<string, unknown> | null)?.error === "string"
        ? String((event.payload as Record<string, unknown>).error)
        : "The last portal publish attempt failed.",
      engagementId: String(event.engagement_id),
      engagementName: engagementNameById.get(String(event.engagement_id)) || "Unknown engagement",
    })),
    ...immigrationDocumentOperations.replayableJobs.slice(0, 2).map((job) => ({
      id: `immigration-document-job-${job.jobId}`,
      kind: "document_processing",
      severity: "high",
      title: "Sensitive document processing needs replay",
      detail: job.errorMessage || "A sensitive document processing job dead-lettered.",
      engagementId: job.portalId,
      engagementName: engagementNameById.get(job.portalId) || "Unknown engagement",
    })),
    ...immigrationDocumentOperations.recentPolicyDenials.slice(0, 2).map((denial) => ({
      id: `immigration-document-denial-${denial.portalId}-${denial.resourceId}`,
      kind: "document_policy",
      severity: "medium",
      title: "Sensitive document access denied",
      detail: denial.reason || "A sensitive immigration document request was blocked by policy.",
      engagementId: denial.portalId,
      engagementName: engagementNameById.get(denial.portalId) || "Unknown engagement",
    })),
  ];

  return {
    summary: {
      degradedIntegrations: degradedIntegrations.length,
      staleIntegrations: staleIntegrations.length,
      failedJobs: failedJobs.length,
      stuckJobs: stuckJobs.length,
      pendingIngestion: pendingQueueItems.length,
      stalledIngestion: stalledQueueItems.length,
      failedWebhooks: failedWebhooks.length,
      portalPublishFailures: failedPublishEvents.length,
      unpublishedPortals: unpublishedPortals.length,
    },
    monitors,
    alerts,
    immigrationDocuments: immigrationDocumentOperations,
  };
}
