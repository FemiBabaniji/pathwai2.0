import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID } from "@/lib/accelerator/platform/primitive-function-system";
import type { AcceleratorGeneratedAppArtifactSummary } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type GeneratedArtifactDb = Pick<SupabaseClient, "from">;

type DirectoryArtifactRow = {
  app_slug?: string | null;
  artifact_id?: string | null;
  artifact_json?: unknown;
  created_at?: string | null;
  function_id?: string | null;
  generated_at?: string | null;
  invocation_id?: string | null;
  profile_count?: number | null;
  route_path?: string | null;
  scope_managed_object_id?: string | null;
  scope_member_id?: string | null;
  scope_primitive_run_id?: string | null;
  status?: string | null;
};

type PrimitiveInvocationRow = {
  artifact_id?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
  function_id?: string | null;
  input_json?: unknown;
  invocation_id?: string | null;
  mcp_delivery_json?: unknown;
  output_json?: unknown;
  output_ref?: string | null;
  started_at?: string | null;
  status?: string | null;
};

type ParsedDirectoryArtifact = {
  appSlug: string | null;
  artifactId: string;
  artifactJson: Record<string, unknown>;
  functionId: string;
  generatedAt: string | null;
  invocationId: string;
  profileCount: number | null;
  routePath: string | null;
  scope: ArtifactScope;
  status: AcceleratorGeneratedAppArtifactSummary["artifactStatus"];
};

type ParsedPrimitiveInvocation = {
  artifactId: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  functionId: string;
  inputJson: Record<string, unknown>;
  invocationId: string;
  mcpDelivery: Record<string, unknown>;
  outputJson: Record<string, unknown>;
  outputRef: string | null;
  startedAt: string | null;
  status: AcceleratorGeneratedAppArtifactSummary["runStatus"];
};

type ArtifactScope = {
  managedObjectId: string | null;
  memberId: string | null;
  primitiveRunId: string | null;
};

export async function listSuperAdminGeneratedAppArtifacts(args: {
  db: GeneratedArtifactDb;
  limit?: number;
  tenantId: string;
  tenantSlug: string;
}): Promise<AcceleratorGeneratedAppArtifactSummary[]> {
  const limit = args.limit ?? 20;
  const queryLimit = Math.max(limit * 8, 200);
  const [artifactsResult, invocationsResult] = await Promise.all([
    args.db
      .from("accelerator_directory_app_artifacts")
      .select("artifact_id, app_slug, artifact_json, created_at, function_id, generated_at, invocation_id, profile_count, route_path, scope_managed_object_id, scope_member_id, scope_primitive_run_id, status")
      .eq("tenant_id", args.tenantId)
      .eq("tenant_slug", args.tenantSlug)
      .order("generated_at", { ascending: false })
      .limit(queryLimit),
    args.db
      .from("accelerator_primitive_function_invocations")
      .select("artifact_id, completed_at, error_message, function_id, input_json, invocation_id, mcp_delivery_json, output_json, output_ref, started_at, status")
      .eq("tenant_id", args.tenantId)
      .eq("tenant_slug", args.tenantSlug)
      .eq("function_id", ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID)
      .order("started_at", { ascending: false })
      .limit(queryLimit),
  ]);

  if (artifactsResult.error) {
    throw new Error(artifactsResult.error.message || "Failed to load generated app artifacts.");
  }
  if (invocationsResult.error) {
    throw new Error(invocationsResult.error.message || "Failed to load generated app artifact runs.");
  }

  const artifacts = readArray(artifactsResult.data)
    .map(parseDirectoryArtifact)
    .filter((artifact): artifact is ParsedDirectoryArtifact => Boolean(artifact));
  const invocations = readArray(invocationsResult.data)
    .map(parsePrimitiveInvocation)
    .filter((invocation): invocation is ParsedPrimitiveInvocation => Boolean(invocation));
  const invocationsById = new Map(invocations.map((invocation) => [invocation.invocationId, invocation]));
  const seenInvocationIds = new Set<string>();
  const rows: AcceleratorGeneratedAppArtifactSummary[] = [];

  for (const artifact of artifacts) {
    const invocation = invocationsById.get(artifact.invocationId) ?? null;
    seenInvocationIds.add(artifact.invocationId);
    rows.push(toArtifactSummary({ artifact, invocation }));
  }

  for (const invocation of invocations) {
    if (seenInvocationIds.has(invocation.invocationId)) continue;
    rows.push(toArtifactSummary({ artifact: null, invocation }));
  }

  return collapseArtifactSummaries(rows)
    .slice(0, limit);
}

function toArtifactSummary(args: {
  artifact: ParsedDirectoryArtifact | null;
  invocation: ParsedPrimitiveInvocation | null;
}): AcceleratorGeneratedAppArtifactSummary {
  const { artifact, invocation } = args;
  if (!artifact && !invocation) {
    throw new Error("Generated app artifact summary requires an artifact or invocation.");
  }
  const outputJson = invocation?.outputJson ?? {};
  const artifactJson = artifact?.artifactJson ?? readRecord(outputJson.artifact);
  const scope = mergeScope(
    artifact?.scope ?? null,
    readScope(readRecord(outputJson.scope)),
    readScope(readRecord(invocation?.inputJson)),
    readScope(readRecord(artifactJson.primitiveScope)),
  );
  const functionId = artifact?.functionId ?? invocation?.functionId ?? ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID;
  const artifactId = artifact?.artifactId ?? invocation?.artifactId ?? readString(outputJson.artifactId);
  const routePath = artifact?.routePath ?? readString(outputJson.routePath) ?? readString(artifactJson.routePath);
  const operatorRoutePath = readString(outputJson.operatorRoutePath)
    ?? readString(artifactJson.operatorRoutePath)
    ?? readOperatorRoutePathFromPages(artifactJson.pages);
  const generatedAt = artifact?.generatedAt ?? readString(artifactJson.generatedAt);
  const completedAt = invocation?.completedAt ?? null;
  const startedAt = invocation?.startedAt ?? generatedAt;
  const lastRunAt = completedAt ?? generatedAt ?? startedAt;
  const runStatus = invocation?.status ?? null;
  const artifactStatus = artifact?.status ?? null;
  const outputRef = invocation?.outputRef ?? readString(outputJson.outputRef);
  const profileCount = artifact?.profileCount ?? readNumber(outputJson.profileCount);
  const mcpToolName = readString(invocation?.mcpDelivery.toolName)
    ?? readString(invocation?.mcpDelivery.invokedToolName)
    ?? readString(readRecord(artifactJson.function).functionId);
  const errorMessage = invocation?.errorMessage ?? null;
  const displayStatus = resolveDisplayStatus({ artifactStatus, runStatus });
  return {
    appSlug: artifact?.appSlug ?? readString(outputJson.appSlug) ?? "directory",
    artifactId,
    artifactStatus,
    completedAt,
    displayStatus,
    errorMessage,
    functionId,
    generatedAt,
    invocationId: artifact?.invocationId ?? invocation?.invocationId ?? "unknown-invocation",
    lastRunAt,
    logs: buildArtifactLogs({
      artifactId,
      displayStatus,
      errorMessage,
      functionId,
      mcpToolName,
      operatorRoutePath,
      outputRef,
      routePath,
      startedAt,
      completedAt,
    }),
    mcpToolName,
    operatorRoutePath,
    outputRef,
    profileCount,
    routePath,
    runStatus,
    scope: {
      ...scope,
      label: labelScope(scope),
    },
    startedAt,
  };
}

function parseDirectoryArtifact(value: unknown): ParsedDirectoryArtifact | null {
  const row = readRecord(value) as DirectoryArtifactRow;
  const artifactId = readString(row.artifact_id);
  const functionId = readString(row.function_id);
  const invocationId = readString(row.invocation_id);
  if (!artifactId || !functionId || !invocationId) return null;
  const artifactJson = readRecord(row.artifact_json);
  return {
    appSlug: readString(row.app_slug),
    artifactId,
    artifactJson,
    functionId,
    generatedAt: readString(row.generated_at) ?? readString(row.created_at),
    invocationId,
    profileCount: readNumber(row.profile_count),
    routePath: readString(row.route_path) ?? readString(artifactJson.routePath),
    scope: readScope({
      managedObjectId: row.scope_managed_object_id,
      memberId: row.scope_member_id,
      primitiveRunId: row.scope_primitive_run_id,
    }),
    status: readArtifactStatus(row.status),
  };
}

function parsePrimitiveInvocation(value: unknown): ParsedPrimitiveInvocation | null {
  const row = readRecord(value) as PrimitiveInvocationRow;
  const invocationId = readString(row.invocation_id);
  const functionId = readString(row.function_id);
  const status = readRunStatus(row.status);
  if (!invocationId || !functionId || !status) return null;
  return {
    artifactId: readString(row.artifact_id),
    completedAt: readString(row.completed_at),
    errorMessage: readString(row.error_message),
    functionId,
    inputJson: readRecord(row.input_json),
    invocationId,
    mcpDelivery: readRecord(row.mcp_delivery_json),
    outputJson: readRecord(row.output_json),
    outputRef: readString(row.output_ref),
    startedAt: readString(row.started_at),
    status,
  };
}

function buildArtifactLogs(args: {
  artifactId: string | null;
  completedAt: string | null;
  displayStatus: AcceleratorGeneratedAppArtifactSummary["displayStatus"];
  errorMessage: string | null;
  functionId: string;
  mcpToolName: string | null;
  operatorRoutePath: string | null;
  outputRef: string | null;
  routePath: string | null;
  startedAt: string | null;
}) {
  return compactStrings([
    args.startedAt ? `started ${formatTimestamp(args.startedAt)}` : null,
    `function ${args.functionId}`,
    args.mcpToolName ? `mcp ${args.mcpToolName}` : null,
    args.completedAt ? `completed ${formatTimestamp(args.completedAt)} as ${args.displayStatus}` : null,
    args.artifactId ? `artifact ${shortId(args.artifactId)}` : null,
    args.routePath ? `route ${args.routePath}` : null,
    args.operatorRoutePath ? `operator ${args.operatorRoutePath}` : null,
    args.outputRef ? `output ${shortId(args.outputRef)}` : null,
    args.errorMessage ? `error ${args.errorMessage}` : null,
  ]);
}

function resolveDisplayStatus(args: {
  artifactStatus: AcceleratorGeneratedAppArtifactSummary["artifactStatus"];
  runStatus: AcceleratorGeneratedAppArtifactSummary["runStatus"];
}): AcceleratorGeneratedAppArtifactSummary["displayStatus"] {
  if (args.runStatus === "failed") return "failed";
  if (args.runStatus === "started") return "started";
  if (args.artifactStatus) return args.artifactStatus;
  if (args.runStatus) return args.runStatus;
  return "unknown";
}

function collapseArtifactSummaries(rows: readonly AcceleratorGeneratedAppArtifactSummary[]) {
  const grouped = new Map<string, AcceleratorGeneratedAppArtifactSummary[]>();
  for (const row of rows) {
    const key = artifactSemanticKey(row);
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  return [...grouped.values()]
    .map(collapseArtifactGroup)
    .sort((left, right) => timestampMs(right.lastRunAt) - timestampMs(left.lastRunAt));
}

function collapseArtifactGroup(rows: readonly AcceleratorGeneratedAppArtifactSummary[]) {
  const sorted = [...rows].sort((left, right) => timestampMs(right.lastRunAt) - timestampMs(left.lastRunAt));
  const [latest] = sorted;
  if (!latest) {
    throw new Error("Cannot collapse an empty artifact group.");
  }
  const olderCount = Math.max(0, sorted.length - 1);
  if (olderCount === 0) return latest;
  return {
    ...latest,
    logs: [
      `collapsed ${olderCount} older duplicate generation${olderCount === 1 ? "" : "s"}`,
      ...latest.logs,
    ],
  };
}

function artifactSemanticKey(row: AcceleratorGeneratedAppArtifactSummary) {
  const scopeIdentity = row.scope.managedObjectId
    ?? row.scope.memberId
    ?? row.scope.primitiveRunId
    ?? "tenant";
  return [
    row.functionId,
    row.appSlug ?? "app",
    scopeIdentity,
    row.routePath ?? "no-route",
  ].join("|");
}

function labelScope(scope: ArtifactScope) {
  if (scope.managedObjectId) return `member object ${shortId(scope.managedObjectId)}`;
  if (scope.memberId) return `member ${shortId(scope.memberId)}`;
  if (scope.primitiveRunId) return `primitive run ${shortId(scope.primitiveRunId)}`;
  return "tenant-wide";
}

function mergeScope(...scopes: readonly (ArtifactScope | null)[]): ArtifactScope {
  return scopes.reduce<ArtifactScope>((merged, scope) => ({
    managedObjectId: merged.managedObjectId ?? scope?.managedObjectId ?? null,
    memberId: merged.memberId ?? scope?.memberId ?? null,
    primitiveRunId: merged.primitiveRunId ?? scope?.primitiveRunId ?? null,
  }), {
    managedObjectId: null,
    memberId: null,
    primitiveRunId: null,
  });
}

function readScope(value: unknown): ArtifactScope {
  const record = readRecord(value);
  return {
    managedObjectId: readString(record.managedObjectId),
    memberId: readString(record.memberId),
    primitiveRunId: readString(record.primitiveRunId),
  };
}

function readOperatorRoutePathFromPages(value: unknown) {
  return readArray(value)
    .map(readRecord)
    .map((page) => ({ kind: readString(page.kind), path: readString(page.path) }))
    .find((page) => page.kind === "operator")?.path ?? null;
}

function readArtifactStatus(value: unknown): AcceleratorGeneratedAppArtifactSummary["artifactStatus"] {
  if (value === "generated" || value === "published" || value === "archived") return value;
  return null;
}

function readRunStatus(value: unknown): AcceleratorGeneratedAppArtifactSummary["runStatus"] {
  if (value === "started" || value === "succeeded" || value === "failed") return value;
  return null;
}

function timestampMs(value: string | null) {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function shortId(value: string) {
  const normalized = value.replace(/^accelerator_directory_app_artifact:\/\//, "");
  const parts = normalized.split("_").filter(Boolean);
  return parts.at(-1)?.slice(0, 12) ?? normalized.slice(0, 12);
}

function compactStrings(values: readonly (string | null | undefined)[]) {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
