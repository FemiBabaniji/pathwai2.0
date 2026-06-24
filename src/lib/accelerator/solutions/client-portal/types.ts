import type { AcceleratorPortalAppProvisioningWorkflowResult } from "@/lib/accelerator/orchestration/temporal/client";
import type { AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { PortalBlockInstance, PortalBlueprint, PortalBlueprintKind, PortalBlueprintRelease, PortalBuilderPrimitiveRoutePlan, PortalFunctionBinding, PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import type { AcceleratorQuestionnaireSection } from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorConnectorBindingInput, AcceleratorPortalInstance, AcceleratorReleaseGraph, AcceleratorTenantPortalAppRuntime } from "@/lib/accelerator/state-engine";
import type { ClientPortalSolutionMetricContract } from "../metric-contracts";

export type ClientPortalSolutionStatus =
  | "draft"
  | "validated"
  | "publishing"
  | "published"
  | "instantiated"
  | "failed"
  | "archived";

export type ClientPortalSolutionValidationCheck = {
  id: string;
  status: "pass" | "fail";
  summary: string;
};

export type ClientPortalSolutionValidation = {
  ok: boolean;
  checkedAt: string;
  checks: readonly ClientPortalSolutionValidationCheck[];
  routePlan: PortalBuilderPrimitiveRoutePlan;
};

export type ClientPortalSolutionDraft = {
  solutionDesignSessionId: string;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  title: string;
  solutionType: PortalBlueprintKind;
  objectClass: AcceleratorPortalObjectClass;
  status: ClientPortalSolutionStatus;
  portalId: string | null;
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  blueprintRelease: PortalBlueprintRelease | null;
  portalInstance: AcceleratorPortalInstance | null;
  releaseGraph: AcceleratorReleaseGraph | null;
  validation: ClientPortalSolutionValidation;
  metricContracts: readonly ClientPortalSolutionMetricContract[];
  metadata: Record<string, unknown>;
  createdBy: string | null;
  updatedBy: string | null;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CreateClientPortalSolutionDraftInput = {
  tenantId: string;
  actorUserId: string | null;
  title?: string | null;
  solutionSlug?: string | null;
  solutionType?: PortalBlueprintKind | null;
  objectClass?: AcceleratorPortalObjectClass | null;
  selectedWidgetIds?: readonly string[] | null;
  sourceKinds?: readonly AcceleratorSourceKind[] | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  metadata?: Record<string, unknown> | null;
  generatedAt?: string | null;
};

export type PublishClientPortalSolutionDraftResult = {
  draft: ClientPortalSolutionDraft;
  published: {
    release: PortalBlueprintRelease;
    blueprint: PortalBlueprint;
    liveProjectionScope: {
      releaseId: string;
      blueprintHash: string;
      readsDraft: false;
    };
  };
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
  primitiveRunId: string;
  validation: ClientPortalSolutionValidation;
};

export type PublishClientPortalSolutionDraftWithTemporalResult = PublishClientPortalSolutionDraftResult & {
  temporal: {
    workflowId: string;
    runId: string | null;
    workflowType: "accelerator.workflow.portal_app_provisioning";
    taskQueue: string;
    started: boolean;
    attached: boolean;
    attachedExecution: unknown | null;
  };
  provisioning: {
    generatedAppHref: string;
    workflowResult: AcceleratorPortalAppProvisioningWorkflowResult;
  };
};

export type ClientPortalSolutionConnectorSummary = {
  bindingId: string;
  sourceKind: AcceleratorSourceKind;
  displayName: string;
  connectionState: AcceleratorConnectorBindingInput["connectionState"];
  primitiveRoute: AcceleratorConnectorBindingInput["primitiveRoute"];
};

export type ClientPortalSolutionDataSourceSummary = {
  mappingId: string;
  portalId: string | null;
  objectClass: AcceleratorPortalObjectClass;
  sourceKind: AcceleratorSourceKind;
  connectorId: string | null;
  connectorAuthMode: string | null;
  bindingId: string | null;
  displayName: string;
  connectionState: AcceleratorConnectorBindingInput["connectionState"] | "missing";
  primitiveRoute: AcceleratorConnectorBindingInput["primitiveRoute"] | null;
  configuredBy: string | null;
  credentialsRef: string | null;
  sourceRef: string | null;
  intakePlanId: string | null;
  intakeQuestionnaireId: string | null;
  intakeContractId: string | null;
  intakeRequestBlockId: string | null;
  intakeBlockStringHash: string | null;
  widgetRequirementCount: number;
  instantiationRequirementId: string | null;
};

export type ClientPortalSolutionSummary = {
  solutionDesignSessionId: string;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  title: string;
  solutionType: PortalBlueprintKind;
  objectClass: AcceleratorPortalObjectClass;
  status: ClientPortalSolutionStatus;
  portalId: string | null;
  blueprintId: string;
  blueprintReleaseId: string | null;
  selectedWidgetIds: readonly string[];
  sourceKinds: readonly AcceleratorSourceKind[];
  functionBindingIds: readonly string[];
  connectorBindings: readonly ClientPortalSolutionConnectorSummary[];
  dataSources: readonly ClientPortalSolutionDataSourceSummary[];
  metricContracts: readonly ClientPortalSolutionMetricContract[];
  validation: ClientPortalSolutionValidation;
  publishedAt: string | null;
  updatedAt: string | null;
};

export type ClientPortalSolutionEditorPayload = Omit<ClientPortalSolutionSummary, "connectorBindings"> & {
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  blueprintRelease: PortalBlueprintRelease | null;
  portalInstance: AcceleratorPortalInstance | null;
  releaseGraph: AcceleratorReleaseGraph | null;
  metadata: Record<string, unknown>;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | null;
};

export type ClientPortalSolutionDraftUpdate = {
  title?: string | null;
  selectedWidgetIds?: readonly string[] | null;
  sourceKinds?: readonly AcceleratorSourceKind[] | null;
  blockInstances?: readonly PortalBlockInstance[] | null;
  sourceMappings?: readonly PortalSourceMapping[] | null;
  sourceIntakeSections?: readonly AcceleratorQuestionnaireSection[] | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  layout?: PortalBlueprint["pages"][number]["layout"] | null;
  metricContracts?: readonly ClientPortalSolutionMetricContract[] | null;
  metadata?: Record<string, unknown> | null;
  updatedAt?: string | null;
};
