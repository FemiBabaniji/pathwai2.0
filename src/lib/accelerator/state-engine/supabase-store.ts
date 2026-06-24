import type { SupabaseClient } from "@supabase/supabase-js";
import {
  toObjectProjection,
  toPortalInstance,
  toPortalObject,
  toPortalObjectEvent,
  toProjectionOutboxItem,
  toReleaseGraph,
  toRuntimeTransition,
  toSourceEvent,
  type JsonRecord,
} from "./supabase-store-mappers";
import { portalAppDurabilityMethods } from "./supabase-store-portal-app-durability";
import type { AcceleratorStateEngineStore, Scope } from "./store";
import type {
  AcceleratorExternalFieldAuthorityRule,
  AcceleratorExternalObjectBinding,
  AcceleratorSourcePayloadRef,
} from "@/lib/accelerator/external-authority";
import type { AcceleratorOutputMaterializationReceipt, AcceleratorOutputRoute } from "@/lib/accelerator/output-plane";
import type {
  AcceleratorWritebackApprovalPolicy,
  AcceleratorWritebackCompensation,
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
  AcceleratorWritebackReceipt,
  AcceleratorWritebackValidation,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorCustomerDataPlane,
  AcceleratorExternalSystem,
  AcceleratorRuntimeScope,
  AcceleratorRuntimeScopeProjectionTarget,
} from "./contracts";

export function createSupabaseAcceleratorStateEngineStore(
  db: SupabaseClient,
): AcceleratorStateEngineStore {
  return {
    ...portalRuntimeMethods(db),
    ...sourceEventMethods(db),
    ...portalObjectMethods(db),
    ...projectionMethods(db),
    ...externalDataPlaneMethods(db),
    ...portalAppDurabilityMethods(db),
  };
}

function portalRuntimeMethods(
  db: SupabaseClient,
): Pick<
  AcceleratorStateEngineStore,
  | "recordPortalInstance"
  | "readPortalInstance"
  | "recordReleaseGraph"
  | "readReleaseGraph"
  | "recordRuntimeTransition"
  | "listRuntimeTransitions"
> {
  return {
    recordPortalInstance: async (instance) => {
      const row = portalInstanceRow(instance);
      const existing = await db.from("accelerator_portal_instances")
        .select("portal_instance_id,runtime_state")
        .eq("portal_instance_id", instance.portalInstanceId)
        .eq("tenant_id", instance.tenantId)
        .eq("portal_id", instance.portalId)
        .eq("blueprint_release_id", instance.blueprintReleaseId)
        .maybeSingle();
      if (existing.error) {
        throw new Error(`read portal instance before record failed: ${readErrorMessage(existing.error)}`);
      }

      const existingState = readRowString(existing.data, "runtime_state");
      if (existingState === "published" && instance.runtimeState !== "published") return;
      if (existing.data) {
        await writeQuery(db.from("accelerator_portal_instances")
          .update(row)
          .eq("portal_instance_id", instance.portalInstanceId)
          .eq("tenant_id", instance.tenantId)
          .eq("portal_id", instance.portalId)
          .eq("blueprint_release_id", instance.blueprintReleaseId)
          .neq("runtime_state", "published"), "record portal instance");
        return;
      }

      await writeQuery(db.from("accelerator_portal_instances").insert(row), "record portal instance");
    },
    readPortalInstance: async (portalId) => mapOne(
      await db.from("accelerator_portal_instances")
        .select("*")
        .eq("portal_id", portalId)
        .order("instantiated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      toPortalInstance,
      "read portal instance",
    ),
    recordReleaseGraph: (graph) => writeQuery(db.from("accelerator_release_graph").upsert({
      release_graph_id: graph.releaseGraphId,
      tenant_id: graph.tenantId,
      portal_id: graph.portalId,
      data_plane_id: graph.dataPlaneId ?? null,
      runtime_scope_id: graph.runtimeScopeId ?? null,
      release_id: graph.releaseId,
      nodes_json: graph.nodes,
      bound_at: graph.boundAt,
    }), "record release graph"),
    readReleaseGraph: async (releaseId, scope) => {
      let query = db.from("accelerator_release_graph")
        .select("*")
        .eq("release_id", releaseId)
        .order("bound_at", { ascending: false })
        .limit(1);
      if (scope) {
        query = applyRuntimeScope(query.eq("tenant_id", scope.tenantId), scope);
        if (scope.releaseId) query = query.eq("release_id", scope.releaseId);
      }
      return mapOne(
        await query.maybeSingle(),
        toReleaseGraph,
        "read release graph",
      );
    },
    recordRuntimeTransition: (transition) => writeQuery(db.from("accelerator_runtime_state_transitions").upsert({
      transition_id: transition.transitionId,
      tenant_id: transition.tenantId,
      portal_id: transition.portalId,
      data_plane_id: transition.dataPlaneId ?? null,
      runtime_scope_id: transition.runtimeScopeId ?? null,
      release_id: transition.releaseId,
      transition_type: transition.transitionType,
      source_event_id: transition.sourceEventId,
      object_id: transition.objectId,
      primitive_run_id: transition.primitiveRunId,
      occurred_at: transition.occurredAt,
      metadata: transition.metadata,
    }), "record runtime transition"),
    listRuntimeTransitions: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_runtime_state_transitions", scope, true)
        .order("occurred_at", { ascending: true }),
      toRuntimeTransition,
      "list runtime transitions",
    ),
  };
}

function portalInstanceRow(instance: Parameters<AcceleratorStateEngineStore["recordPortalInstance"]>[0]) {
  return {
    portal_instance_id: instance.portalInstanceId,
    tenant_id: instance.tenantId,
    portal_id: instance.portalId,
    solution_id: instance.solutionId,
    solution_slug: instance.solutionSlug,
    blueprint_id: instance.blueprintId,
    blueprint_release_id: instance.blueprintReleaseId,
    runtime_state: instance.runtimeState,
    access_mode: instance.accessPolicy.mode,
    selected_user_count: instance.selectedUserCount,
    access_policy_json: instance.accessPolicy,
    app_runtime_json: instance.appRuntime ?? null,
    instantiated_by: uuidOrNull(instance.instantiatedBy),
    instantiated_at: instance.instantiatedAt,
    updated_at: instance.instantiatedAt,
  };
}

function sourceEventMethods(
  db: SupabaseClient,
): Pick<AcceleratorStateEngineStore, "recordSourceEvent" | "readSourceEvent" | "listSourceEvents"> {
  return {
    recordSourceEvent: (event) => writeQuery(db.from("accelerator_source_events").upsert({
      source_event_id: event.sourceEventId,
      tenant_id: event.tenantId,
      portal_id: event.portalId,
      data_plane_id: event.dataPlaneId ?? null,
      runtime_scope_id: event.runtimeScopeId ?? null,
      source_kind: event.sourceKind,
      source_connector_id: event.sourceConnectorId,
      source_connector_version: event.sourceConnectorVersion,
      external_id: event.externalId,
      occurred_at: event.occurredAt,
      accepted_at: event.acceptedAt,
      payload_hash: event.payloadHash,
      customer_raw_payload_hash: event.customerRawPayloadHash ?? null,
      idempotency_key: event.idempotencyKey,
      raw_payload_ref: event.rawPayloadRef,
      external_authority_ref: event.externalAuthorityRef ?? null,
      payload_storage_policy: event.payloadStoragePolicy ?? "coarray_managed_copy",
      redacted_payload_preview: event.redactedPayloadPreview ?? null,
      customer_raw_payload_ref: event.customerRawPayloadRef ?? null,
      normalized_payload: event.normalizedPayload,
    }), "record source event"),
    readSourceEvent: async (sourceEventId, scope) => {
      let query = db.from("accelerator_source_events")
        .select("*")
        .eq("source_event_id", sourceEventId);
      if (scope) {
        query = applyRuntimeScope(query.eq("tenant_id", scope.tenantId), scope);
      }
      return mapOne(await query.maybeSingle(), toSourceEvent, "read source event");
    },
    listSourceEvents: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_source_events", scope, false)
        .order("occurred_at", { ascending: true }),
      toSourceEvent,
      "list source events",
    ),
  };
}

function portalObjectMethods(
  db: SupabaseClient,
): Pick<
  AcceleratorStateEngineStore,
  | "recordPortalObject"
  | "readPortalObject"
  | "listPortalObjects"
  | "recordPortalObjectEvent"
  | "listPortalObjectEvents"
> {
  return {
    recordPortalObject: (object) => writeQuery(db.from("accelerator_portal_objects").upsert({
      object_id: object.objectId,
      tenant_id: object.tenantId,
      portal_id: object.portalId,
      data_plane_id: object.dataPlaneId ?? null,
      runtime_scope_id: object.runtimeScopeId ?? null,
      object_class: object.objectClass,
      lifecycle_state: object.lifecycleState,
      source_identities: object.sourceIdentities,
      external_authority_ref: object.externalAuthorityRef ?? null,
      canonical_fields: object.canonicalFields,
      derived_fields: object.derivedFields,
      version: object.version,
      head_hash: object.headHash,
      updated_at: new Date().toISOString(),
    }), "record portal object"),
    readPortalObject: async (objectId, scope) => {
      let query = db.from("accelerator_portal_objects")
        .select("*")
        .eq("object_id", objectId);
      if (scope) {
        query = applyRuntimeScope(query.eq("tenant_id", scope.tenantId), scope);
      }
      return mapOne(await query.maybeSingle(), toPortalObject, "read portal object");
    },
    listPortalObjects: async (scope) => {
      let query = scopedQuery(db, "accelerator_portal_objects", scope, false);
      if (scope.objectClass) query = query.eq("object_class", scope.objectClass);
      return mapMany(await query.order("updated_at", { ascending: true }), toPortalObject, "list portal objects");
    },
    recordPortalObjectEvent: (event) => writeQuery(db.from("accelerator_portal_object_events").upsert({
      object_event_id: event.objectEventId,
      tenant_id: event.tenantId,
      portal_id: event.portalId,
      data_plane_id: event.dataPlaneId ?? null,
      runtime_scope_id: event.runtimeScopeId ?? null,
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
    }), "record portal object event"),
    listPortalObjectEvents: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_object_events", scope, true)
        .order("occurred_at", { ascending: true }),
      toPortalObjectEvent,
      "list portal object events",
    ),
  };
}

function projectionMethods(
  db: SupabaseClient,
): Pick<
  AcceleratorStateEngineStore,
  | "recordProjectionOutboxItem"
  | "claimProjectionOutboxItems"
  | "listProjectionOutboxItems"
  | "recordObjectProjection"
  | "listObjectProjections"
  | "deleteObjectProjections"
> {
  return {
    recordProjectionOutboxItem: (item) => writeQuery(db.from("accelerator_projection_outbox").upsert({
      outbox_item_id: item.outboxItemId,
      tenant_id: item.tenantId,
      portal_id: item.portalId,
      data_plane_id: item.dataPlaneId ?? null,
      runtime_scope_id: item.runtimeScopeId ?? null,
      projection_target_id: item.projectionTargetId ?? null,
      projection_target_kind: item.projectionTargetKind ?? null,
      release_id: item.releaseId,
      source_event_id: item.sourceEventId,
      object_id: item.objectId,
      primitive_run_id: item.primitiveRunId,
      business_function_id: item.businessFunctionId,
      effect_json: item.effect,
      status: item.status,
      created_at: item.createdAt,
      materialized_at: item.materializedAt,
      ...(item.status === "pending" ? {} : { claimed_by_workflow_id: null, claimed_at: null }),
    }), "record projection outbox item"),
    claimProjectionOutboxItems: async (claim) => {
      let query = db.from("accelerator_projection_outbox")
        .update({ claimed_by_workflow_id: claim.claimOwnerId, claimed_at: claim.claimedAt })
        .eq("tenant_id", claim.scope.tenantId)
        .eq("status", "pending")
        .or(`claimed_by_workflow_id.is.null,claimed_by_workflow_id.eq.${claim.claimOwnerId}`)
        .select("*");
      query = applyRuntimeScope(query, claim.scope);
      if (claim.scope.releaseId) query = query.eq("release_id", claim.scope.releaseId);
      if (claim.outboxItemIds?.length) query = query.in("outbox_item_id", [...claim.outboxItemIds]);
      if (claim.sourceEventId) query = query.eq("source_event_id", claim.sourceEventId);
      if (claim.objectId) query = query.eq("object_id", claim.objectId);
      return mapMany(await query, toProjectionOutboxItem, "claim projection outbox items");
    },
    listProjectionOutboxItems: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_projection_outbox", scope, true)
        .order("created_at", { ascending: true }),
      toProjectionOutboxItem,
      "list projection outbox items",
    ),
    recordObjectProjection: (projection) => writeQuery(db.from("accelerator_object_projections").upsert({
      projection_id: projection.projectionId,
      tenant_id: projection.tenantId,
      portal_id: projection.portalId,
      data_plane_id: projection.dataPlaneId ?? null,
      runtime_scope_id: projection.runtimeScopeId ?? null,
      projection_target_id: projection.projectionTargetId ?? null,
      projection_target_kind: projection.projectionTargetKind ?? null,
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
    }), "record object projection"),
    listObjectProjections: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_object_projections", scope, true)
        .order("freshness_at", { ascending: true }),
      toObjectProjection,
      "list object projections",
    ),
    deleteObjectProjections: async (scope) => {
      let query = db.from("accelerator_object_projections").delete().eq("tenant_id", scope.tenantId);
      query = applyRuntimeScope(query, scope);
      if (scope.releaseId) query = query.eq("release_id", scope.releaseId);
      if (scope.projectionTargetId !== undefined) {
        query = scope.projectionTargetId ? query.eq("projection_target_id", scope.projectionTargetId) : query.is("projection_target_id", null);
      }
      if (scope.projectionTargetKind !== undefined) {
        query = scope.projectionTargetKind ? query.eq("projection_target_kind", scope.projectionTargetKind) : query.is("projection_target_kind", null);
      }
      const response = await query.select("projection_id");
      if (response.error) throw new Error(`delete object projections failed: ${readErrorMessage(response.error)}`);
      return Array.isArray(response.data) ? response.data.length : 0;
    },
  };
}

function externalDataPlaneMethods(
  db: SupabaseClient,
): Pick<
  AcceleratorStateEngineStore,
  | "recordCustomerDataPlane"
  | "readCustomerDataPlane"
  | "recordExternalSystem"
  | "readExternalSystem"
  | "recordRuntimeScope"
  | "readRuntimeScope"
  | "recordRuntimeScopeProjectionTarget"
  | "readRuntimeScopeProjectionTarget"
  | "listRuntimeScopeProjectionTargets"
  | "recordExternalObjectBinding"
  | "listExternalObjectBindings"
  | "recordFieldAuthorityRule"
  | "listFieldAuthorityRules"
  | "recordSourcePayloadRef"
  | "listSourcePayloadRefs"
  | "recordOutputMaterializationReceipt"
  | "listOutputMaterializationReceipts"
  | "deleteOutputMaterializationReceipts"
  | "recordOutputRoute"
  | "readOutputRoute"
  | "listOutputRoutes"
  | "recordWritebackProposal"
  | "recordWritebackApprovalPolicy"
  | "readWritebackApprovalPolicy"
  | "recordWritebackValidation"
  | "readWritebackValidation"
  | "recordWritebackDispatch"
  | "readWritebackDispatch"
  | "recordWritebackReceipt"
  | "deleteWritebackReceipts"
  | "recordWritebackCompensation"
  | "listWritebackProposals"
  | "listWritebackReceipts"
> {
  return {
    recordCustomerDataPlane: (dataPlane) => writeQuery(db.from("accelerator_customer_data_planes").upsert({
      data_plane_id: dataPlane.dataPlaneId,
      tenant_id: dataPlane.tenantId,
      display_name: dataPlane.displayName,
      custody_mode: dataPlane.custodyMode,
      default_retention_mode: dataPlane.defaultRetentionMode,
      created_at: dataPlane.createdAt,
    }), "record customer data plane"),
    readCustomerDataPlane: async (dataPlaneId, tenantId) => mapOne(
      await db.from("accelerator_customer_data_planes")
        .select("*")
        .eq("data_plane_id", dataPlaneId)
        .eq("tenant_id", tenantId)
        .maybeSingle(),
      toCustomerDataPlane,
      "read customer data plane",
    ),
    recordExternalSystem: (system) => writeQuery(db.from("accelerator_external_systems").upsert({
      external_system_id: system.externalSystemId,
      tenant_id: system.tenantId,
      data_plane_id: system.dataPlaneId,
      system_kind: system.systemKind,
      display_name: system.displayName,
      authority_mode: system.authorityMode,
      created_at: system.createdAt,
    }), "record external system"),
    readExternalSystem: async (externalSystemId, scope) => mapOne(
      await runtimeScopedTableQuery(db, "accelerator_external_systems", scope)
        .eq("external_system_id", externalSystemId)
        .maybeSingle(),
      toExternalSystem,
      "read external system",
    ),
    recordRuntimeScope: (runtimeScope) => writeQuery(db.from("accelerator_runtime_scopes").upsert({
      runtime_scope_id: runtimeScope.runtimeScopeId,
      tenant_id: runtimeScope.tenantId,
      data_plane_id: runtimeScope.dataPlaneId,
      portal_id: runtimeScope.portalId,
      display_name: runtimeScope.displayName,
      default_retention_mode: runtimeScope.defaultRetentionMode,
      created_at: runtimeScope.createdAt,
    }), "record runtime scope"),
    readRuntimeScope: async (runtimeScopeId, scope) => mapOne(
      await runtimeScopedTableQuery(db, "accelerator_runtime_scopes", scope)
        .eq("runtime_scope_id", runtimeScopeId)
        .maybeSingle(),
      toRuntimeScope,
      "read runtime scope",
    ),
    recordRuntimeScopeProjectionTarget: (target) => writeQuery(db.from("accelerator_runtime_scope_projection_targets").upsert({
      projection_target_id: target.projectionTargetId,
      tenant_id: target.tenantId,
      runtime_scope_id: target.runtimeScopeId,
      target_kind: target.targetKind,
      target_system_id: target.targetSystemId,
      portal_id: target.portalId,
      required_citation_policy: target.requiredCitationPolicy,
      required_policy_class: target.requiredPolicyClass,
      created_at: target.createdAt,
    }), "record runtime scope projection target"),
    readRuntimeScopeProjectionTarget: async (projectionTargetId, scope) => mapOne(
      await runtimeScopeProjectionTargetQuery(db, scope)
        .eq("projection_target_id", projectionTargetId)
        .maybeSingle(),
      toRuntimeScopeProjectionTarget,
      "read runtime scope projection target",
    ),
    listRuntimeScopeProjectionTargets: async (scope) => mapMany(
      await runtimeScopeProjectionTargetQuery(db, scope)
        .order("projection_target_id", { ascending: true }),
      toRuntimeScopeProjectionTarget,
      "list runtime scope projection targets",
    ),
    recordExternalObjectBinding: (binding) => writeQuery(db.from("accelerator_external_object_bindings").upsert({
      binding_id: binding.bindingId,
      tenant_id: binding.tenantId,
      data_plane_id: binding.dataPlaneId,
      runtime_scope_id: binding.runtimeScopeId,
      external_system_id: binding.externalSystemId,
      external_system_kind: binding.externalSystemKind,
      external_object_id: binding.externalObjectId,
      object_id: binding.objectId,
      object_class: binding.objectClass,
      source_event_id: binding.sourceEventId,
      authority_ref: binding.authorityRef,
      field_authority_rule_set_id: binding.fieldAuthorityRuleSetId,
      conflict_policy: binding.conflictPolicy,
      writeback_policy: binding.writebackPolicy,
      last_seen_source_event_id: binding.lastSeenSourceEventId,
      last_seen_payload_hash: binding.lastSeenPayloadHash,
      bound_at: binding.boundAt,
    }), "record external object binding"),
    listExternalObjectBindings: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_external_object_bindings", scope)
        .order("bound_at", { ascending: true }),
      toExternalObjectBinding,
      "list external object bindings",
    ),
    recordFieldAuthorityRule: (rule) => writeQuery(db.from("accelerator_external_field_authority_rules").upsert({
      rule_id: rule.ruleId,
      tenant_id: rule.tenantId,
      data_plane_id: rule.dataPlaneId,
      runtime_scope_id: rule.runtimeScopeId,
      external_system_id: rule.externalSystemId,
      object_class: rule.objectClass,
      field_path: rule.fieldPath,
      authority: rule.authority,
      source_priority: rule.sourcePriority,
      writeback_allowed: rule.writebackAllowed,
      created_at: rule.createdAt,
    }), "record field authority rule"),
    listFieldAuthorityRules: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_external_field_authority_rules", scope)
        .order("created_at", { ascending: true }),
      toFieldAuthorityRule,
      "list field authority rules",
    ),
    recordSourcePayloadRef: (ref) => writeQuery(db.from("accelerator_source_payload_refs").upsert({
      payload_ref_id: ref.payloadRefId,
      tenant_id: ref.tenantId,
      data_plane_id: ref.dataPlaneId,
      runtime_scope_id: ref.runtimeScopeId,
      source_event_id: ref.sourceEventId,
      external_system_id: ref.externalSystemId,
      external_object_id: ref.externalObjectId,
      storage_policy: ref.storagePolicy,
      payload_hash: ref.payloadHash,
      customer_raw_payload_ref: ref.customerRawPayloadRef,
      redacted_payload_preview: ref.redactedPayloadPreview,
      recorded_at: ref.recordedAt,
    }), "record source payload ref"),
    listSourcePayloadRefs: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_source_payload_refs", scope)
        .order("recorded_at", { ascending: true }),
      toSourcePayloadRef,
      "list source payload refs",
    ),
    recordOutputMaterializationReceipt: (receipt) => writeQuery(db.from("accelerator_output_materialization_receipts").upsert({
      receipt_id: receipt.receiptId,
      receipt_hash: receipt.receiptHash,
      tenant_id: receipt.tenantId,
      data_plane_id: receipt.dataPlaneId,
      runtime_scope_id: receipt.runtimeScopeId,
      output_route_id: receipt.outputRouteId,
      target_kind: receipt.targetKind,
      target_system_id: receipt.targetSystemId,
      projection_target_id: receipt.projectionTargetId,
      projection_id: receipt.projectionId,
      source_event_id: receipt.sourceEventId,
      object_id: receipt.objectId,
      primitive_run_id: receipt.primitiveRunId,
      policy_decision_id: receipt.policyDecisionId,
      required_citation_policy: receipt.requiredCitationPolicy,
      required_policy_class: receipt.requiredPolicyClass,
      materialization_status: receipt.materializationStatus,
      citation_packet: receipt.citationPacket,
      output_ref: receipt.outputRef,
      materialized_at: receipt.materializedAt,
    }), "record output materialization receipt"),
    listOutputMaterializationReceipts: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_output_materialization_receipts", scope)
        .order("materialized_at", { ascending: true }),
      toOutputReceipt,
      "list output materialization receipts",
    ),
    deleteOutputMaterializationReceipts: async (scope) => {
      let query = db.from("accelerator_output_materialization_receipts").delete().eq("tenant_id", scope.tenantId);
      if (scope.dataPlaneId) query = query.eq("data_plane_id", scope.dataPlaneId);
      if (scope.runtimeScopeId) query = query.eq("runtime_scope_id", scope.runtimeScopeId);
      if (scope.projectionTargetId !== undefined) {
        query = scope.projectionTargetId ? query.eq("projection_target_id", scope.projectionTargetId) : query.is("projection_target_id", null);
      }
      if (scope.targetKind !== undefined) {
        query = scope.targetKind ? query.eq("target_kind", scope.targetKind) : query.is("target_kind", null);
      }
      const response = await query.select("receipt_id");
      if (response.error) throw new Error(`delete output materialization receipts failed: ${readErrorMessage(response.error)}`);
      return Array.isArray(response.data) ? response.data.length : 0;
    },
    recordOutputRoute: (route) => writeQuery(db.from("accelerator_output_routes").upsert({
      output_route_id: route.outputRouteId,
      tenant_id: route.tenantId,
      data_plane_id: route.dataPlaneId,
      runtime_scope_id: route.runtimeScopeId,
      projection_target_id: route.projectionTargetId,
      target_kind: route.targetKind,
      target_system_id: route.targetSystemId,
      required_citation_policy: route.requiredCitationPolicy,
      required_policy_class: route.requiredPolicyClass,
    }), "record output route"),
    readOutputRoute: async (outputRouteId, scope) => mapOne(
      await runtimeScopedTableQuery(db, "accelerator_output_routes", scope)
        .eq("output_route_id", outputRouteId)
        .maybeSingle(),
      toOutputRoute,
      "read output route",
    ),
    listOutputRoutes: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_output_routes", scope)
        .order("output_route_id", { ascending: true }),
      toOutputRoute,
      "list output routes",
    ),
    recordWritebackProposal: (proposal) => writeQuery(db.from("accelerator_writeback_proposals").upsert({
      proposal_id: proposal.proposalId,
      tenant_id: proposal.tenantId,
      data_plane_id: proposal.dataPlaneId,
      runtime_scope_id: proposal.runtimeScopeId,
      target_system_id: proposal.targetSystemId,
      external_object_id: proposal.externalObjectId,
      proposed_patch: proposal.proposedPatch,
      proposed_patch_hash: proposal.proposedPatchHash,
      policy_decision_id: proposal.policyDecisionId,
      primitive_run_id: proposal.primitiveRunId,
      projection_id: proposal.projectionId,
      output_receipt_id: proposal.outputReceiptId,
      idempotency_key: proposal.idempotencyKey,
      status: proposal.status,
      proposed_at: proposal.proposedAt,
    }), "record writeback proposal"),
    recordWritebackApprovalPolicy: (policy) => writeQuery(db.from("accelerator_writeback_approval_policies").upsert({
      policy_id: policy.policyId,
      tenant_id: policy.tenantId,
      data_plane_id: policy.dataPlaneId,
      runtime_scope_id: policy.runtimeScopeId,
      target_system_id: policy.targetSystemId,
      approval_mode: policy.approvalMode,
      status: policy.status,
      allowed_actor_classes_json: policy.allowedActorClasses,
      allowed_actor_ids_json: policy.allowedActorIds,
      allowed_patch_fields_json: policy.allowedPatchFields,
      created_at: policy.createdAt,
    }), "record writeback approval policy"),
    readWritebackApprovalPolicy: async (policyId, scope) => mapOne(
      await runtimeScopedTableQuery(db, "accelerator_writeback_approval_policies", scope)
        .eq("policy_id", policyId)
        .maybeSingle(),
      toWritebackApprovalPolicy,
      "read writeback approval policy",
    ),
    recordWritebackValidation: (validation) => writeQuery(db.from("accelerator_writeback_validations").upsert({
      validation_id: validation.validationId,
      proposal_id: validation.proposalId,
      dry_run_hash: validation.dryRunHash,
      policy_decision_id: validation.policyDecisionId,
      allowed: validation.allowed,
      approval_mode: validation.approvalMode,
      approved_by_actor_id: validation.approvedByActorId,
      approval_policy_id: validation.approvalPolicyId,
      approved_at: validation.approvedAt,
      validated_at: validation.validatedAt,
    }), "record writeback validation"),
    readWritebackValidation: async (validationId, scope) => {
      const validation = mapOne(
        await db.from("accelerator_writeback_validations")
          .select("*")
          .eq("validation_id", validationId)
          .maybeSingle(),
        toWritebackValidation,
        "read writeback validation",
      );
      if (!validation) return null;

      const proposalResponse = await runtimeScopedTableQuery(db, "accelerator_writeback_proposals", scope)
        .eq("proposal_id", validation.proposalId)
        .maybeSingle();
      if (proposalResponse.error) {
        throw new Error(`read writeback validation proposal scope failed: ${readErrorMessage(proposalResponse.error)}`);
      }
      return proposalResponse.data ? validation : null;
    },
    recordWritebackDispatch: (dispatch) => writeQuery(db.from("accelerator_writeback_dispatches").upsert({
      dispatch_id: dispatch.dispatchId,
      proposal_id: dispatch.proposalId,
      idempotency_key: dispatch.idempotencyKey,
      dispatch_status: dispatch.dispatchStatus,
      dispatched_at: dispatch.dispatchedAt,
      failure_class: dispatch.failureClass,
    }), "record writeback dispatch"),
    readWritebackDispatch: async (dispatchId, scope) => {
      const dispatch = mapOne(
        await db.from("accelerator_writeback_dispatches")
          .select("*")
          .eq("dispatch_id", dispatchId)
          .maybeSingle(),
        toWritebackDispatch,
        "read writeback dispatch",
      );
      if (!dispatch) return null;

      const proposalResponse = await runtimeScopedTableQuery(db, "accelerator_writeback_proposals", scope)
        .eq("proposal_id", dispatch.proposalId)
        .maybeSingle();
      if (proposalResponse.error) {
        throw new Error(`read writeback dispatch proposal scope failed: ${readErrorMessage(proposalResponse.error)}`);
      }
      return proposalResponse.data ? dispatch : null;
    },
    recordWritebackReceipt: (receipt) => writeQuery(db.from("accelerator_writeback_receipts").upsert({
      receipt_id: receipt.receiptId,
      tenant_id: receipt.tenantId,
      data_plane_id: receipt.dataPlaneId,
      runtime_scope_id: receipt.runtimeScopeId,
      proposal_id: receipt.proposalId,
      dispatch_id: receipt.dispatchId,
      target_system_id: receipt.targetSystemId,
      external_object_id: receipt.externalObjectId,
      external_ack_id: receipt.externalAckId,
      external_version_after: receipt.externalVersionAfter,
      status: receipt.status,
      failure_class: receipt.failureClass,
      received_at: receipt.receivedAt,
    }), "record writeback receipt"),
    deleteWritebackReceipts: async (scope) => {
      let query = db.from("accelerator_writeback_receipts").delete().eq("tenant_id", scope.tenantId);
      if (scope.dataPlaneId) query = query.eq("data_plane_id", scope.dataPlaneId);
      if (scope.runtimeScopeId) query = query.eq("runtime_scope_id", scope.runtimeScopeId);
      if (scope.proposalId !== undefined) {
        query = scope.proposalId ? query.eq("proposal_id", scope.proposalId) : query.is("proposal_id", null);
      }
      if (scope.receiptId !== undefined) {
        query = scope.receiptId ? query.eq("receipt_id", scope.receiptId) : query.is("receipt_id", null);
      }
      if (scope.dispatchId !== undefined) {
        query = scope.dispatchId ? query.eq("dispatch_id", scope.dispatchId) : query.is("dispatch_id", null);
      }
      const response = await query.select("receipt_id");
      if (response.error) throw new Error(`delete writeback receipts failed: ${readErrorMessage(response.error)}`);
      return Array.isArray(response.data) ? response.data.length : 0;
    },
    recordWritebackCompensation: (compensation) => writeQuery(db.from("accelerator_writeback_compensations").upsert({
      compensation_id: compensation.compensationId,
      proposal_id: compensation.proposalId,
      receipt_id: compensation.receiptId,
      action: compensation.action,
      reason: compensation.reason,
      created_at: compensation.createdAt,
    }), "record writeback compensation"),
    listWritebackProposals: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_writeback_proposals", scope)
        .order("proposed_at", { ascending: true }),
      toWritebackProposal,
      "list writeback proposals",
    ),
    listWritebackReceipts: async (scope) => mapMany(
      await runtimeScopedTableQuery(db, "accelerator_writeback_receipts", scope)
        .order("received_at", { ascending: true }),
      toWritebackReceipt,
      "list writeback receipts",
    ),
  };
}

function scopedQuery(
  db: SupabaseClient,
  table: string,
  scope: Scope,
  includeRelease: boolean,
) {
  let query = db.from(table).select("*")
    .eq("tenant_id", scope.tenantId);
  query = applyRuntimeScope(query, scope);
  if (includeRelease && scope.releaseId) query = query.eq("release_id", scope.releaseId);
  return query;
}

function runtimeScopedTableQuery(db: SupabaseClient, table: string, scope: Scope) {
  let query = db.from(table).select("*").eq("tenant_id", scope.tenantId);
  if (scope.dataPlaneId) query = query.eq("data_plane_id", scope.dataPlaneId);
  if (scope.runtimeScopeId) query = query.eq("runtime_scope_id", scope.runtimeScopeId);
  return query;
}

function runtimeScopeProjectionTargetQuery(db: SupabaseClient, scope: Scope) {
  let query = db.from("accelerator_runtime_scope_projection_targets").select("*").eq("tenant_id", scope.tenantId);
  query = scope.portalId ? query.eq("portal_id", scope.portalId) : query.is("portal_id", null);
  if (scope.runtimeScopeId) query = query.eq("runtime_scope_id", scope.runtimeScopeId);
  return query;
}

function applyRuntimeScope<Query extends {
  eq: (column: string, value: string) => Query;
  is: (column: string, value: null) => Query;
}>(
  query: Query,
  scope: Scope,
) {
  let scoped = scope.portalId ? query.eq("portal_id", scope.portalId) : query.is("portal_id", null);
  if (scope.dataPlaneId) scoped = scoped.eq("data_plane_id", scope.dataPlaneId);
  if (scope.runtimeScopeId) scoped = scoped.eq("runtime_scope_id", scope.runtimeScopeId);
  return scoped;
}

async function writeQuery(query: PromiseLike<{ error: unknown }>, label: string) {
  const { error } = await query;
  if (error) throw new Error(`${label} failed: ${readErrorMessage(error)}`);
}

function mapOne<T>(
  response: { data?: unknown; error?: unknown },
  mapper: (row: JsonRecord) => T,
  label: string,
) {
  if (response.error) throw new Error(`${label} failed: ${readErrorMessage(response.error)}`);
  return response.data ? mapper(response.data as JsonRecord) : null;
}

function mapMany<T>(
  response: { data?: unknown; error?: unknown },
  mapper: (row: JsonRecord) => T,
  label: string,
) {
  if (response.error) throw new Error(`${label} failed: ${readErrorMessage(response.error)}`);
  const rows = Array.isArray(response.data) ? response.data : [];
  return rows.map((row) => mapper(row as JsonRecord));
}

function uuidOrNull(value: string | null) {
  if (!value) return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

function readRowString(row: unknown, key: string) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return null;
  const value = (row as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

function toCustomerDataPlane(row: JsonRecord): AcceleratorCustomerDataPlane {
  return {
    schema: "accelerator.customer_data_plane",
    version: 1,
    dataPlaneId: readStringValue(row, "data_plane_id"),
    tenantId: readStringValue(row, "tenant_id"),
    displayName: readStringValue(row, "display_name"),
    custodyMode: readStringValue(row, "custody_mode") as AcceleratorCustomerDataPlane["custodyMode"],
    defaultRetentionMode: readStringValue(row, "default_retention_mode") as AcceleratorCustomerDataPlane["defaultRetentionMode"],
    createdAt: readStringValue(row, "created_at"),
  };
}

function toExternalSystem(row: JsonRecord): AcceleratorExternalSystem {
  return {
    schema: "accelerator.external_system",
    version: 1,
    externalSystemId: readStringValue(row, "external_system_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    systemKind: readStringValue(row, "system_kind") as AcceleratorExternalSystem["systemKind"],
    displayName: readStringValue(row, "display_name"),
    authorityMode: readStringValue(row, "authority_mode") as AcceleratorExternalSystem["authorityMode"],
    createdAt: readStringValue(row, "created_at"),
  };
}

function toRuntimeScope(row: JsonRecord): AcceleratorRuntimeScope {
  return {
    schema: "accelerator.runtime_scope",
    version: 1,
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    portalId: readNullableStringValue(row, "portal_id"),
    displayName: readStringValue(row, "display_name"),
    defaultRetentionMode: readStringValue(row, "default_retention_mode") as AcceleratorRuntimeScope["defaultRetentionMode"],
    createdAt: readStringValue(row, "created_at"),
  };
}

function toRuntimeScopeProjectionTarget(row: JsonRecord): AcceleratorRuntimeScopeProjectionTarget {
  return {
    schema: "accelerator.runtime_scope_projection_target",
    version: 1,
    projectionTargetId: readStringValue(row, "projection_target_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    tenantId: readStringValue(row, "tenant_id"),
    targetKind: readStringValue(row, "target_kind") as AcceleratorRuntimeScopeProjectionTarget["targetKind"],
    targetSystemId: readNullableStringValue(row, "target_system_id"),
    portalId: readNullableStringValue(row, "portal_id"),
    requiredCitationPolicy: readStringValue(row, "required_citation_policy") as "strict",
    requiredPolicyClass: readStringValue(row, "required_policy_class"),
    createdAt: readStringValue(row, "created_at"),
  };
}

function toExternalObjectBinding(row: JsonRecord): AcceleratorExternalObjectBinding {
  return {
    schema: "accelerator.external_object_binding",
    version: 1,
    bindingId: readStringValue(row, "binding_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    externalSystemId: readStringValue(row, "external_system_id"),
    externalSystemKind: readStringValue(row, "external_system_kind") as AcceleratorExternalObjectBinding["externalSystemKind"],
    externalObjectId: readStringValue(row, "external_object_id"),
    objectId: readStringValue(row, "object_id"),
    objectClass: readStringValue(row, "object_class"),
    sourceEventId: readStringValue(row, "source_event_id"),
    authorityRef: readRecordValue(row, "authority_ref") as AcceleratorExternalObjectBinding["authorityRef"],
    fieldAuthorityRuleSetId: readStringValue(row, "field_authority_rule_set_id"),
    conflictPolicy: readStringValue(row, "conflict_policy") as AcceleratorExternalObjectBinding["conflictPolicy"],
    writebackPolicy: readStringValue(row, "writeback_policy") as AcceleratorExternalObjectBinding["writebackPolicy"],
    lastSeenSourceEventId: readStringValue(row, "last_seen_source_event_id"),
    lastSeenPayloadHash: readStringValue(row, "last_seen_payload_hash"),
    boundAt: readStringValue(row, "bound_at"),
  };
}

function toFieldAuthorityRule(row: JsonRecord): AcceleratorExternalFieldAuthorityRule {
  return {
    schema: "accelerator.external_field_authority_rule",
    version: 1,
    ruleId: readStringValue(row, "rule_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    externalSystemId: readStringValue(row, "external_system_id"),
    objectClass: readStringValue(row, "object_class"),
    fieldPath: readStringValue(row, "field_path"),
    authority: readStringValue(row, "authority") as AcceleratorExternalFieldAuthorityRule["authority"],
    sourcePriority: readArrayValue(row, "source_priority") as string[],
    writebackAllowed: Boolean(row.writeback_allowed),
    createdAt: readStringValue(row, "created_at"),
  };
}

function toSourcePayloadRef(row: JsonRecord): AcceleratorSourcePayloadRef {
  return {
    schema: "accelerator.source_payload_ref",
    version: 1,
    payloadRefId: readStringValue(row, "payload_ref_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    sourceEventId: readStringValue(row, "source_event_id"),
    externalSystemId: readStringValue(row, "external_system_id"),
    externalObjectId: readStringValue(row, "external_object_id"),
    storagePolicy: readStringValue(row, "storage_policy") as AcceleratorSourcePayloadRef["storagePolicy"],
    payloadHash: readStringValue(row, "payload_hash"),
    customerRawPayloadRef: readStringValue(row, "customer_raw_payload_ref"),
    redactedPayloadPreview: readNullableRecordValue(row, "redacted_payload_preview"),
    recordedAt: readStringValue(row, "recorded_at"),
  };
}

function toOutputReceipt(row: JsonRecord): AcceleratorOutputMaterializationReceipt {
  return {
    schema: "accelerator.output_materialization_receipt",
    version: 1,
    receiptId: readStringValue(row, "receipt_id"),
    receiptHash: readStringValue(row, "receipt_hash"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    outputRouteId: readStringValue(row, "output_route_id"),
    targetKind: readStringValue(row, "target_kind") as AcceleratorOutputMaterializationReceipt["targetKind"],
    targetSystemId: readNullableStringValue(row, "target_system_id"),
    projectionTargetId: readNullableStringValue(row, "projection_target_id"),
    projectionId: readStringValue(row, "projection_id"),
    sourceEventId: readStringValue(row, "source_event_id"),
    objectId: readStringValue(row, "object_id"),
    primitiveRunId: readStringValue(row, "primitive_run_id"),
    policyDecisionId: readStringValue(row, "policy_decision_id"),
    requiredCitationPolicy: readStringValue(row, "required_citation_policy") as "strict",
    requiredPolicyClass: readStringValue(row, "required_policy_class"),
    materializationStatus: readStringValue(row, "materialization_status") as AcceleratorOutputMaterializationReceipt["materializationStatus"],
    citationPacket: readRecordValue(row, "citation_packet") as AcceleratorOutputMaterializationReceipt["citationPacket"],
    outputRef: readStringValue(row, "output_ref"),
    materializedAt: readStringValue(row, "materialized_at"),
  };
}

function toOutputRoute(row: JsonRecord): AcceleratorOutputRoute {
  return {
    schema: "accelerator.output_route",
    version: 1,
    outputRouteId: readStringValue(row, "output_route_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    projectionTargetId: readNullableStringValue(row, "projection_target_id"),
    targetKind: readStringValue(row, "target_kind") as AcceleratorOutputRoute["targetKind"],
    targetSystemId: readNullableStringValue(row, "target_system_id"),
    requiredCitationPolicy: readStringValue(row, "required_citation_policy") as "strict",
    requiredPolicyClass: readStringValue(row, "required_policy_class"),
  };
}

function toWritebackProposal(row: JsonRecord): AcceleratorWritebackProposal {
  return {
    schema: "accelerator.writeback_proposal",
    version: 1,
    proposalId: readStringValue(row, "proposal_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    targetSystemId: readStringValue(row, "target_system_id"),
    externalObjectId: readStringValue(row, "external_object_id"),
    proposedPatch: readRecordValue(row, "proposed_patch"),
    proposedPatchHash: readStringValue(row, "proposed_patch_hash"),
    policyDecisionId: readStringValue(row, "policy_decision_id"),
    primitiveRunId: readStringValue(row, "primitive_run_id"),
    projectionId: readStringValue(row, "projection_id"),
    outputReceiptId: readStringValue(row, "output_receipt_id"),
    idempotencyKey: readStringValue(row, "idempotency_key"),
    status: readStringValue(row, "status") as AcceleratorWritebackProposal["status"],
    proposedAt: readStringValue(row, "proposed_at"),
  };
}

function toWritebackApprovalPolicy(row: JsonRecord): AcceleratorWritebackApprovalPolicy {
  return {
    schema: "accelerator.writeback_approval_policy",
    version: 1,
    policyId: readStringValue(row, "policy_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    targetSystemId: readStringValue(row, "target_system_id"),
    approvalMode: readStringValue(row, "approval_mode") as AcceleratorWritebackApprovalPolicy["approvalMode"],
    status: readStringValue(row, "status") as AcceleratorWritebackApprovalPolicy["status"],
    allowedActorClasses: readArrayValue(row, "allowed_actor_classes_json") as AcceleratorWritebackApprovalPolicy["allowedActorClasses"],
    allowedActorIds: readArrayValue(row, "allowed_actor_ids_json") as AcceleratorWritebackApprovalPolicy["allowedActorIds"],
    allowedPatchFields: readArrayValue(row, "allowed_patch_fields_json") as AcceleratorWritebackApprovalPolicy["allowedPatchFields"],
    createdAt: readStringValue(row, "created_at"),
  };
}

function toWritebackValidation(row: JsonRecord): AcceleratorWritebackValidation {
  return {
    schema: "accelerator.writeback_validation",
    version: 1,
    validationId: readStringValue(row, "validation_id"),
    proposalId: readStringValue(row, "proposal_id"),
    dryRunHash: readStringValue(row, "dry_run_hash"),
    policyDecisionId: readStringValue(row, "policy_decision_id"),
    allowed: Boolean(row.allowed),
    approvalMode: readStringValue(row, "approval_mode") as AcceleratorWritebackValidation["approvalMode"],
    approvedByActorId: readNullableStringValue(row, "approved_by_actor_id"),
    approvalPolicyId: readStringValue(row, "approval_policy_id"),
    approvedAt: readStringValue(row, "approved_at"),
    validatedAt: readStringValue(row, "validated_at"),
  };
}

function toWritebackDispatch(row: JsonRecord): AcceleratorWritebackDispatch {
  return {
    schema: "accelerator.writeback_dispatch",
    version: 1,
    dispatchId: readStringValue(row, "dispatch_id"),
    proposalId: readStringValue(row, "proposal_id"),
    idempotencyKey: readStringValue(row, "idempotency_key"),
    dispatchStatus: readStringValue(row, "dispatch_status") as AcceleratorWritebackDispatch["dispatchStatus"],
    dispatchedAt: readStringValue(row, "dispatched_at"),
    failureClass: readNullableStringValue(row, "failure_class"),
  };
}

function toWritebackReceipt(row: JsonRecord): AcceleratorWritebackReceipt {
  return {
    schema: "accelerator.writeback_receipt",
    version: 1,
    receiptId: readStringValue(row, "receipt_id"),
    tenantId: readStringValue(row, "tenant_id"),
    dataPlaneId: readStringValue(row, "data_plane_id"),
    runtimeScopeId: readStringValue(row, "runtime_scope_id"),
    proposalId: readStringValue(row, "proposal_id"),
    dispatchId: readStringValue(row, "dispatch_id"),
    targetSystemId: readStringValue(row, "target_system_id"),
    externalObjectId: readStringValue(row, "external_object_id"),
    externalAckId: readNullableStringValue(row, "external_ack_id"),
    externalVersionAfter: readNullableStringValue(row, "external_version_after"),
    status: readStringValue(row, "status") as AcceleratorWritebackReceipt["status"],
    failureClass: readNullableStringValue(row, "failure_class"),
    receivedAt: readStringValue(row, "received_at"),
  };
}

function readStringValue(row: JsonRecord, key: string) {
  const value = row[key];
  if (typeof value !== "string") throw new Error(`Expected ${key} to be a string.`);
  return value;
}

function readNullableStringValue(row: JsonRecord, key: string) {
  const value = row[key];
  return typeof value === "string" ? value : null;
}

function readRecordValue(row: JsonRecord, key: string) {
  const value = row[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Expected ${key} to be a record.`);
  }
  return value as Record<string, unknown>;
}

function readNullableRecordValue(row: JsonRecord, key: string) {
  const value = row[key];
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function readArrayValue(row: JsonRecord, key: string) {
  const value = row[key];
  return Array.isArray(value) ? value : [];
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown Supabase error";
}
