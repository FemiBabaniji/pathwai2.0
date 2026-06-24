import type {
  AcceleratorSolutionWidgetDataMappingContract,
  AcceleratorSolutionWidgetDataMappingMode,
  AcceleratorSolutionWidgetOpenBehavior,
  AcceleratorSolutionWidgetRuntimeKind,
  AcceleratorSolutionWidgetSurfaceConfiguration,
} from "./solution-widget-contracts";
import type {
  PortalBlockRuntimeLanguage,
  PortalBlockRuntimeLanguageCompilation,
} from "@/lib/accelerator/portal-builder/block-runtime-language";
import type { AcceleratorWidgetAppCategory } from "@/lib/accelerator/portfolio/widget-app-manifest";

export type AcceleratorWorkspaceIconKey =
  | "activity"
  | "document"
  | "metric"
  | "plug"
  | "send"
  | "square"
  | "wallet";

export type AcceleratorWorkspaceIconTone =
  | "accent"
  | "coral"
  | "default"
  | "info"
  | "success"
  | "warning";

export type AcceleratorSolutionBlockContractLanguage = Pick<
  PortalBlockRuntimeLanguage,
  | "action"
  | "canon_bank"
  | "data_bank"
  | "input"
  | "language_hash"
  | "projection_runtime"
  | "render"
  | "render_surfaces"
  | "runtime_dsl"
  | "schema"
  | "source"
  | "subblocks"
  | "summary"
  | "version"
  | "widget"
> & {
  compiled: PortalBlockRuntimeLanguageCompilation;
};

export type AcceleratorWorkspacePreviewGridCell = {
  contractLanguage: AcceleratorSolutionBlockContractLanguage;
  gridSystem: "accelerator.portal.grid_v1";
  order: number;
  sizePreset: string;
  spans: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
};

export type AcceleratorWorkspacePreviewBlock = {
  body?: string;
  caption?: string;
  gridCell: AcceleratorWorkspacePreviewGridCell;
  iconKey: AcceleratorWorkspaceIconKey;
  id: string;
  items?: readonly {
    checked?: boolean;
    label: string;
    value: string;
  }[];
  kind: "list" | "metric" | "trend";
  layoutSize?: "chart" | "full" | "metric" | "wide";
  mappingItems?: readonly {
    label: string;
    value: string;
  }[];
  mappingSummary: string;
  mappingMode: AcceleratorSolutionWidgetDataMappingMode;
  primitive: string;
  surfaceBehavior: {
    openBehavior: AcceleratorSolutionWidgetOpenBehavior;
    supportsExpandedSurface: boolean;
    workspaceRoute: string | null;
  };
  sourceBindingKind: string;
  title: string;
  tone: AcceleratorWorkspaceIconTone;
  value?: string;
  widgetId: string;
};

export type AcceleratorWorkspacePreviewRunSummary = {
  blueprintHash: string;
  blueprintId: string;
  previewRunId: string;
  projectionCount: number;
  releaseScoped: false;
  sampleObjectId: string;
};

export type AcceleratorSolutionMetricContractRow = {
  activityName: "write_metric_snapshot";
  contractId: string;
  description: string;
  evaluatedBy: string;
  metricKey: string;
  operator: "gte" | "lte";
  primitive: "accelerator.solution.define_metrics";
  recordState: "persisted" | "proposed";
  requiredForPublish: boolean;
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
  threshold: string;
  title: string;
  tone: AcceleratorWorkspaceIconTone;
  writesTo: "solution_metric_contracts";
};

export type AcceleratorWorkspaceTemporalRouteSummary = {
  activities: readonly string[];
  blueprintId: string;
  blueprintReleaseId: string | null;
  contractLanguageManifestHash: string;
  failureRecordTargets: readonly string[];
  taskQueue: string;
  workflowId: string;
  workflowType: string;
};

export type AcceleratorWorkspacePortalPreviewFrame = {
  memberInitials: string;
  memberName: string;
  memberRole: string;
  subtitle: string;
  tenantName: string;
  title: string;
};

export type AcceleratorSolutionPortalBlockDesignerState = {
  objectClass: string;
  pageTitle: string;
  audienceFields: readonly {
    label: string;
    mono: boolean;
    value: string;
  }[];
  sourceRows: readonly {
    count: string;
    iconKey: AcceleratorWorkspaceIconKey;
    iconTone: AcceleratorWorkspaceIconTone;
    id: string;
    label: string;
    metadata: string;
    objectFields: readonly string[];
    suggestedQuestionGroups: readonly {
      fields: readonly string[];
      id: string;
      title: string;
      widgetId: string;
    }[];
    status: string;
    tone: "default" | "success" | "warning";
    widgetId: string | null;
  }[];
  blockSummary: {
    awaitingSchema: number;
    fullyBound: number;
    total: number;
  };
  blockRows: readonly {
    active: boolean;
    actionCount: number;
    actionPrimitiveIds: readonly string[];
    blockId: string;
    builderConfigSchema: string;
    appCategory: AcceleratorWidgetAppCategory | null;
    appCategoryLabel: string | null;
    contractLanguage: AcceleratorSolutionBlockContractLanguage;
    contractPrimitive: string;
    dataMappingPaths: readonly string[];
    iconKey: AcceleratorWorkspaceIconKey;
    iconTone: AcceleratorWorkspaceIconTone;
    id: string;
    instantiationQuestionGroups: AcceleratorSolutionWidgetDataMappingContract["instantiationQuestionGroups"];
    label: string;
    mappingMode: AcceleratorSolutionWidgetDataMappingMode;
    order: number;
    openBehavior: AcceleratorSolutionWidgetOpenBehavior;
    renderBoundary: string;
    runtimeFieldPaths: readonly string[];
    runtimeKind: AcceleratorSolutionWidgetRuntimeKind;
    sourceBindingKind: string;
    size: string;
    supportsExpandedSurface: boolean;
    widgetId: string;
    workspaceRoute: string | null;
  }[];
  availableBlockRows: readonly {
    actionCount: number;
    allowedSurfaces: readonly string[];
    appCategory: AcceleratorWidgetAppCategory;
    appCategoryLabel: string;
    builderConfigSchema: string;
    contractPrimitive: string;
    instantiationQuestionGroups: AcceleratorSolutionWidgetDataMappingContract["instantiationQuestionGroups"];
    surfaceConfigurations: readonly AcceleratorSolutionWidgetSurfaceConfiguration[];
    id: string;
    label: string;
    mappingMode: AcceleratorSolutionWidgetDataMappingMode;
    primitive: string;
    renderBoundary: string;
    runtimeFieldPaths: readonly string[];
    runtimeKind: AcceleratorSolutionWidgetRuntimeKind;
    openBehavior: AcceleratorSolutionWidgetOpenBehavior;
    supportsExpandedSurface: boolean;
    workspaceRoute: string | null;
  }[];
  portalPreview: AcceleratorWorkspacePortalPreviewFrame;
  previewBlocks: readonly AcceleratorWorkspacePreviewBlock[];
  metricContracts: readonly AcceleratorSolutionMetricContractRow[];
  previewRun: AcceleratorWorkspacePreviewRunSummary;
  runtimeRoutes: {
    instantiateBusinessFunctionId: string | null;
    instantiatePrimitiveId: string;
    liveReadsDraft: boolean;
    readLineageTimelinePrimitiveId: "accelerator.lineage.read_timeline";
    readRuntimeSnapshotPrimitiveId: "accelerator.snapshot.read_runtime";
    materializeProjectionPrimitiveId: "accelerator.projection.materialize_outbox";
    publishPrimitiveId: "accelerator.release.bind_graph";
  };
  temporalRoute: AcceleratorWorkspaceTemporalRouteSummary;
};
