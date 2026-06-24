import type { SupabaseClient } from "@supabase/supabase-js";
import {
  hashAcceleratorPrimitiveValue,
  stableAcceleratorStringify,
} from "@/lib/accelerator/primitives";
import { normalizeAcceleratorDirectoryLinks } from "@/lib/accelerator/network-directory/link-kinds";
import type { AcceleratorNetworkDirectoryLink } from "@/lib/accelerator/network-directory/types";
import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import {
  buildSuperAdminSolutionPortalPreviewHref,
} from "@/lib/accelerator/workspace-pages/solutions-routes";

export const ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID = "accelerator.directory_app.generate";
export const ACCELERATOR_DIRECTORY_APP_GENERATOR_ADAPTER = "accelerator.directory_app.generator.v1";
export const ACCELERATOR_MEMBER_OBJECTS_MATERIALIZE_FUNCTION_ID = "accelerator.member_objects.materialize";
export const ACCELERATOR_MEMBER_OBJECTS_MATERIALIZER_ADAPTER = "accelerator.member_objects.materializer.v1";
const DIRECTORY_PORTAL_PREVIEW_WIDGET_IDS = ["founder_snapshot", "documents", "open_to", "latest_activity"];

type PrimitiveFunctionDb = Pick<SupabaseClient, "from" | "rpc">;

export type AcceleratorPrimitiveFunctionTenant = {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
};

export type AcceleratorPrimitiveFunctionDefinition = {
  description: string;
  displayName: string;
  executionMode: "sync" | "temporal";
  functionFamily: string;
  functionId: string;
  functionSlug: string;
  inputSchema: Record<string, unknown>;
  mcpDelivery: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  requiredCapabilities: readonly string[];
  runtimeAdapter: string;
  status: "draft" | "active" | "deprecated";
  updatedAt: string | null;
};

export type AcceleratorTenantPrimitiveFunctionBinding = {
  bindingId: string;
  connectedAt: string | null;
  functionId: string;
  runtimeConfig: Record<string, unknown>;
  status: "connected" | "disabled";
  tenantId: string;
  tenantSlug: string;
  updatedAt: string | null;
};

export type AcceleratorPrimitiveFunctionInvocation = {
  artifactId: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  functionId: string;
  invocationId: string;
  mcpDelivery: Record<string, unknown>;
  outputJson: Record<string, unknown>;
  outputRef: string | null;
  operatorRoutePath: string | null;
  profileCount: number | null;
  routePath: string | null;
  startedAt: string | null;
  status: "started" | "succeeded" | "failed";
  tenantId: string;
  tenantSlug: string;
  temporalWorkflowId: string | null;
};

export type AcceleratorPrimitiveFunctionCatalog = {
  bindings: readonly AcceleratorTenantPrimitiveFunctionBinding[];
  functions: readonly AcceleratorPrimitiveFunctionDefinition[];
  generatedAt: string;
  invocations: readonly AcceleratorPrimitiveFunctionInvocation[];
};

export type AcceleratorDirectoryAppProfile = {
  company: string | null;
  headline: string | null;
  links: readonly AcceleratorNetworkDirectoryLink[];
  location: string | null;
  managedObjectId: string;
  memberId: string | null;
  name: string | null;
  objectClass: string;
  openTo: readonly string[];
  portalBuilderPreview: {
    href: string;
    previewObjectId: string;
    scope: "super_admin_portal_builder_preview";
    solutionId: string;
    solutionSlug: string;
  } | null;
  role: string | null;
  sourceRefs: readonly unknown[];
  stage: string | null;
  state: string | null;
  tags: readonly string[];
  updatedAt: string | null;
};

type DirectoryPortalBuilderContext = {
  solutionId: string;
  solutionSlug: string;
};

export type AcceleratorDirectoryAppArtifact = {
  dataSource: {
    managedObjectRowsRead: number;
    table: "accelerator_managed_objects";
    tenantIdentifiers: readonly string[];
  };
  function: {
    functionId: string;
    runtimeAdapter: string;
  };
  generatedAt: string;
  pages: readonly {
    kind?: "directory" | "operator";
    path: string;
    title: string;
  }[];
  portalBuilder: {
    previewScope: "super_admin_portal_builder_preview";
    solutionId: string;
    solutionSlug: string;
  };
  primitiveScope?: AcceleratorPrimitiveFunctionExecutionScope;
  profiles: readonly AcceleratorDirectoryAppProfile[];
  operatorRoutePath: string;
  routePath: string;
  schema: "accelerator.directory_app.artifact";
  tenant: AcceleratorPrimitiveFunctionTenant;
  version: 1;
};

export type AcceleratorPrimitiveFunctionExecutionResult = {
  artifact?: AcceleratorDirectoryAppArtifact;
  artifactId?: string;
  bindingId: string;
  functionId: string;
  invocationId: string;
  managedObjectId?: string | null;
  managedObjectCount?: number;
  managedObjectIds?: readonly string[];
  memberId?: string | null;
  mcpDelivery: Record<string, unknown>;
  operatorRoutePath?: string;
  outputRef: string;
  primitiveRunId?: string | null;
  profileCount?: number;
  routePath?: string;
  scope?: AcceleratorPrimitiveFunctionExecutionScope;
  schema: "accelerator.primitive_function.execution_result";
  status: "succeeded";
  tenantId: string;
  tenantSlug: string;
  temporalWorkflowId?: string | null;
  version: 1;
};

export type AcceleratorPrimitiveFunctionExecutionScope = {
  managedObjectId: string | null;
  memberId: string | null;
  primitiveRunId: string | null;
  requestedSurface: "mcp" | "operator" | "server";
  toolName: string | null;
};

type AcceleratorPrimitiveFunctionExecutionIds = {
  bindingId: string;
  generatedAt: string;
  idempotencyKey: string;
  invocationId: string;
};

export async function listAcceleratorPrimitiveFunctionCatalog(args: {
  db: Pick<SupabaseClient, "from">;
  functionId?: string | null;
  generatedAt?: string | null;
  selectedTenant: AcceleratorPrimitiveFunctionTenant;
}): Promise<AcceleratorPrimitiveFunctionCatalog> {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const functionId = args.functionId?.trim() || null;
  let functionQuery = args.db
    .from("accelerator_primitive_functions")
    .select("function_id, function_slug, display_name, description, function_family, runtime_adapter, execution_mode, status, input_schema_json, output_schema_json, mcp_delivery_json, required_capabilities_json, updated_at")
    .neq("status", "deprecated");
  if (functionId) {
    functionQuery = functionQuery.eq("function_id", functionId);
  }
  let bindingQuery = args.db
    .from("accelerator_tenant_primitive_function_bindings")
    .select("binding_id, tenant_id, tenant_slug, function_id, status, runtime_config_json, connected_at, updated_at")
    .eq("tenant_id", args.selectedTenant.tenantId)
    .eq("tenant_slug", args.selectedTenant.tenantSlug);
  if (functionId) {
    bindingQuery = bindingQuery.eq("function_id", functionId);
  }
  let invocationQuery = args.db
    .from("accelerator_primitive_function_invocations")
    .select("invocation_id, tenant_id, tenant_slug, function_id, status, output_json, output_ref, artifact_id, mcp_delivery_json, started_at, completed_at, error_message, temporal_workflow_id")
    .eq("tenant_id", args.selectedTenant.tenantId)
    .eq("tenant_slug", args.selectedTenant.tenantSlug);
  if (functionId) {
    invocationQuery = invocationQuery.eq("function_id", functionId);
  }
  const [functionsResult, bindingsResult, invocationsResult] = await Promise.all([
    functionQuery
      .order("function_family", { ascending: true })
      .order("display_name", { ascending: true }),
    bindingQuery.order("updated_at", { ascending: false }),
    invocationQuery
      .order("started_at", { ascending: false })
      .limit(60),
  ]);

  if (functionsResult.error) throw new Error(functionsResult.error.message || "Failed to load primitive functions.");
  if (bindingsResult.error) throw new Error(bindingsResult.error.message || "Failed to load tenant primitive function bindings.");
  if (invocationsResult.error) throw new Error(invocationsResult.error.message || "Failed to load primitive function invocations.");

  return {
    bindings: parseArray(bindingsResult.data, parsePrimitiveFunctionBinding),
    functions: parseArray(functionsResult.data, parsePrimitiveFunctionDefinition),
    generatedAt,
    invocations: parseArray(invocationsResult.data, parsePrimitiveFunctionInvocation),
  };
}

export async function executeAcceleratorPrimitiveFunction(args: {
  actorId: string | null;
  appSlug?: string | null;
  db: PrimitiveFunctionDb;
  functionId: string;
  generatedAt?: string | null;
  idempotencyKey?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  temporalWorkflowId?: string | null;
  tenant: AcceleratorPrimitiveFunctionTenant;
  toolName?: string | null;
}): Promise<AcceleratorPrimitiveFunctionExecutionResult> {
  const scope = buildPrimitiveFunctionExecutionScope(args);
  const functionDefinition = await readActivePrimitiveFunction(args.db, args.functionId);
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const appSlug = functionDefinition.runtimeAdapter === ACCELERATOR_DIRECTORY_APP_GENERATOR_ADAPTER
    ? normalizeSlug(args.appSlug) ?? "directory"
    : null;
  const executionIds = buildPrimitiveFunctionExecutionIds({
    appSlug,
    functionDefinition,
    generatedAt,
    idempotencyKey: args.idempotencyKey,
    scope,
    tenant: args.tenant,
  });
  try {
    if (functionDefinition.runtimeAdapter === ACCELERATOR_DIRECTORY_APP_GENERATOR_ADAPTER) {
      return await executeDirectoryAppGenerator({
        actorId: args.actorId,
        appSlug: appSlug ?? "directory",
        db: args.db,
        executionIds,
        functionDefinition,
        scope,
        tenant: args.tenant,
        temporalWorkflowId: args.temporalWorkflowId,
      });
    }
    if (functionDefinition.runtimeAdapter === ACCELERATOR_MEMBER_OBJECTS_MATERIALIZER_ADAPTER) {
      return await executeMemberObjectMaterializer({
        actorId: args.actorId,
        db: args.db,
        executionIds,
        functionDefinition,
        scope,
        tenant: args.tenant,
        temporalWorkflowId: args.temporalWorkflowId,
      });
    }
    throw new Error(`Primitive function ${args.functionId} uses unsupported runtime adapter ${functionDefinition.runtimeAdapter}.`);
  } catch (error) {
    try {
      await recordPrimitiveFunctionFailure({
        actorId: args.actorId,
        appSlug,
        db: args.db,
        error,
        executionIds,
        functionDefinition,
        scope,
        tenant: args.tenant,
        temporalWorkflowId: args.temporalWorkflowId,
      });
    } catch (recordError) {
      const message = error instanceof Error ? error.message : "Primitive function execution failed.";
      const recordMessage = recordError instanceof Error ? recordError.message : "failed to persist primitive function failure.";
      throw new Error(`${message} Also failed to persist primitive function failure: ${recordMessage}`);
    }
    throw error;
  }
}

export async function resolveAcceleratorPrimitiveTenantByIdentifier(args: {
  db: Pick<SupabaseClient, "from">;
  tenantIdentifier: string;
}): Promise<AcceleratorPrimitiveFunctionTenant> {
  const identifier = args.tenantIdentifier.trim();
  if (!identifier) throw new Error("Primitive function tenant identifier is required.");

  const row = looksLikeUuid(identifier)
    ? await readTenantRow(args.db, "id", identifier)
    : await readTenantRow(args.db, "slug", identifier);
  const fallbackRow = row ?? (looksLikeUuid(identifier)
    ? await readTenantRow(args.db, "slug", identifier)
    : await readTenantRow(args.db, "id", identifier));

  const tenant = parseTenantRow(fallbackRow);
  if (!tenant) {
    throw new Error(`No accelerator tenant was found for ${identifier}.`);
  }
  return tenant;
}

function buildPrimitiveFunctionExecutionScope(args: {
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  toolName?: string | null;
}): AcceleratorPrimitiveFunctionExecutionScope {
  return {
    managedObjectId: readString(args.managedObjectId),
    memberId: readString(args.memberId),
    primitiveRunId: readString(args.primitiveRunId),
    requestedSurface: args.toolName ? "mcp" : "server",
    toolName: readString(args.toolName),
  };
}

function buildScopeInputJson(scope: AcceleratorPrimitiveFunctionExecutionScope) {
  return {
    managedObjectId: scope.managedObjectId,
    memberId: scope.memberId,
    primitiveRunId: scope.primitiveRunId,
    requestedSurface: scope.requestedSurface,
    toolName: scope.toolName,
  };
}

function buildPrimitiveFunctionExecutionIds(args: {
  appSlug: string | null;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  generatedAt: string;
  idempotencyKey?: string | null;
  scope: AcceleratorPrimitiveFunctionExecutionScope;
  tenant: AcceleratorPrimitiveFunctionTenant;
}): AcceleratorPrimitiveFunctionExecutionIds {
  const idempotencyKey = args.idempotencyKey?.trim() || hashAcceleratorPrimitiveValue({
    schema: "accelerator.primitive_function.idempotency_key",
    version: 1,
    appSlug: args.appSlug,
    functionId: args.functionDefinition.functionId,
    managedObjectId: args.scope.managedObjectId,
    memberId: args.scope.memberId,
    primitiveRunId: args.scope.primitiveRunId,
    tenantId: args.tenant.tenantId,
  });
  const bindingId = buildStableId("primitive_fn_binding", {
    functionId: args.functionDefinition.functionId,
    tenantId: args.tenant.tenantId,
  });
  return {
    bindingId,
    generatedAt: args.generatedAt,
    idempotencyKey,
    invocationId: buildStableId("primitive_fn_invocation", {
      functionId: args.functionDefinition.functionId,
      idempotencyKey,
      tenantId: args.tenant.tenantId,
    }),
  };
}

function compactStrings(values: readonly (string | null | undefined)[]) {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

async function executeDirectoryAppGenerator(args: {
  actorId: string | null;
  appSlug: string;
  db: PrimitiveFunctionDb;
  executionIds: AcceleratorPrimitiveFunctionExecutionIds;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  scope: AcceleratorPrimitiveFunctionExecutionScope;
  tenant: AcceleratorPrimitiveFunctionTenant;
  temporalWorkflowId?: string | null;
}): Promise<AcceleratorPrimitiveFunctionExecutionResult> {
  const generatedAt = args.executionIds.generatedAt;
  const appSlug = args.appSlug;
  const portalBuilderContext = await ensureDirectoryPortalBuilderContext({
    actorId: args.actorId,
    appSlug,
    db: args.db,
    generatedAt,
    tenant: args.tenant,
  });
  const managedObjects = await loadDirectoryManagedObjects(args.db, args.tenant, args.scope);
  const profiles = managedObjects
    .map((row) => toDirectoryProfile(row, {
      portalBuilderContext,
      tenant: args.tenant,
    }))
    .filter((profile): profile is AcceleratorDirectoryAppProfile => Boolean(profile));
  const routePath = `/${args.tenant.tenantSlug}/${appSlug}`;
  const operatorRoutePath = `/${args.tenant.tenantSlug}/operator`;
  const artifact: AcceleratorDirectoryAppArtifact = {
    dataSource: {
      managedObjectRowsRead: managedObjects.length,
      table: "accelerator_managed_objects",
      tenantIdentifiers: compactStrings([args.tenant.tenantId, args.scope.memberId, args.scope.managedObjectId]),
    },
    function: {
      functionId: args.functionDefinition.functionId,
      runtimeAdapter: args.functionDefinition.runtimeAdapter,
    },
    generatedAt,
    pages: [{
      kind: "directory",
      path: routePath,
      title: `${args.tenant.tenantName} directory`,
    }, {
      kind: "operator",
      path: operatorRoutePath,
      title: `${args.tenant.tenantName} operator workspace`,
    }],
    portalBuilder: {
      previewScope: "super_admin_portal_builder_preview",
      solutionId: portalBuilderContext.solutionId,
      solutionSlug: portalBuilderContext.solutionSlug,
    },
    primitiveScope: args.scope,
    operatorRoutePath,
    profiles,
    routePath,
    schema: "accelerator.directory_app.artifact",
    tenant: args.tenant,
    version: 1,
  };
  const inputJson = {
    schema: "accelerator.primitive_function.input",
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
    appSlug,
    functionId: args.functionDefinition.functionId,
    ...buildScopeInputJson(args.scope),
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
  };
  const inputHash = hashAcceleratorPrimitiveValue(inputJson);
  const outputJson = {
    artifact,
    artifactId: buildStableId("directory_app_artifact", {
      appSlug,
      functionId: args.functionDefinition.functionId,
      managedObjectId: args.scope.managedObjectId,
      memberId: args.scope.memberId,
      primitiveRunId: args.scope.primitiveRunId,
      tenantId: args.tenant.tenantId,
    }),
    operatorRoutePath,
    profileCount: profiles.length,
    routePath,
    scope: args.scope,
    temporalWorkflowId: readString(args.temporalWorkflowId),
  };
  const outputHash = hashAcceleratorPrimitiveValue(outputJson);
  const bindingId = args.executionIds.bindingId;
  const idempotencyKey = args.executionIds.idempotencyKey;
  const invocationId = args.executionIds.invocationId;
  const artifactId = readString(outputJson.artifactId) ?? buildStableId("directory_app_artifact", invocationId);
  const outputRef = `accelerator_directory_app_artifact://${artifactId}`;
  const mcpDelivery = {
    ...args.functionDefinition.mcpDelivery,
    artifactId,
    functionId: args.functionDefinition.functionId,
    outputRef,
    operatorRoutePath,
    routePath,
    schema: "accelerator.primitive_function.mcp_delivery",
    structuredResult: "accelerator.primitive_function.execution_result",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    toolName: args.scope.toolName ?? "execute_primitive_function",
    invokedToolName: args.scope.toolName,
    scope: args.scope,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };

  const { data, error } = await args.db.rpc("record_accelerator_directory_app_generation", {
    p_actor_id: args.actorId,
    p_app_slug: appSlug,
    p_artifact_id: artifactId,
    p_artifact_json: artifact,
    p_binding_id: bindingId,
    p_executed_at: generatedAt,
    p_function_id: args.functionDefinition.functionId,
    p_idempotency_key: idempotencyKey,
    p_input_hash: inputHash,
    p_input_json: inputJson,
    p_invocation_id: invocationId,
    p_mcp_delivery_json: mcpDelivery,
    p_output_hash: outputHash,
    p_output_json: {
      artifactId,
      operatorRoutePath,
      outputRef,
      profileCount: profiles.length,
      routePath,
      schema: "accelerator.primitive_function.execution_result",
      scope: args.scope,
      status: "succeeded",
      tenantId: args.tenant.tenantId,
      tenantSlug: args.tenant.tenantSlug,
      temporalWorkflowId: readString(args.temporalWorkflowId),
      version: 1,
    },
    p_output_ref: outputRef,
    p_profile_count: profiles.length,
    p_route_path: routePath,
    p_runtime_config_json: {
      appSlug,
      operatorRoutePath,
      portalBuilderSolutionId: portalBuilderContext.solutionId,
      portalBuilderSolutionSlug: portalBuilderContext.solutionSlug,
      routePath,
      runtimeAdapter: args.functionDefinition.runtimeAdapter,
      scope: args.scope,
      sourceTable: "accelerator_managed_objects",
      temporalWorkflowId: readString(args.temporalWorkflowId),
    },
    p_tenant_id: args.tenant.tenantId,
    p_tenant_slug: args.tenant.tenantSlug,
  });
  if (error) throw new Error(error.message || "Failed to record directory app primitive function execution.");
  await attachPrimitiveInvocationTemporalWorkflowId({
    db: args.db,
    invocationId,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    tenant: args.tenant,
  });

  const recorded = readRecord(data);
  return {
    artifact,
    artifactId: readString(recorded.artifactId) ?? artifactId,
    bindingId: readString(recorded.bindingId) ?? bindingId,
    functionId: args.functionDefinition.functionId,
    invocationId: readString(recorded.invocationId) ?? invocationId,
    managedObjectId: args.scope.managedObjectId,
    memberId: args.scope.memberId,
    mcpDelivery,
    operatorRoutePath,
    outputRef: readString(recorded.outputRef) ?? outputRef,
    primitiveRunId: args.scope.primitiveRunId,
    profileCount: readNumber(recorded.profileCount) ?? profiles.length,
    routePath: readString(recorded.routePath) ?? routePath,
    scope: args.scope,
    schema: "accelerator.primitive_function.execution_result",
    status: "succeeded",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };
}

async function executeMemberObjectMaterializer(args: {
  actorId: string | null;
  db: PrimitiveFunctionDb;
  executionIds: AcceleratorPrimitiveFunctionExecutionIds;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  scope: AcceleratorPrimitiveFunctionExecutionScope;
  tenant: AcceleratorPrimitiveFunctionTenant;
  temporalWorkflowId?: string | null;
}): Promise<AcceleratorPrimitiveFunctionExecutionResult> {
  const generatedAt = args.executionIds.generatedAt;
  const { loadTenantPortfolioIndex } = await import("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index");
  const index = await loadTenantPortfolioIndex({
    db: args.db as SupabaseClient,
    requireRawDataPack: false,
    skipAcceleratorValidation: true,
    skipSlowRuntimeBackfill: true,
    tenant: {
      hostname: `${args.tenant.tenantSlug}.coarray.com`,
      id: args.tenant.tenantId,
      isPrimary: true,
      name: args.tenant.tenantName,
      ownerUserId: null,
      slug: args.tenant.tenantSlug,
      status: "active",
      domainKind: "subdomain",
      metadata: { vertical: "accelerator" },
    },
    tenantSlug: args.tenant.tenantSlug,
  });
  if (!index) throw new Error(`Tenant portfolio index was not found for ${args.tenant.tenantSlug}.`);

  const managedObjectRows = index.records.map((record) => buildManagedObjectRowFromPortfolioRecord({
    generatedAt,
    record,
    tenant: args.tenant,
  })).filter((row) => managedObjectRowMatchesScope(row, args.scope));
  if ((args.scope.managedObjectId || args.scope.memberId) && managedObjectRows.length === 0) {
    throw new Error("Primitive function MCP scope did not match a tenant portfolio member.");
  }
  if (managedObjectRows.length > 0) {
    const { error } = await args.db
      .from("accelerator_managed_objects")
      .upsert(managedObjectRows, { onConflict: "managed_object_id" });
    if (error) throw new Error(error.message || "Failed to materialize tenant member managed objects.");
  }

  const managedObjectIds = managedObjectRows.map((row) => row.managed_object_id as string);
  const inputJson = {
    schema: "accelerator.primitive_function.input",
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
    functionId: args.functionDefinition.functionId,
    ...buildScopeInputJson(args.scope),
    source: "tenant_portfolio_index",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
  };
  const outputJson = {
    managedObjectCount: managedObjectRows.length,
    managedObjectIds,
    outputRef: `accelerator_managed_object_batch://${args.tenant.tenantId}/${hashAcceleratorPrimitiveValue(managedObjectIds).slice(0, 24)}`,
    schema: "accelerator.primitive_function.execution_result",
    scope: args.scope,
    status: "succeeded",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };
  const bindingId = args.executionIds.bindingId;
  const idempotencyKey = args.executionIds.idempotencyKey;
  const invocationId = args.executionIds.invocationId;
  const mcpDelivery = {
    ...args.functionDefinition.mcpDelivery,
    functionId: args.functionDefinition.functionId,
    outputRef: outputJson.outputRef,
    schema: "accelerator.primitive_function.mcp_delivery",
    structuredResult: "accelerator.primitive_function.execution_result",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    toolName: args.scope.toolName ?? "execute_primitive_function",
    invokedToolName: args.scope.toolName,
    scope: args.scope,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };

  await upsertPrimitiveFunctionBinding({
    actorId: args.actorId,
    bindingId,
    db: args.db,
    functionDefinition: args.functionDefinition,
    generatedAt,
    runtimeConfig: {
      materializedCount: managedObjectRows.length,
      runtimeAdapter: args.functionDefinition.runtimeAdapter,
      scope: args.scope,
      source: "tenant_portfolio_index",
      temporalWorkflowId: readString(args.temporalWorkflowId),
    },
    tenant: args.tenant,
  });
  await upsertPrimitiveFunctionInvocation({
    actorId: args.actorId,
    bindingId,
    db: args.db,
    functionDefinition: args.functionDefinition,
    generatedAt,
    idempotencyKey,
    inputJson,
    invocationId,
    mcpDelivery,
    outputJson,
    outputRef: outputJson.outputRef,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    tenant: args.tenant,
  });

  return {
    bindingId,
    functionId: args.functionDefinition.functionId,
    invocationId,
    managedObjectId: args.scope.managedObjectId,
    managedObjectCount: managedObjectRows.length,
    managedObjectIds,
    memberId: args.scope.memberId,
    mcpDelivery,
    outputRef: outputJson.outputRef,
    primitiveRunId: args.scope.primitiveRunId,
    scope: args.scope,
    schema: "accelerator.primitive_function.execution_result",
    status: "succeeded",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };
}

async function ensureDirectoryPortalBuilderContext(args: {
  actorId: string | null;
  appSlug: string;
  db: PrimitiveFunctionDb;
  generatedAt: string;
  tenant: AcceleratorPrimitiveFunctionTenant;
}): Promise<DirectoryPortalBuilderContext> {
  const { buildClientPortalSolutionDraft } = await import("@/lib/accelerator/solutions/client-portal/draft-builder");
  const {
    listClientPortalSolutionDrafts,
    saveClientPortalSolutionDraft,
  } = await import("@/lib/accelerator/solutions/client-portal/repository");
  const db = args.db as SupabaseClient;
  const drafts = await listClientPortalSolutionDrafts({
    db,
    tenantId: args.tenant.tenantId,
  });
  const existingDraft = drafts.find((draft) => draft.objectClass === "member")
    ?? drafts.find((draft) => draft.objectClass.includes("member"))
    ?? drafts[0]
    ?? null;
  if (existingDraft) {
    if (
      existingDraft.blueprint.blockInstances.length === 0
      && existingDraft.metadata.createdByPrimitiveFunction === ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID
    ) {
      const repairedDraft = buildClientPortalSolutionDraft({
        actorUserId: args.actorId,
        generatedAt: args.generatedAt,
        metadata: existingDraft.metadata,
        objectClass: "member",
        selectedWidgetIds: DIRECTORY_PORTAL_PREVIEW_WIDGET_IDS,
        solutionSlug: existingDraft.solutionSlug,
        solutionType: "member_portal",
        sourceKinds: ["manual"],
        tenantId: args.tenant.tenantId,
        title: existingDraft.title,
      });
      const savedDraft = await saveClientPortalSolutionDraft({
        actorUserId: args.actorId,
        db,
        draft: repairedDraft,
      });
      return {
        solutionId: savedDraft.solutionId,
        solutionSlug: savedDraft.solutionSlug,
      };
    }
    return {
      solutionId: existingDraft.solutionId,
      solutionSlug: existingDraft.solutionSlug,
    };
  }

  const draft = buildClientPortalSolutionDraft({
    actorUserId: args.actorId,
    generatedAt: args.generatedAt,
    metadata: {
      createdByPrimitiveFunction: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      createdForAppSlug: args.appSlug,
      managedObjectSourceTable: "accelerator_managed_objects",
    },
    objectClass: "member",
    selectedWidgetIds: DIRECTORY_PORTAL_PREVIEW_WIDGET_IDS,
    solutionSlug: `${args.appSlug}-portal-builder-preview`,
    solutionType: "member_portal",
    sourceKinds: ["manual"],
    tenantId: args.tenant.tenantId,
    title: `${args.tenant.tenantName} directory portal`,
  });
  const savedDraft = await saveClientPortalSolutionDraft({
    actorUserId: args.actorId,
    db,
    draft,
  });
  return {
    solutionId: savedDraft.solutionId,
    solutionSlug: savedDraft.solutionSlug,
  };
}

async function readActivePrimitiveFunction(
  db: Pick<SupabaseClient, "from">,
  functionId: string,
) {
  const { data, error } = await db
    .from("accelerator_primitive_functions")
    .select("function_id, function_slug, display_name, description, function_family, runtime_adapter, execution_mode, status, input_schema_json, output_schema_json, mcp_delivery_json, required_capabilities_json, updated_at")
    .eq("function_id", functionId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load primitive function.");
  const definition = parsePrimitiveFunctionDefinition(data);
  if (!definition) throw new Error(`Primitive function ${functionId} was not found.`);
  if (definition.status !== "active") {
    throw new Error(`Primitive function ${functionId} is not active.`);
  }
  return definition;
}

async function upsertPrimitiveFunctionBinding(args: {
  actorId: string | null;
  bindingId: string;
  db: Pick<SupabaseClient, "from">;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  generatedAt: string;
  runtimeConfig: Record<string, unknown>;
  tenant: AcceleratorPrimitiveFunctionTenant;
}) {
  const { error } = await args.db
    .from("accelerator_tenant_primitive_function_bindings")
    .upsert({
      binding_id: args.bindingId,
      connected_at: args.generatedAt,
      connected_by_actor_id: args.actorId,
      function_id: args.functionDefinition.functionId,
      runtime_config_json: args.runtimeConfig,
      status: "connected",
      tenant_id: args.tenant.tenantId,
      tenant_slug: args.tenant.tenantSlug,
      updated_at: args.generatedAt,
    }, { onConflict: "tenant_id,function_id" });
  if (error) throw new Error(error.message || "Failed to persist tenant primitive function binding.");
}

async function upsertPrimitiveFunctionInvocation(args: {
  actorId: string | null;
  bindingId: string;
  db: Pick<SupabaseClient, "from">;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  generatedAt: string;
  idempotencyKey: string;
  inputJson: Record<string, unknown>;
  invocationId: string;
  mcpDelivery: Record<string, unknown>;
  outputJson: Record<string, unknown>;
  outputRef: string;
  temporalWorkflowId?: string | null;
  tenant: AcceleratorPrimitiveFunctionTenant;
}) {
  const { error } = await args.db
    .from("accelerator_primitive_function_invocations")
    .upsert({
      actor_id: args.actorId,
      binding_id: args.bindingId,
      completed_at: args.generatedAt,
      created_at: args.generatedAt,
      function_id: args.functionDefinition.functionId,
      idempotency_key: args.idempotencyKey,
      input_hash: hashAcceleratorPrimitiveValue(args.inputJson),
      input_json: args.inputJson,
      invocation_id: args.invocationId,
      mcp_delivery_json: args.mcpDelivery,
      output_hash: hashAcceleratorPrimitiveValue(args.outputJson),
      output_json: args.outputJson,
      output_ref: args.outputRef,
      started_at: args.generatedAt,
      status: "succeeded",
      tenant_id: args.tenant.tenantId,
      tenant_slug: args.tenant.tenantSlug,
      temporal_workflow_id: args.temporalWorkflowId ?? null,
      updated_at: args.generatedAt,
    }, { onConflict: "invocation_id" });
  if (error) throw new Error(error.message || "Failed to persist primitive function invocation.");
}

async function attachPrimitiveInvocationTemporalWorkflowId(args: {
  db: Pick<SupabaseClient, "from">;
  invocationId: string;
  temporalWorkflowId: string | null;
  tenant: AcceleratorPrimitiveFunctionTenant;
}) {
  if (!args.temporalWorkflowId) return;
  const { error } = await args.db
    .from("accelerator_primitive_function_invocations")
    .update({ temporal_workflow_id: args.temporalWorkflowId })
    .eq("tenant_id", args.tenant.tenantId)
    .eq("tenant_slug", args.tenant.tenantSlug)
    .eq("invocation_id", args.invocationId);
  if (error) throw new Error(error.message || "Failed to attach Temporal workflow id to primitive function invocation.");
}

async function recordPrimitiveFunctionFailure(args: {
  actorId: string | null;
  appSlug: string | null;
  db: Pick<SupabaseClient, "from">;
  error: unknown;
  executionIds: AcceleratorPrimitiveFunctionExecutionIds;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  scope: AcceleratorPrimitiveFunctionExecutionScope;
  tenant: AcceleratorPrimitiveFunctionTenant;
  temporalWorkflowId?: string | null;
}) {
  const errorMessage = args.error instanceof Error ? args.error.message : "Primitive function execution failed.";
  const failurePayload = buildPrimitiveFunctionFailurePayload({ ...args, errorMessage });

  await upsertPrimitiveFunctionBinding({
    actorId: args.actorId,
    bindingId: args.executionIds.bindingId,
    db: args.db,
    functionDefinition: args.functionDefinition,
    generatedAt: args.executionIds.generatedAt,
    runtimeConfig: {
      appSlug: args.appSlug,
      errorMessage,
      lastFailureAt: args.executionIds.generatedAt,
      runtimeAdapter: args.functionDefinition.runtimeAdapter,
      scope: args.scope,
      temporalWorkflowId: readString(args.temporalWorkflowId),
    },
    tenant: args.tenant,
  });

  const { error } = await args.db
    .from("accelerator_primitive_function_invocations")
    .upsert(buildPrimitiveFunctionFailureInvocationRow({
      actorId: args.actorId,
      errorMessage,
      executionIds: args.executionIds,
      failurePayload,
      functionDefinition: args.functionDefinition,
      temporalWorkflowId: readString(args.temporalWorkflowId),
      tenant: args.tenant,
    }), { onConflict: "invocation_id" });
  if (error) throw new Error(`${errorMessage} Also failed to persist primitive function failure: ${error.message}`);
}

function buildPrimitiveFunctionFailurePayload(args: {
  appSlug: string | null;
  errorMessage: string;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  scope: AcceleratorPrimitiveFunctionExecutionScope;
  tenant: AcceleratorPrimitiveFunctionTenant;
  temporalWorkflowId?: string | null;
}) {
  const inputJson = {
    schema: "accelerator.primitive_function.input",
    version: 1,
    appSlug: args.appSlug,
    functionId: args.functionDefinition.functionId,
    ...buildScopeInputJson(args.scope),
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    temporalWorkflowId: readString(args.temporalWorkflowId),
  };
  const outputJson = {
    schema: "accelerator.primitive_function.execution_result",
    version: 1,
    errorMessage: args.errorMessage,
    functionId: args.functionDefinition.functionId,
    scope: args.scope,
    status: "failed",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    temporalWorkflowId: readString(args.temporalWorkflowId),
  };
  const mcpDelivery = {
    ...args.functionDefinition.mcpDelivery,
    errorMessage: args.errorMessage,
    functionId: args.functionDefinition.functionId,
    schema: "accelerator.primitive_function.mcp_delivery",
    structuredResult: "accelerator.primitive_function.execution_result",
    tenantId: args.tenant.tenantId,
    tenantSlug: args.tenant.tenantSlug,
    toolName: args.scope.toolName ?? readString(args.functionDefinition.mcpDelivery.toolName) ?? "execute_primitive_function",
    invokedToolName: args.scope.toolName,
    scope: args.scope,
    temporalWorkflowId: readString(args.temporalWorkflowId),
    version: 1,
  };
  return { inputJson, mcpDelivery, outputJson };
}

function buildPrimitiveFunctionFailureInvocationRow(args: {
  actorId: string | null;
  errorMessage: string;
  executionIds: AcceleratorPrimitiveFunctionExecutionIds;
  failurePayload: ReturnType<typeof buildPrimitiveFunctionFailurePayload>;
  functionDefinition: AcceleratorPrimitiveFunctionDefinition;
  temporalWorkflowId?: string | null;
  tenant: AcceleratorPrimitiveFunctionTenant;
}) {
  return {
    actor_id: args.actorId,
    artifact_id: null,
    binding_id: args.executionIds.bindingId,
    completed_at: args.executionIds.generatedAt,
    created_at: args.executionIds.generatedAt,
    error_message: args.errorMessage,
    function_id: args.functionDefinition.functionId,
    idempotency_key: args.executionIds.idempotencyKey,
    input_hash: hashAcceleratorPrimitiveValue(args.failurePayload.inputJson),
    input_json: args.failurePayload.inputJson,
    invocation_id: args.executionIds.invocationId,
    mcp_delivery_json: args.failurePayload.mcpDelivery,
    output_hash: hashAcceleratorPrimitiveValue(args.failurePayload.outputJson),
    output_json: args.failurePayload.outputJson,
    output_ref: null,
    started_at: args.executionIds.generatedAt,
    status: "failed",
    tenant_id: args.tenant.tenantId,
    tenant_slug: args.tenant.tenantSlug,
    temporal_workflow_id: args.temporalWorkflowId ?? null,
    updated_at: args.executionIds.generatedAt,
  };
}

async function loadDirectoryManagedObjects(
  db: Pick<SupabaseClient, "from">,
  tenant: AcceleratorPrimitiveFunctionTenant,
  scope?: AcceleratorPrimitiveFunctionExecutionScope,
) {
  let query = db
    .from("accelerator_managed_objects")
    .select("managed_object_id, member_id, object_class, current_state, canonical_fields_json, derived_fields_json, source_refs_json, updated_at")
    .eq("tenant_id", tenant.tenantId)
    .order("updated_at", { ascending: false });
  if (scope?.managedObjectId) {
    query = query.eq("managed_object_id", scope.managedObjectId);
  }
  if (scope?.memberId) {
    query = query.eq("member_id", scope.memberId);
  }
  const { data, error } = await query.limit(scope?.managedObjectId || scope?.memberId ? 1 : 500);
  if (error) throw new Error(error.message || "Failed to load tenant managed objects for directory app generation.");
  const rows = (Array.isArray(data) ? data : []).filter(isDirectoryManagedObject).map(readRecord);
  if ((scope?.managedObjectId || scope?.memberId) && rows.length === 0) {
    throw new Error("Primitive function MCP scope did not match a tenant managed object.");
  }
  return rows;
}

async function readTenantRow(db: Pick<SupabaseClient, "from">, column: "id" | "slug", value: string) {
  const { data, error } = await db
    .from("tenants")
    .select("id, slug, name, status, metadata, settings")
    .eq(column, value)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to resolve primitive function tenant.");
  return data;
}

function parsePrimitiveFunctionDefinition(value: unknown): AcceleratorPrimitiveFunctionDefinition | null {
  const row = readRecord(value);
  const functionId = readString(row.function_id);
  const functionSlug = readString(row.function_slug);
  const displayName = readString(row.display_name);
  const description = readString(row.description);
  const functionFamily = readString(row.function_family);
  const runtimeAdapter = readString(row.runtime_adapter);
  const executionMode = readExecutionMode(row.execution_mode);
  const status = readFunctionStatus(row.status);
  if (!functionId || !functionSlug || !displayName || !description || !functionFamily || !runtimeAdapter || !executionMode || !status) {
    return null;
  }
  return {
    description,
    displayName,
    executionMode,
    functionFamily,
    functionId,
    functionSlug,
    inputSchema: readRecord(row.input_schema_json),
    mcpDelivery: readRecord(row.mcp_delivery_json),
    outputSchema: readRecord(row.output_schema_json),
    requiredCapabilities: readStringArray(row.required_capabilities_json),
    runtimeAdapter,
    status,
    updatedAt: readString(row.updated_at),
  };
}

function parsePrimitiveFunctionBinding(value: unknown): AcceleratorTenantPrimitiveFunctionBinding | null {
  const row = readRecord(value);
  const bindingId = readString(row.binding_id);
  const functionId = readString(row.function_id);
  const tenantId = readString(row.tenant_id);
  const tenantSlug = readString(row.tenant_slug);
  const status = readBindingStatus(row.status);
  if (!bindingId || !functionId || !tenantId || !tenantSlug || !status) return null;
  return {
    bindingId,
    connectedAt: readString(row.connected_at),
    functionId,
    runtimeConfig: readRecord(row.runtime_config_json),
    status,
    tenantId,
    tenantSlug,
    updatedAt: readString(row.updated_at),
  };
}

function parsePrimitiveFunctionInvocation(value: unknown): AcceleratorPrimitiveFunctionInvocation | null {
  const row = readRecord(value);
  const invocationId = readString(row.invocation_id);
  const functionId = readString(row.function_id);
  const tenantId = readString(row.tenant_id);
  const tenantSlug = readString(row.tenant_slug);
  const status = readInvocationStatus(row.status);
  if (!invocationId || !functionId || !tenantId || !tenantSlug || !status) return null;
  const outputJson = readRecord(row.output_json);
  return {
    artifactId: readString(row.artifact_id),
    completedAt: readString(row.completed_at),
    errorMessage: readString(row.error_message),
    functionId,
    invocationId,
    mcpDelivery: readRecord(row.mcp_delivery_json),
    outputJson,
    outputRef: readString(row.output_ref),
    operatorRoutePath: readString(outputJson.operatorRoutePath),
    profileCount: readNumber(outputJson.profileCount),
    routePath: readString(outputJson.routePath),
    startedAt: readString(row.started_at),
    status,
    tenantId,
    tenantSlug,
    temporalWorkflowId: readString(row.temporal_workflow_id),
  };
}

function parseTenantRow(value: unknown): AcceleratorPrimitiveFunctionTenant | null {
  const row = readRecord(value);
  const tenantId = readString(row.id);
  const tenantSlug = readString(row.slug);
  if (!tenantId || !tenantSlug) return null;
  const metadata = readRecord(row.metadata);
  const settings = readRecord(row.settings);
  if (row.status === "suspended" || row.status === "archived") return null;
  if (metadata.vertical !== "accelerator" && settings.vertical !== "accelerator") return null;
  return {
    tenantId,
    tenantName: readString(row.name) ?? tenantSlug,
    tenantSlug,
  };
}

function buildManagedObjectRowFromPortfolioRecord(args: {
  generatedAt: string;
  record: TenantPortfolioIndexRecord;
  tenant: AcceleratorPrimitiveFunctionTenant;
}) {
  const managedObjectId = buildStableId("managed_object", {
    portalId: args.record.portalId,
    tenantId: args.tenant.tenantId,
  });
  const memberId = args.record.portalId || managedObjectId;
  return {
    allowed_actions_json: ["generate_directory_app"],
    archetype_id: "accelerator.member.v1",
    canonical_fields_json: {
      cohort: args.record.cohort,
      company_name: args.record.startupName,
      founder_email: args.record.founderEmail,
      founder_name: args.record.founderName,
      headline: args.record.headline,
      industries: args.record.industries,
      links: args.record.links,
      location: args.record.founderLocation,
      open_to: args.record.openTo,
      role: args.record.founderRole,
      stage: args.record.stage,
      startup_name: args.record.startupName,
      support_areas: args.record.supportAreas,
    },
    cohort_id: args.record.cohort,
    current_state: "directory_ready",
    derived_fields_json: {
      current_tools: args.record.currentTools,
      expertise_offered: args.record.expertiseOffered,
      goals: args.record.goals,
      growth_areas: args.record.growthAreas,
      mentor_expertise: args.record.mentorExpertise,
      peer_topics: args.record.peerTopics,
      qualities_sought: args.record.qualitiesSought,
      readiness_label: args.record.readinessLabel,
      readiness_score: args.record.readinessScore,
      strengths: args.record.strengths,
      tags: uniqueStrings([
        ...args.record.industries,
        ...args.record.openTo,
        ...args.record.supportAreas,
        ...args.record.expertiseOffered,
      ]),
    },
    lifecycle_version: 1,
    managed_object_id: managedObjectId,
    member_id: memberId,
    missing_fields_json: [],
    object_class: "founder/member",
    policy_gates_json: [],
    questionnaire_refs_json: [],
    review_required: false,
    source_refs_json: [{
      portalId: args.record.portalId,
      portalSlug: args.record.portalSlug,
      source: "tenant_portfolio_index",
    }],
    tenant_id: args.tenant.tenantId,
    tenant_uuid: args.tenant.tenantId,
    updated_at: args.generatedAt,
  };
}

function managedObjectRowMatchesScope(
  row: Record<string, unknown>,
  scope: AcceleratorPrimitiveFunctionExecutionScope,
) {
  if (scope.managedObjectId && row.managed_object_id !== scope.managedObjectId) return false;
  if (scope.memberId && row.member_id !== scope.memberId) return false;
  return true;
}

function toDirectoryProfile(
  row: Record<string, unknown>,
  args: {
    portalBuilderContext: DirectoryPortalBuilderContext;
    tenant: AcceleratorPrimitiveFunctionTenant;
  },
): AcceleratorDirectoryAppProfile | null {
  const managedObjectId = readString(row.managed_object_id);
  const objectClass = readString(row.object_class);
  if (!managedObjectId || !objectClass) return null;
  const canonicalFields = readRecord(row.canonical_fields_json);
  const derivedFields = readRecord(row.derived_fields_json);
  const fields = [canonicalFields, derivedFields];
  const portalBuilderPreviewHref = buildSuperAdminSolutionPortalPreviewHref({
    previewObjectId: managedObjectId,
    solutionSlug: args.portalBuilderContext.solutionSlug,
    tenantSlug: args.tenant.tenantSlug,
  });
  return {
    company: firstStringField(fields, ["company_name", "company.name", "company", "startup_name", "organization"]),
    headline: firstStringField(fields, ["headline", "summary", "ai_summary", "description", "bio"]),
    links: firstLinkArrayField(fields, ["links", "social_links", "identity.socials", "socialHandles", "social_handles"]),
    location: firstStringField(fields, ["location", "city", "hq_location"]),
    managedObjectId,
    memberId: readString(row.member_id),
    name: firstStringField(fields, ["name", "founder_name", "subject.name", "full_name", "display_name"]),
    objectClass,
    openTo: firstStringArrayField(fields, ["open_to", "openTo", "interest_areas"]),
    portalBuilderPreview: {
      href: portalBuilderPreviewHref,
      previewObjectId: managedObjectId,
      scope: "super_admin_portal_builder_preview",
      solutionId: args.portalBuilderContext.solutionId,
      solutionSlug: args.portalBuilderContext.solutionSlug,
    },
    role: firstStringField(fields, ["role", "title", "founder_role", "subject.role"]),
    sourceRefs: readUnknownArray(row.source_refs_json).slice(0, 12),
    stage: firstStringField(fields, ["stage", "company_stage", "funding_stage", "cohort"]),
    state: readString(row.current_state),
    tags: firstStringArrayField(fields, ["tags", "keywords", "segments"]),
    updatedAt: readString(row.updated_at),
  };
}

function isDirectoryManagedObject(value: unknown) {
  const row = readRecord(value);
  const objectClass = readString(row.object_class)?.toLowerCase() ?? "";
  return objectClass.includes("member")
    || objectClass.includes("founder")
    || objectClass.includes("client")
    || objectClass.includes("person");
}

function firstStringField(records: readonly Record<string, unknown>[], paths: readonly string[]) {
  for (const record of records) {
    for (const path of paths) {
      const value = readPath(record, path);
      if (typeof value === "string" && value.trim().length > 0) return value.trim();
      if (typeof value === "number" && Number.isFinite(value)) return String(value);
    }
  }
  return null;
}

function firstStringArrayField(records: readonly Record<string, unknown>[], paths: readonly string[]) {
  for (const record of records) {
    for (const path of paths) {
      const values = readStringArray(readPath(record, path));
      if (values.length > 0) return values;
    }
  }
  return [];
}

function firstLinkArrayField(records: readonly Record<string, unknown>[], paths: readonly string[]) {
  for (const record of records) {
    for (const path of paths) {
      const links = normalizeAcceleratorDirectoryLinks(readUnknownArray(readPath(record, path)));
      if (links.length > 0) return links;
    }
  }
  return [];
}

function readPath(record: Record<string, unknown>, path: string) {
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split(".").reduce<unknown>((cursor, segment) => {
    if (!cursor || typeof cursor !== "object" || Array.isArray(cursor)) return undefined;
    return (cursor as Record<string, unknown>)[segment];
  }, record);
}

function buildStableId(prefix: string, value: unknown) {
  return `${prefix}_${hashAcceleratorPrimitiveValue(value).slice(0, 40)}`;
}

function normalizeSlug(value?: string | null) {
  if (typeof value !== "string") return null;
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || null;
}

function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function parseArray<T>(value: unknown, parse: (entry: unknown) => T | null): T[] {
  return Array.isArray(value)
    ? value.map(parse).filter((entry): entry is T => Boolean(entry))
    : [];
}

function uniqueStrings(values: readonly (string | null | undefined)[]) {
  return [...new Set(values.filter((value): value is string => typeof value === "string" && value.trim().length > 0))];
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readUnknownArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return uniqueStrings(value.map((entry) => {
    if (typeof entry === "string") return entry.trim();
    if (typeof entry === "number" && Number.isFinite(entry)) return String(entry);
    return null;
  }));
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readExecutionMode(value: unknown): AcceleratorPrimitiveFunctionDefinition["executionMode"] | null {
  return value === "sync" || value === "temporal" ? value : null;
}

function readFunctionStatus(value: unknown): AcceleratorPrimitiveFunctionDefinition["status"] | null {
  return value === "draft" || value === "active" || value === "deprecated" ? value : null;
}

function readBindingStatus(value: unknown): AcceleratorTenantPrimitiveFunctionBinding["status"] | null {
  return value === "connected" || value === "disabled" ? value : null;
}

function readInvocationStatus(value: unknown): AcceleratorPrimitiveFunctionInvocation["status"] | null {
  return value === "started" || value === "succeeded" || value === "failed" ? value : null;
}

export function primitiveFunctionStructuredContent(value: AcceleratorPrimitiveFunctionExecutionResult) {
  return {
    result: value,
    stableHash: hashAcceleratorPrimitiveValue({
      artifactId: value.artifactId,
      functionId: value.functionId,
      invocationId: value.invocationId,
      outputRef: value.outputRef,
      schema: value.schema,
      tenantId: value.tenantId,
    }),
  };
}

export function primitiveFunctionResultText(value: unknown) {
  return JSON.stringify(JSON.parse(stableAcceleratorStringify(value)), null, 2);
}
