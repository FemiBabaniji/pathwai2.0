import type { PortalBuilderBlockInstantiationQuestionGroup } from "@/lib/accelerator/portal-builder/question-contracts";

export type AcceleratorSolutionWidgetRuntimeKind =
  | "action_workflow"
  | "descriptive_read_model";

export type AcceleratorSolutionWidgetDataMappingMode =
  | "ai_enriched"
  | "direct";

export type AcceleratorSolutionWidgetOpenBehavior =
  | "drilldown"
  | "none"
  | "workspace";

export type AcceleratorSolutionWidgetUiContract = {
  allowedSurfaces: readonly string[];
  openBehavior: AcceleratorSolutionWidgetOpenBehavior;
  renderBoundary: "react_component_registry";
  surfaceConfigurations: readonly AcceleratorSolutionWidgetSurfaceConfiguration[];
  shell: {
    desktopBand: string;
    mobileColumnSpan: 1 | 2;
    mobilePriority: number | null;
  };
  supportsExpandedSurface: boolean;
  workspaceRoute: string | null;
};

export type AcceleratorSolutionWidgetLogicContract = {
  ownsCanonicalData: false;
  primitiveActionBindings: readonly AcceleratorSolutionWidgetPrimitiveAction[];
  projectionPrimitiveId: string;
  runtimeKind: AcceleratorSolutionWidgetRuntimeKind;
};

export type AcceleratorSolutionWidgetPrimitiveAction = {
  actionId: string;
  businessFunctionId: string | null;
  primitiveId: string;
};

export type AcceleratorSolutionWidgetVariationContract = {
  defaultSurfaceTitle: string;
  drilldownSurfaceTitle: string | null;
  dropdownSurfaceTitle: string | null;
  layoutSlot: string;
};

export type AcceleratorSolutionWidgetDataMappingContract = {
  aiEnrichmentAllowed: boolean;
  aiEnrichmentPaths: readonly string[];
  availableMappingModes: readonly AcceleratorSolutionWidgetDataMappingMode[];
  defaultMappingMode: AcceleratorSolutionWidgetDataMappingMode;
  directPaths: readonly string[];
  instantiationQuestionGroups: readonly AcceleratorSolutionWidgetInstantiationQuestionGroup[];
  sourceBindingKinds: readonly string[];
};

export type AcceleratorSolutionWidgetInstantiationQuestionGroup = PortalBuilderBlockInstantiationQuestionGroup;

export type AcceleratorSolutionWidgetSurfaceConfiguration = {
  instantiationQuestionGroups: readonly AcceleratorSolutionWidgetInstantiationQuestionGroup[];
  renderSurface: string;
  title: string;
  widgetSurface: "compact" | "sidebar" | "workspace";
};
