import type {
  AcceleratorSolutionWidgetDataMappingContract,
  AcceleratorSolutionWidgetLogicContract,
  AcceleratorSolutionWidgetOpenBehavior,
  AcceleratorSolutionWidgetPrimitiveAction,
  AcceleratorSolutionWidgetRuntimeKind,
  AcceleratorSolutionWidgetSurfaceConfiguration,
  AcceleratorSolutionWidgetUiContract,
  AcceleratorSolutionWidgetVariationContract,
} from "./solution-widget-contracts";
import type {
  AcceleratorWidgetAppCategory,
  AcceleratorWidgetAppManifest,
} from "@/lib/accelerator/portfolio/widget-app-manifest";
import type { AcceleratorSolutionBuilderStage } from "./solutions-routes";
import type {
  AcceleratorSolutionMetricContractRow,
  AcceleratorSolutionPortalBlockDesignerState,
} from "./solution-designer-contracts";

export type {
  AcceleratorSolutionBlockContractLanguage,
  AcceleratorSolutionMetricContractRow,
  AcceleratorSolutionPortalBlockDesignerState,
  AcceleratorWorkspaceIconKey,
  AcceleratorWorkspaceIconTone,
  AcceleratorWorkspacePortalPreviewFrame,
  AcceleratorWorkspacePreviewBlock,
  AcceleratorWorkspacePreviewGridCell,
  AcceleratorWorkspacePreviewRunSummary,
  AcceleratorWorkspaceTemporalRouteSummary,
} from "./solution-designer-contracts";

export type AcceleratorSolutionsWorkspaceBackendState = {
  apiBasePath: "/api/admin/accelerator/solutions";
  configured: boolean;
  error: string | null;
  primitiveMap: readonly {
    endpoint: string;
    method: "GET" | "PATCH" | "POST";
    primitive: string;
  }[];
  tenantApiPath: "/api/admin/accelerator/tenants";
};

export type AcceleratorSolutionAvailableWidget = {
  allowedSurfaces: readonly string[];
  blockId: string;
  builderConfigSchema: string;
  category: string;
  appCategory: AcceleratorWidgetAppCategory;
  appCategoryLabel: string;
  appManifest: AcceleratorWidgetAppManifest;
  dataMappingContract: AcceleratorSolutionWidgetDataMappingContract;
  label: string;
  logicContract: AcceleratorSolutionWidgetLogicContract;
  ownsCanonicalData: false;
  openBehavior: AcceleratorSolutionWidgetOpenBehavior;
  primitiveActionBindings: readonly AcceleratorSolutionWidgetPrimitiveAction[];
  projectionPrimitiveId: string;
  renderBoundary: "react_component_registry";
  runtimeFieldPaths: readonly string[];
  runtimeKind: AcceleratorSolutionWidgetRuntimeKind;
  sourceBindingKinds: readonly string[];
  surfaceConfigurations: readonly AcceleratorSolutionWidgetSurfaceConfiguration[];
  supportsExpandedSurface: boolean;
  supportedObjectClasses: readonly string[];
  uiContract: AcceleratorSolutionWidgetUiContract;
  variationContract: AcceleratorSolutionWidgetVariationContract;
  workspaceRoute: string | null;
  widgetId: string;
};

export type AcceleratorSolutionRoutePlan = {
  instantiate: {
    businessFunctionId?: string;
    primitiveId: string;
  };
  liveReadsDraft?: boolean;
  runtimeReads?: readonly string[];
};

export type AcceleratorSolutionBlockInstance = {
  blockId: string;
  config?: Record<string, unknown>;
  dataBinding?: {
    objectClass?: string | null;
    projectionPrimitiveId?: string | null;
    releaseScoped?: boolean | null;
    sourceBindingKind?: string | null;
  } | null;
  instanceId: string;
  pageId?: string;
  style?: {
    sizePreset?: string | null;
  } | null;
  visibility?: Record<string, unknown> | null;
  widgetId: string;
};

export type AcceleratorSolutionSourceMapping = {
  fieldMappings: readonly {
    identity?: boolean;
    objectField: string;
    required?: boolean;
    sourceField?: string;
  }[];
  mappingId: string;
  mappingScope?: string | null;
  objectClass?: string;
  portalId?: string | null;
  requireSourceEventBeforeObjectWrite?: boolean;
  sourceKind: string;
};

export type AcceleratorSolutionEditorPayload = {
  solutionDesignSessionId: string;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  blueprintId: string;
  blueprintReleaseId: string | null;
  title: string;
  solutionType: string;
  objectClass: string;
  status: string;
  portalId: string | null;
  selectedWidgetIds: readonly string[];
  sourceKinds: readonly string[];
  blueprint: {
    blockInstances: readonly AcceleratorSolutionBlockInstance[];
    functionBindingIds?: readonly string[];
    objectClass: string;
    pages: readonly {
      layout?: unknown;
      pageId: string;
      title?: string | null;
    }[];
    portalKind: string;
    sourceMappingIds?: readonly string[];
  };
  sourceMappings: readonly AcceleratorSolutionSourceMapping[];
  functionBindings: readonly {
    actionId?: string;
    allowedObjectClasses?: readonly string[];
    bindingId?: string;
    blockId?: string;
    businessFunctionId?: string;
    primitiveId?: string;
    runtimeOnly?: boolean;
    workflowBlockType?: string;
  }[];
  connectorBindings: readonly unknown[];
  metricContracts: readonly AcceleratorSolutionMetricContractRow[];
  blueprintRelease: unknown | null;
  portalInstance: unknown | null;
  releaseGraph: unknown | null;
  validation: {
    checkedAt?: string;
    checks?: readonly {
      id: string;
      status: "fail" | "pass";
      summary: string;
    }[];
    ok: boolean;
    routePlan: AcceleratorSolutionRoutePlan;
  };
  metadata: Record<string, unknown>;
  createdBy: string | null;
  updatedBy: string | null;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorSolutionsWorkspaceClientPortalState = {
  availableSourceKinds: readonly string[];
  availableWidgets: readonly AcceleratorSolutionAvailableWidget[];
  solutions: readonly AcceleratorSolutionEditorPayload[];
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
};

export type AcceleratorSolutionsTenantOption = {
  domains: readonly AcceleratorTenantDomainProvisioningSummary[];
  initials: string;
  tenantEnvironment: "production" | "demo";
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
};

export type AcceleratorTenantDomainProvisioningSummary = {
  dnsTarget: string | null;
  hostname: string;
  isPrimary: boolean;
  kind: "custom" | "subdomain";
  sslStatus: "active" | "failed" | "pending";
  verificationToken: string | null;
  verifiedAt: string | null;
};

export type AcceleratorSolutionBuilderGateAudit = {
  evidence: string;
  gateId: string;
  label: string;
  status: "blocked" | "closed";
};

export type AcceleratorGeneratedAppArtifactSummary = {
  appSlug: string | null;
  artifactId: string | null;
  artifactStatus: "generated" | "published" | "archived" | null;
  completedAt: string | null;
  displayStatus: "archived" | "failed" | "generated" | "published" | "started" | "succeeded" | "unknown";
  errorMessage: string | null;
  functionId: string;
  generatedAt: string | null;
  invocationId: string;
  lastRunAt: string | null;
  logs: readonly string[];
  mcpToolName: string | null;
  operatorRoutePath: string | null;
  outputRef: string | null;
  profileCount: number | null;
  routePath: string | null;
  runStatus: "started" | "succeeded" | "failed" | null;
  scope: {
    label: string;
    managedObjectId: string | null;
    memberId: string | null;
    primitiveRunId: string | null;
  };
  startedAt: string | null;
};

export type AcceleratorSolutionsWorkspacePageData = {
  generatedAt: string;
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  tenantName: string;
  tenantSlug: string;
  solutionsHref: string;
  archetypes: readonly unknown[];
  selectedSession: Record<string, unknown>;
  workspaceModules: readonly unknown[];
  blueprint: Record<string, unknown>;
  portalBuilder: Record<string, unknown>;
  buildSlice: Record<string, unknown>;
  sourceWirings: readonly unknown[];
  nudgeRule: Record<string, unknown>;
  functionStudio: Record<string, unknown>;
  gateAudits: readonly AcceleratorSolutionBuilderGateAudit[];
  backend: AcceleratorSolutionsWorkspaceBackendState;
  clientPortal: AcceleratorSolutionsWorkspaceClientPortalState;
  generatedArtifacts: readonly AcceleratorGeneratedAppArtifactSummary[];
};

export type AcceleratorSolutionDesignWorkspacePageData = {
  availableWidgets: readonly AcceleratorSolutionAvailableWidget[];
  backend: AcceleratorSolutionsWorkspaceBackendState;
  builder: AcceleratorSolutionPortalBlockDesignerState | null;
  designHref: string;
  error: string | null;
  generatedAt: string;
  initialPortalPreviewOpen: boolean;
  previewObject: AcceleratorSolutionPortalPreviewObject | null;
  solution: AcceleratorSolutionEditorPayload | null;
  solutionsHref: string;
  stage: AcceleratorSolutionBuilderStage;
  stageHrefs: Record<AcceleratorSolutionBuilderStage, string>;
  tenantName: string;
  tenantSlug: string;
};

export type AcceleratorSolutionPortalPreviewObject = {
  company: string | null;
  displayName: string;
  firstName: string;
  initials: string;
  managedObjectId: string;
  memberId: string | null;
  objectClass: string;
  role: string | null;
  stage: string | null;
  state: string | null;
  updatedAt: string | null;
};
