import type { TenantSecurityContext } from "@/lib/accelerator/authorization";
import type {
  AcceleratorBusinessFunction,
  AcceleratorObjectProjectionRecord,
  AcceleratorPortalObject,
  AcceleratorPortalObjectClass,
  AcceleratorPortalObjectEvent,
  AcceleratorProjectionEffect,
  AcceleratorSourceEvent,
  AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import type { AcceleratorPrimitiveRunRecord } from "@/lib/accelerator/primitives";
import type {
  AcceleratorOutputMaterializationArtifact,
  AcceleratorOutputMaterializationReceipt,
  AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";
import type { PortalBlueprint, PortalBlueprintRelease } from "@/lib/accelerator/portal-builder";
import type { PortalFunctionBinding } from "@/lib/accelerator/portal-builder/function-bindings";
import type { PortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import type { AcceleratorSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";

export const ACCELERATOR_STATE_ENGINE_SCHEMA = "accelerator.state_engine";
export const ACCELERATOR_STATE_ENGINE_VERSION = 1;

export type AcceleratorStateEngineSurface =
  | "operator_workspace"
  | "member_portal"
  | "mcp"
  | "worker"
  | "api";

export type AcceleratorDataRetentionMode =
  | "hash_ref_only"
  | "redacted_summary"
  | "coarray_managed_copy";

export type AcceleratorProjectionTargetKind =
  | "portal_projection"
  | "app_runtime"
  | "mcp_resource"
  | "vector_index"
  | "report_artifact"
  | "workflow_task"
  | "notification"
  | "external_writeback"
  | "customer_app_state";

export type AcceleratorCustomerDataPlane = {
  schema: "accelerator.customer_data_plane";
  version: 1;
  dataPlaneId: string;
  tenantId: string;
  displayName: string;
  custodyMode: "customer_owned" | "coarray_managed";
  defaultRetentionMode: AcceleratorDataRetentionMode;
  createdAt: string;
};

export type AcceleratorExternalSystem = {
  schema: "accelerator.external_system";
  version: 1;
  externalSystemId: string;
  tenantId: string;
  dataPlaneId: string;
  systemKind: "airtable" | "hubspot" | "salesforce" | "sharepoint" | "drive" | "object_store" | "webhook" | "custom";
  displayName: string;
  authorityMode: "source_of_truth" | "derived_target" | "bidirectional_with_policy";
  createdAt: string;
};

export type AcceleratorRuntimeScope = {
  schema: "accelerator.runtime_scope";
  version: 1;
  runtimeScopeId: string;
  tenantId: string;
  dataPlaneId: string;
  portalId: string | null;
  displayName: string;
  defaultRetentionMode: AcceleratorDataRetentionMode;
  createdAt: string;
};

export type AcceleratorRuntimeScopeProjectionTarget = {
  schema: "accelerator.runtime_scope_projection_target";
  version: 1;
  projectionTargetId: string;
  runtimeScopeId: string;
  tenantId: string;
  targetKind: AcceleratorProjectionTargetKind;
  targetSystemId: string | null;
  portalId: string | null;
  requiredCitationPolicy: "strict";
  requiredPolicyClass: string;
  createdAt: string;
};

export type PortalInstanceRuntimeState =
  | "draft"
  | "instantiated"
  | "source_connected"
  | "object_flow_active"
  | "projection_materializing"
  | "published"
  | "degraded"
  | "suspended";

export type PortalInstanceAccessMode =
  | "relationship_tuples"
  | "selected_users"
  | "tenant_members";

export type PortalInstanceAccessPolicy = {
  schema: "accelerator.portal_instance_access_policy";
  version: 1;
  mode: PortalInstanceAccessMode;
  loginSurface: "member_portal";
  allowTenantAdmins: boolean;
  selectedUserIds: readonly string[];
  requiredRelationship: {
    relation: "can_read" | "can_write";
    objectType: "portal" | "portal_object";
  };
  createdFrom: "operator_selection" | "runtime_default" | "template_default";
};

export type PortalMemberSetupStep =
  | "login"
  | "profile_form"
  | "source_ingestion"
  | "portal_setup"
  | "widget_actions";

export type AcceleratorTenantPortalAppHierarchySubblock = {
  subblockId: string;
  path: string;
  parent: "widget" | string;
  tokenRoot: string;
  cardinality: "one" | "many";
  renderTarget: string;
};

export type AcceleratorTenantPortalAppHierarchyBlock = {
  blockId: string;
  instanceId: string;
  widgetId: string;
  pageId: string;
  appCategory: string;
  appCategoryLabel: string;
  surfaces: readonly ["compact", "sidebar", "workspace"];
  dataRoots: readonly string[];
  actionRoot: string;
  sharedAcrossPortals: boolean;
  syncMode: string;
  contractLanguageHash: string | null;
  subblocks: readonly AcceleratorTenantPortalAppHierarchySubblock[];
};

export type AcceleratorTenantPortalAppHierarchy = {
  schema: "accelerator.tenant_portal_app_hierarchy";
  version: 1;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  pages: readonly {
    pageId: string;
    title: string;
    route: string;
    layoutKind: string;
    blocks: readonly AcceleratorTenantPortalAppHierarchyBlock[];
  }[];
  blockCount: number;
  subblockCount: number;
  sharedWidgetInstanceIds: readonly string[];
};

export type AcceleratorTenantSharedWidgetSyncPolicy = {
  schema: "accelerator.tenant_shared_widget_sync_policy";
  version: 1;
  strategy: "shared_content_to_portal_projection";
  releaseScoped: true;
  widgets: readonly {
    widgetId: string;
    instanceIds: readonly string[];
    audienceFilterRequired: boolean;
    updateMode: string;
    sourceRoots: readonly string[];
  }[];
  routes: readonly ("content.publish" | "audience.filter" | "projection.materialize" | "read_receipt.record")[];
};

export type AcceleratorTenantPortalMemberInstantiationSourceIntake = {
  schema: "accelerator.tenant_portal_member_instantiation_source_intake";
  version: 1;
  actor: "registered_member";
  requiredBeforePortalObjectActivation: true;
  intakePlanId: string;
  questionnaireId: string;
  questionnaireSlug: string;
  blockStringHash: string;
  sourceMappingIds: readonly string[];
  sourceKinds: readonly AcceleratorSourceKind[];
  submitRoute: string;
  submitMethod: "POST";
  submissionPrimitive: "accelerator.source.capture";
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
  businessFunctionIds: readonly string[];
  plan: AcceleratorSolutionSourceIntakePlan;
};

export type AcceleratorPortalAppArtifactRecord = {
  schema: "accelerator.portal_app_artifact_record";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: "json_runtime_bundle" | "zip_object_store_bundle";
  bundleHash: string;
  storageStatus: "stored";
  storageProvider: "memory" | "filesystem" | "external";
  objectStoreBucket: string;
  objectStoreKey: string;
  objectStoreUri: string;
  archiveMediaType: "application/zip" | "application/json";
  archiveByteLength: number;
  archiveSha256: string;
  archivePromotedAt: string;
  rollbackPointer: string | null;
  files: readonly Record<string, unknown>[];
  installPlan: Record<string, unknown>;
  backupRestoreManifest: Record<string, unknown>;
  createdAt: string;
};

export type AcceleratorPortalMemberAccessJobRecord = {
  schema: "accelerator.portal_member_access_job_record";
  version: 1;
  accessJobId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  jobKind: "invite" | "membership" | "relationship_tuple";
  targetUserId: string;
  email: string | null;
  idempotencyKey: string;
  status: "pending" | "completed" | "failed";
  payload: Record<string, unknown>;
  createdAt: string;
  completedAt: string | null;
};

export type AcceleratorSharedWidgetSyncJobRecord = {
  schema: "accelerator.shared_widget_sync_job_record";
  version: 1;
  syncJobId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  widgetId: string;
  instanceId: string;
  idempotencyKey: string;
  audienceFilterRequired: boolean;
  sourceRoots: readonly string[];
  routes: readonly string[];
  status: "pending" | "completed" | "failed";
  createdAt: string;
  completedAt: string | null;
};

export type AcceleratorTenantPortalAppRuntime = {
  schema: "accelerator.tenant_portal_app_runtime";
  version: 1;
  appId: string;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  blueprintId: string;
  blueprintReleaseId: string;
  contractLanguage: {
    manifestHash: string;
    blockLanguageCount: number;
    requiredSurfaces: readonly ["compact", "sidebar", "workspace"];
  };
  hierarchy: AcceleratorTenantPortalAppHierarchy;
  login: {
    surface: "member_portal";
    accessPolicy: PortalInstanceAccessPolicy;
    selectedUserCount: number;
  };
  memberSetup: {
    steps: readonly PortalMemberSetupStep[];
    formPrimitive: "accelerator.request.create";
    ingestionPrimitive: "accelerator.source.capture";
    portalSetupPrimitive: "accelerator.portal.instantiate_solution";
    sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake | null;
  };
  provisioning: {
    supportsManyPortalInstances: true;
    idempotencyScope: "tenant:portal:release";
    maxSelectedUsersPerBatch: number;
    releaseScoped: true;
  };
  security: {
    draftReadsAllowed: false;
    requiresRelationshipCheck: true;
    allowTenantAdmins: boolean;
  };
  sharedWidgets: AcceleratorTenantSharedWidgetSyncPolicy;
};

export type PortalObjectRuntimeState =
  | "candidate"
  | "active"
  | "review_required"
  | "merged"
  | "archived"
  | "projection_stale";

export type PortalRuntimeTransitionType =
  | "portal.instantiated"
  | "source_event.captured"
  | "object.candidate_created"
  | "object.activated"
  | "business_function.started"
  | "business_function.completed"
  | "projection.queued"
  | "projection.materialized"
  | "projection.failed"
  | "security.denied"
  | "operator.review_required";

export type AcceleratorStateEngineContext = {
  tenantContext: TenantSecurityContext;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: AcceleratorProjectionTargetKind | null;
  projectionTargetIdsByKind?: Partial<Record<AcceleratorProjectionTargetKind, string>>;
  releaseId: string;
  surface: AcceleratorStateEngineSurface;
};

export type AcceleratorPortalInstance = {
  schema: "accelerator.portal_instance";
  version: 1;
  portalInstanceId: string;
  tenantId: string;
  portalId: string;
  solutionId: string;
  solutionSlug: string;
  blueprintId: string;
  blueprintReleaseId: string;
  runtimeState: PortalInstanceRuntimeState;
  accessPolicy: PortalInstanceAccessPolicy;
  selectedUserCount: number;
  appRuntime?: AcceleratorTenantPortalAppRuntime | null;
  instantiatedBy: string | null;
  instantiatedAt: string;
};

export type AcceleratorReleaseGraphNodeType =
  | "solution_release"
  | "portal_blueprint_release"
  | "primitive_release"
  | "business_function"
  | "object_schema"
  | "source_mapping"
  | "connector_binding"
  | "widget_projection_contract"
  | "widget_runtime_contract"
  | "mcp_resource";

export type AcceleratorReleaseGraphNode = {
  nodeId: string;
  nodeType: AcceleratorReleaseGraphNodeType;
  version: string;
  ref: string;
  metadata: Record<string, unknown>;
};

export type AcceleratorReleaseGraph = {
  schema: "accelerator.release_graph";
  version: 1;
  releaseGraphId: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  releaseId: string;
  nodes: readonly AcceleratorReleaseGraphNode[];
  boundAt: string;
};

export type AcceleratorRuntimeStateTransition = {
  schema: "accelerator.runtime_state_transition";
  version: 1;
  transitionId: string;
  transitionType: PortalRuntimeTransitionType;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  releaseId: string;
  sourceEventId: string | null;
  objectId: string | null;
  primitiveRunId: string | null;
  occurredAt: string;
  metadata: Record<string, unknown>;
};

export type AcceleratorProjectionOutboxItem = {
  schema: "accelerator.projection_outbox_item";
  version: 1;
  outboxItemId: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  projectionTargetId?: string | null;
  projectionTargetKind?: AcceleratorProjectionTargetKind | null;
  releaseId: string;
  sourceEventId: string;
  objectId: string;
  primitiveRunId: string;
  businessFunctionId: string;
  effect: AcceleratorProjectionEffect;
  status: "pending" | "materialized" | "failed";
  createdAt: string;
  materializedAt: string | null;
};

export type PortalRuntimeSnapshot = {
  schema: "accelerator.portal_runtime_snapshot";
  version: 1;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  releaseId: string;
  portalInstance: AcceleratorPortalInstance | null;
  releaseGraph: AcceleratorReleaseGraph | null;
  sourceEvents: readonly AcceleratorSourceEvent[];
  objects: readonly AcceleratorPortalObject[];
  objectEvents: readonly AcceleratorPortalObjectEvent[];
  projectionOutbox: readonly AcceleratorProjectionOutboxItem[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  sourcePayloadRefs: readonly import("@/lib/accelerator/external-authority").AcceleratorSourcePayloadRef[];
  outputRoutes: readonly AcceleratorOutputRoute[];
  outputReceipts: readonly AcceleratorOutputMaterializationReceipt[];
  writebackProposals: readonly import("@/lib/accelerator/writeback").AcceleratorWritebackProposal[];
  writebackReceipts: readonly import("@/lib/accelerator/writeback").AcceleratorWritebackReceipt[];
  transitions: readonly AcceleratorRuntimeStateTransition[];
  appArtifacts: readonly AcceleratorPortalAppArtifactRecord[];
  memberAccessJobs: readonly AcceleratorPortalMemberAccessJobRecord[];
  sharedWidgetSyncJobs: readonly AcceleratorSharedWidgetSyncJobRecord[];
};

export type InstantiatePortalSolutionInput = {
  solutionId: string;
  solutionSlug: string;
  portalId?: string | null;
  blueprint: PortalBlueprint;
  blueprintRelease: PortalBlueprintRelease;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  connectorBindings?: readonly AcceleratorConnectorBindingInput[];
  sourceIntakePlan?: AcceleratorSolutionSourceIntakePlan | null;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  instantiatedAt?: string | null;
};

export type InstantiatePortalSolutionOutput = {
  schema: "accelerator.portal.instantiate_solution.output";
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
  transition: AcceleratorRuntimeStateTransition;
  primitiveRunId: string;
};

export type AcceleratorConnectorBindingInput = {
  bindingId: string;
  sourceKind: AcceleratorSourceKind;
  displayName: string;
  connectionState: "connected" | "needs_credentials" | "disabled";
  primitiveRoute: "accelerator.source.capture";
  metadata?: Record<string, unknown>;
};

export type IngestPortalSourceEventInput = {
  sourceKind: AcceleratorSourceKind;
  normalizedPayload?: Record<string, unknown> | null;
  externalId?: string | null;
  externalAuthorityRef?: {
    externalSystemId: string;
    externalObjectId: string;
    objectClass?: string | null;
    sourceVersion?: string | null;
    authorityRuleSetId?: string | null;
    signature?: string | null;
  } | null;
  occurredAt?: string | null;
  acceptedAt?: string | null;
  rawPayloadRef?: string | null;
  customerRawPayloadRef?: string | null;
  customerRawPayloadHash?: string | null;
  payloadStoragePolicy?: AcceleratorDataRetentionMode | null;
  redactedPayloadPreview?: Record<string, unknown> | null;
};

export type AdvancePortalObjectStateInput = {
  sourceEvent: AcceleratorSourceEvent;
  objectClass: AcceleratorPortalObjectClass;
  canonicalFields?: Record<string, unknown>;
};

export type RunPortalBusinessFunctionInput = {
  object: AcceleratorPortalObject;
  sourceEvent: AcceleratorSourceEvent;
  businessFunctionId: string;
  input?: Record<string, unknown>;
  patch?: Record<string, unknown>;
  occurredAt?: string | null;
};

export type RunPortalBusinessFunctionResult = {
  businessFunction: AcceleratorBusinessFunction;
  primitiveRunId: string;
  primitiveOutput: Record<string, unknown>;
  object: AcceleratorPortalObject;
  objectEvent: AcceleratorPortalObjectEvent;
  outboxItems: readonly AcceleratorProjectionOutboxItem[];
};

export type MaterializeProjectionEffectsResult = {
  projections: readonly AcceleratorObjectProjectionRecord[];
  transitions: readonly AcceleratorRuntimeStateTransition[];
  outputReceipts: readonly AcceleratorOutputMaterializationReceipt[];
  outputArtifacts: readonly AcceleratorOutputMaterializationArtifact[];
};

export type StateEnginePrimitiveRunRecord = Pick<
  AcceleratorPrimitiveRunRecord,
  "runId" | "primitiveId" | "tenantId" | "portalId" | "status" | "idempotencyKey"
>;
