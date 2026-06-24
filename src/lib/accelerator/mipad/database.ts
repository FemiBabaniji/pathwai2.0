import { getDemoAdminClient } from "@/lib/supabase/admin";
import { provisionTenant } from "@/lib/tenant/provision";
import { createProductionSupabasePrimitiveRunStore } from "@/lib/accelerator/primitives/runtime-store";
import { MIPAD_PORTAL_SLUG, MIPAD_RELEASE_ID, MIPAD_SOLUTION_ID, MIPAD_SOLUTION_TYPE, MIPAD_TENANT_SLUG } from "./contracts";
import {
  buildMipadEndToEndFlow,
  type MipadEndToEndFlow,
} from "./runtime";
import { executeMipadPrimitiveThroughRuntime } from "./runtime-execution";

type DbClient = NonNullable<ReturnType<typeof getDemoAdminClient>>;

type MipadTenantProvisionRow = {
  id: string;
  name?: string | null;
  slug?: string | null;
};

type MipadPortalRow = {
  id: string;
  tenant_id: string;
  slug?: string | null;
  name?: string | null;
};

export type MipadDatabaseProvisionResult = {
  tenant: MipadTenantProvisionRow;
  portal: MipadPortalRow;
  flow: MipadEndToEndFlow;
  persisted: {
    solutionReleaseId: string;
    connectorBindings: number;
    sourceEvents: number;
    portalObjects: number;
    objectEvents: number;
    primitiveRuns: number;
    objectProjections: number;
    projectionStatuses: number;
  };
};

export async function provisionMipadTenantDatabaseFlow(args: {
  createdBy: string;
  ownerUserId?: string | null;
  primaryHostname?: string | null;
  generatedAt?: string | null;
}) {
  const db = getRequiredDb();
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const tenantResult = await provisionTenant({
    name: "MIPAD",
    slug: MIPAD_TENANT_SLUG,
    primaryHostname: args.primaryHostname ?? "mipad.coarray.com",
    provisioningType: "accelerator",
    verticalPreset: "accelerator",
    ownerUserId: args.ownerUserId ?? null,
    createdBy: args.createdBy,
    settingsOverrides: buildMipadTenantSettings(),
    metadataOverrides: buildMipadTenantMetadata(),
    notes: "Provisioned for Accelerator MiPad first-client honoree portfolio flow.",
  });
  const tenant = tenantResult.tenant as MipadTenantProvisionRow;
  const portal = await createMipadPortalEngagement({
    db,
    tenantId: tenant.id,
    ownerUserId: args.ownerUserId ?? args.createdBy,
    generatedAt,
  });
  const flow = buildMipadEndToEndFlow({
    tenantId: tenant.id,
    tenantName: tenant.name ?? "MIPAD",
    portalId: portal.id,
    portalSlug: portal.slug ?? MIPAD_PORTAL_SLUG,
    tenantSlug: tenant.slug ?? MIPAD_TENANT_SLUG,
    generatedAt,
  });

  await persistMipadFlowToDatabase(db, flow, generatedAt);

  return {
    tenant,
    portal,
    flow,
    persisted: {
      solutionReleaseId: flow.release.releaseId,
      connectorBindings: flow.connectorBindings.length,
      sourceEvents: flow.honorees.length,
      portalObjects: flow.honorees.length,
      objectEvents: flow.honorees.reduce((total, entry) => total + entry.objectEvents.length, 0),
      primitiveRuns: flow.honorees.reduce((total, entry) => total + entry.primitiveRuns.length, 0),
      objectProjections: flow.honorees.reduce((total, entry) => total + entry.projections.length, 0),
      projectionStatuses: flow.honorees.reduce((total, entry) => total + entry.projections.length, 0),
    },
  } satisfies MipadDatabaseProvisionResult;
}

export async function persistMipadFlowToDatabase(db: DbClient, flow: MipadEndToEndFlow, generatedAt: string) {
  await upsertOrThrow(db, "accelerator_solution_releases", {
    id: flow.release.releaseId,
    tenant_id: flow.portal.tenantId,
    portal_id: flow.portal.portalId,
    solution_id: flow.portal.solutionId,
    solution_type: flow.portal.solutionType,
    release_json: flow.release,
    status: "published",
    published_at: generatedAt,
  });
  await upsertOrThrow(db, "accelerator_solution_connector_bindings", flow.connectorBindings.map((binding) => ({
    binding_id: binding.bindingId,
    tenant_id: binding.tenantId,
    portal_id: binding.portalId,
    solution_id: MIPAD_SOLUTION_ID,
    source_kind: binding.sourceKind,
    display_name: binding.displayName,
    mode: binding.mode,
    connection_state: binding.connectionState,
    credentials_ref: binding.credentialsRef,
    primitive_route: binding.primitiveRoute,
    health_json: binding.healthCheck,
    accepted_payloads: binding.acceptedPayloads,
    readiness_json: binding.readiness,
  })));
  await persistHonoreeRows(db, flow, generatedAt);
}

async function createMipadPortalEngagement(args: {
  db: DbClient;
  tenantId: string;
  ownerUserId: string | null;
  generatedAt: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .insert({
      tenant_id: args.tenantId,
      owner_id: args.ownerUserId,
      slug: MIPAD_PORTAL_SLUG,
      name: "MIPAD Honoree Portfolio",
      phase: "delivery",
      theme: "light",
      portal_state: {
        runtimeFamily: "accelerator",
        solutionType: MIPAD_SOLUTION_TYPE,
        portalMode: "portfolio_space",
        primaryObjectClass: "honoree_member",
        publishedAt: args.generatedAt,
      },
      published_runtime_family: "accelerator",
      published_runtime_json: {
        solutionType: MIPAD_SOLUTION_TYPE,
        releaseId: MIPAD_RELEASE_ID,
        publishedAt: args.generatedAt,
      },
      published_runtime_updated_at: args.generatedAt,
    })
    .select("id, tenant_id, slug, name")
    .single();
  if (error || !data) throw new Error(error?.message || "Failed to create MIPAD portal engagement");
  return data as MipadPortalRow;
}

async function persistHonoreeRows(db: DbClient, flow: MipadEndToEndFlow, generatedAt: string) {
  await upsertOrThrow(db, "accelerator_source_events", flow.honorees.map((entry) => ({
    source_event_id: entry.sourceEvent.sourceEventId,
    tenant_id: entry.sourceEvent.tenantId,
    portal_id: entry.sourceEvent.portalId,
    source_kind: entry.sourceEvent.sourceKind,
    source_connector_id: entry.sourceEvent.sourceConnectorId,
    source_connector_version: entry.sourceEvent.sourceConnectorVersion,
    external_id: entry.sourceEvent.externalId,
    occurred_at: entry.sourceEvent.occurredAt,
    accepted_at: entry.sourceEvent.acceptedAt,
    payload_hash: entry.sourceEvent.payloadHash,
    idempotency_key: entry.sourceEvent.idempotencyKey,
    raw_payload_ref: entry.sourceEvent.rawPayloadRef,
    normalized_payload: entry.sourceEvent.normalizedPayload,
  })));
  await upsertOrThrow(db, "accelerator_portal_objects", flow.honorees.map((entry) => ({
    object_id: entry.object.objectId,
    tenant_id: entry.object.tenantId,
    portal_id: entry.object.portalId,
    object_class: entry.object.objectClass,
    lifecycle_state: entry.object.lifecycleState,
    source_identities: entry.object.sourceIdentities,
    canonical_fields: entry.object.canonicalFields,
    derived_fields: entry.object.derivedFields,
    version: entry.object.version,
    head_hash: entry.object.headHash,
    updated_at: generatedAt,
  })));
  await upsertObjectEvents(db, flow);
  await insertPrimitiveRuns(db, flow, generatedAt);
  await upsertObjectProjections(db, flow);
}

async function upsertObjectEvents(db: DbClient, flow: MipadEndToEndFlow) {
  await upsertOrThrow(db, "accelerator_portal_object_events", flow.honorees.flatMap((entry) => entry.objectEvents.map((event) => ({
    object_event_id: event.objectEventId,
    tenant_id: event.tenantId,
    portal_id: event.portalId,
    object_id: event.objectId,
    object_class: event.objectClass,
    event_type: event.eventType,
    source_event_id: event.sourceEventId,
    primitive_run_id: event.primitiveRunId,
    release_id: event.releaseId,
    previous_head_hash: event.previousHeadHash,
    next_head_hash: event.nextHeadHash,
    occurred_at: event.occurredAt,
    patch: event.patch,
  }))));
}

async function insertPrimitiveRuns(db: DbClient, flow: MipadEndToEndFlow, generatedAt: string) {
  const store = createProductionSupabasePrimitiveRunStore(db as never);
  for (const run of flow.honorees.flatMap((entry) => entry.primitiveRuns)) {
    await executeMipadPrimitiveThroughRuntime({
      actorId: "mipad-provisioner",
      generatedAt,
      run,
      store,
    });
  }
}

async function upsertObjectProjections(db: DbClient, flow: MipadEndToEndFlow) {
  const projections = flow.honorees.flatMap((entry) => entry.projections);
  await upsertOrThrow(db, "accelerator_object_projections", projections.map((projection) => ({
    projection_id: projection.projectionId,
    tenant_id: projection.tenantId,
    portal_id: projection.portalId,
    channel: projection.channel,
    source_event_id: projection.sourceEventId,
    object_id: projection.objectId,
    primitive_run_id: projection.primitiveRunId,
    release_id: projection.releaseId,
    status: projection.status,
    freshness_at: projection.freshnessAt,
    stale_at: projection.staleAt,
    failed_at: projection.failedAt,
    stale_reason: projection.staleReason,
    output_ref: projection.outputRef,
  })));
  await upsertOrThrow(db, "accelerator_projection_statuses", projections.map((projection) => ({
    tenant_id: projection.tenantId,
    portal_id: projection.portalId,
    source_event_id: projection.sourceEventId,
    release_id: projection.releaseId,
    projection_kind: projection.channel.replace("object_projection.", "").replace("mcp_resource", "mcp"),
    projection_key: projection.projectionId,
    resource_id: projection.outputRef,
    input_hash: projection.projectionId,
    output_hash: projection.outputRef,
    occurred_at: projection.freshnessAt,
    accepted_at: projection.freshnessAt,
    status: projection.status === "succeeded" ? "applied" : projection.status,
    indexed_at: projection.freshnessAt,
    advertised_at: projection.freshnessAt,
    stale_reason: projection.staleReason,
    metadata: { primitiveRunId: projection.primitiveRunId },
  })));
}

async function upsertOrThrow(db: DbClient, table: string, values: unknown) {
  const { error } = await db.from(table).upsert(values);
  if (error) throw new Error(error.message || `Failed to upsert ${table}`);
}

function getRequiredDb() {
  const db = getDemoAdminClient();
  if (!db) throw new Error("Database not configured for MIPAD provisioning.");
  return db;
}

function buildMipadTenantSettings() {
  return {
    accelerator: {
      starterTemplate: "mipad_honoree_portfolio",
      fleetGrouping: "honoree_program_event",
      product: { presetKey: MIPAD_SOLUTION_TYPE, overrides: { publicRouteStyle: "tenant_slug" } },
    },
  };
}

function buildMipadTenantMetadata() {
  return {
    mipad: { firstClient: true, solutionType: MIPAD_SOLUTION_TYPE },
    accelerator: {
      fleetSemantics: "honoree_program_event",
      renderContract: "accelerator",
      product: { presetKey: MIPAD_SOLUTION_TYPE, overrides: { publicRouteStyle: "tenant_slug" } },
    },
  };
}
