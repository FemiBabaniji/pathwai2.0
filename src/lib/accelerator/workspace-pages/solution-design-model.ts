import type {
  AcceleratorPortalObjectClass,
  AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import { PORTAL_BUILDER_PRIMITIVE_ROUTES } from "@/lib/accelerator/portal-builder/primitive-routes";
import {
  buildPortalBlockRuntimeLanguage,
  buildPortalBlockRuntimeLanguageManifest,
} from "@/lib/accelerator/portal-builder/block-runtime-language";
import type {
  AcceleratorSolutionEditorPayload,
  AcceleratorSolutionAvailableWidget,
  AcceleratorSolutionPortalBlockDesignerState,
  AcceleratorSolutionPortalPreviewObject,
  AcceleratorSolutionsWorkspaceClientPortalState,
  AcceleratorWorkspaceIconKey,
  AcceleratorWorkspaceIconTone,
} from "./solutions-client-contracts";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { buildAcceleratorSourceEventIngestionTemporalPlan } from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";
import { buildSolutionPreviewBlocks } from "./solution-design-preview-model";
import { buildMetricContractRows } from "./solution-design-metric-contracts";

type SolutionBlockRow = AcceleratorSolutionPortalBlockDesignerState["blockRows"][number];

export function buildSolutionPortalBlockDesignerState(args: {
  previewObject?: AcceleratorSolutionPortalPreviewObject | null;
  solution: AcceleratorSolutionEditorPayload;
  tenantName: string;
  widgets: AcceleratorSolutionsWorkspaceClientPortalState["availableWidgets"];
}): AcceleratorSolutionPortalBlockDesignerState {
  const widgetById = new Map(args.widgets.map((widget) => [widget.widgetId, widget]));
  const page = args.solution.blueprint.pages[0] ?? null;
  const selectedWidgetIds = new Set(args.solution.selectedWidgetIds);
  const blockRows = args.solution.blueprint.blockInstances.map((instance, index) => {
    const widget = widgetById.get(instance.widgetId);
    const sourceBindingKind = instance.dataBinding?.sourceBindingKind
      ?? widget?.sourceBindingKinds[0]
      ?? "unbound";
    return {
      actionCount: widget?.primitiveActionBindings.length ?? 0,
      actionPrimitiveIds: widget?.primitiveActionBindings.map((binding) => binding.primitiveId) ?? [],
      active: false,
      appCategory: widget?.appCategory ?? null,
      appCategoryLabel: widget?.appCategoryLabel ?? null,
      blockId: instance.blockId,
      builderConfigSchema: widget?.builderConfigSchema ?? `accelerator.portal_builder.block.${instance.widgetId}.config`,
      contractLanguage: buildPortalBlockRuntimeLanguage({
        actionPrimitiveIds: widget?.primitiveActionBindings.map((binding) => binding.primitiveId) ?? [],
        mappingMode: widget?.dataMappingContract.defaultMappingMode ?? "direct",
        projectionPrimitiveId: widget?.projectionPrimitiveId
          ?? instance.dataBinding?.projectionPrimitiveId
          ?? "accelerator.projection.materialize_outbox",
        runtimeKind: widget?.runtimeKind ?? "descriptive_read_model",
        sourceBindingKind,
        widgetId: instance.widgetId,
      }),
      contractPrimitive: widget?.projectionPrimitiveId
        ?? instance.dataBinding?.projectionPrimitiveId
        ?? "accelerator.projection.materialize_outbox",
      dataMappingPaths: widget?.dataMappingContract.directPaths ?? [],
      iconKey: blockIconKey(widget, instance.widgetId),
      iconTone: blockIconTone(widget, sourceBindingKind),
      id: instance.instanceId,
      instantiationQuestionGroups: widget?.dataMappingContract.instantiationQuestionGroups ?? [],
      label: widget?.label ?? titleFromWidgetId(instance.widgetId),
      mappingMode: widget?.dataMappingContract.defaultMappingMode ?? "direct",
      order: index + 1,
      openBehavior: widget?.openBehavior ?? "none",
      renderBoundary: widget?.renderBoundary ?? "react_component_registry",
      runtimeFieldPaths: widget?.runtimeFieldPaths ?? [],
      runtimeKind: widget?.runtimeKind ?? "descriptive_read_model",
      size: instance.style?.sizePreset ?? "medium",
      sourceBindingKind,
      supportsExpandedSurface: widget?.supportsExpandedSurface ?? false,
      widgetId: instance.widgetId,
      workspaceRoute: widget?.workspaceRoute ?? null,
    };
  });
  const sourceRows = args.solution.sourceMappings.map((mapping) => {
    const matchedBlocks = blockRows.filter((block) => blockConsumesSourceMapping(block, mapping));
    const primaryBlock = matchedBlocks[0] ?? null;
    const objectFields = mapping.fieldMappings.map((field) => field.objectField);
    return {
      count: `${objectFields.length} ${objectFields.length === 1 ? "field" : "fields"}`,
      iconKey: sourceIconKey(mapping.sourceKind),
      iconTone: sourceIconTone(mapping.sourceKind),
      id: mapping.mappingId,
      label: primaryBlock ? `${primaryBlock.label} intake` : sourceLabel(mapping.sourceKind),
      metadata: primaryBlock
        ? `Member answers instantiate ${primaryBlock.label} data`
        : sourceMetadata(mapping.sourceKind, mapping.fieldMappings.length),
      objectFields,
      suggestedQuestionGroups: matchedBlocks.map((block) => ({
        fields: mapping.fieldMappings
          .map((field) => field.objectField)
          .filter((objectField) => blockConsumesObjectField(block, objectField)),
        id: `${mapping.mappingId}.${block.widgetId}.questions`,
        title: `${block.label} questions`,
        widgetId: block.widgetId,
      })).filter((group) => group.fields.length > 0),
      status: sourceStatus(mapping.sourceKind),
      tone: sourceTone(mapping.sourceKind),
      widgetId: primaryBlock?.widgetId ?? null,
    };
  });
  const awaitingSchema = sourceRows.filter((source) => source.tone === "warning").length;

  return {
    objectClass: args.solution.objectClass,
    pageTitle: page?.title ?? "Portal",
    audienceFields: [
      { label: "Tenant", value: args.tenantName, mono: false },
      { label: "Client class", value: "Client portal", mono: false },
      { label: "Portal type", value: args.solution.solutionType.replace(/_/g, " "), mono: false },
      { label: "Object class", value: args.solution.objectClass, mono: true },
    ],
    sourceRows,
    blockSummary: {
      awaitingSchema,
      fullyBound: Math.max(0, blockRows.length - awaitingSchema),
      total: blockRows.length,
    },
    blockRows,
    availableBlockRows: args.widgets
      .filter((widget) => widget.supportedObjectClasses.includes(args.solution.objectClass))
      .filter((widget) => !widget.ownsCanonicalData)
      .filter((widget) => !selectedWidgetIds.has(widget.widgetId))
      .map((widget) => ({
        actionCount: widget.primitiveActionBindings.length,
        allowedSurfaces: widget.allowedSurfaces,
        appCategory: widget.appCategory,
        appCategoryLabel: widget.appCategoryLabel,
        builderConfigSchema: widget.builderConfigSchema,
        id: widget.widgetId,
        contractPrimitive: widget.projectionPrimitiveId,
        instantiationQuestionGroups: widget.dataMappingContract.instantiationQuestionGroups,
        surfaceConfigurations: widget.surfaceConfigurations,
        label: widget.label,
        mappingMode: widget.dataMappingContract.defaultMappingMode,
        openBehavior: widget.openBehavior,
        primitive: widget.projectionPrimitiveId,
        renderBoundary: widget.renderBoundary,
        runtimeFieldPaths: widget.runtimeFieldPaths,
        runtimeKind: widget.runtimeKind,
        supportsExpandedSurface: widget.supportsExpandedSurface,
        workspaceRoute: widget.workspaceRoute,
      })),
    portalPreview: buildPortalPreviewFrame(args.solution, args.tenantName, args.previewObject ?? null),
    previewBlocks: buildSolutionPreviewBlocks({
      blockRows,
      templateKey: args.solution.metadata.portalTemplateKey,
    }),
    metricContracts: args.solution.metricContracts.length > 0
      ? args.solution.metricContracts
      : buildMetricContractRows(args.solution, blockRows),
    previewRun: buildPreviewRunSummary(args.solution, args.previewObject ?? null),
    runtimeRoutes: {
      instantiateBusinessFunctionId: args.solution.validation.routePlan.instantiate.businessFunctionId ?? null,
      instantiatePrimitiveId: args.solution.validation.routePlan.instantiate.primitiveId,
      liveReadsDraft: args.solution.validation.routePlan.liveReadsDraft ?? false,
      materializeProjectionPrimitiveId: "accelerator.projection.materialize_outbox",
      publishPrimitiveId: "accelerator.release.bind_graph",
      readLineageTimelinePrimitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.readLineageTimeline,
      readRuntimeSnapshotPrimitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.readRuntimeSnapshot,
    },
    temporalRoute: buildTemporalRouteSummary(args.solution),
  };
}

function titleFromWidgetId(widgetId: string) {
  return widgetId.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function sourceLabel(sourceKind: string) {
  if (sourceKind === "airtable") return "Member intake · Airtable";
  if (sourceKind === "portal_upload") return "Member intake · file upload";
  if (sourceKind === "portal_form") return "Member intake · portal form";
  if (sourceKind === "portal_activity") return "Native · request.*";
  if (sourceKind === "manual") return "Member intake · profile fields";
  if (sourceKind === "csv") return "Member intake · CSV roster";
  return titleFromWidgetId(sourceKind);
}

function sourceMetadata(sourceKind: string, fieldCount: number) {
  if (sourceKind === "airtable") return `${fieldCount} member fields mapped from external rows`;
  if (sourceKind === "portal_upload") return "Member uploads become source events before object activation";
  if (sourceKind === "portal_form") return `${fieldCount} member answers instantiate widget data`;
  if (sourceKind === "portal_activity") return "accelerator.request primitive · system-provided";
  if (sourceKind === "manual") return `${fieldCount} member answers normalize into canonical fields`;
  if (sourceKind === "csv") return `${fieldCount} member fields mapped from roster import`;
  return `${fieldCount} member fields mapped`;
}

function sourceStatus(sourceKind: string) {
  if (sourceKind === "portal_upload") return "Needs intake";
  if (sourceKind === "portal_form") return "Suggested";
  if (sourceKind === "manual") return "Intake";
  return "Mapped";
}

function sourceTone(sourceKind: string) {
  if (sourceKind === "portal_upload") return "warning" as const;
  if (sourceKind === "portal_form") return "default" as const;
  if (sourceKind === "manual") return "default" as const;
  return "success" as const;
}

function sourceIconTone(sourceKind: string) {
  if (sourceKind === "airtable") return "info" as const;
  if (sourceKind === "portal_upload") return "coral" as const;
  if (sourceKind === "manual") return "default" as const;
  return "accent" as const;
}

function sourceIconKey(sourceKind: string): AcceleratorWorkspaceIconKey {
  if (sourceKind === "portal_activity") return "activity";
  if (sourceKind === "portal_upload") return "document";
  if (sourceKind === "portal_form") return "square";
  if (sourceKind === "manual") return "square";
  return "plug";
}

function blockConsumesSourceMapping(
  block: SolutionBlockRow,
  mapping: AcceleratorSolutionEditorPayload["sourceMappings"][number],
) {
  if (mapping.mappingScope) return mapping.mappingScope === `widget:${block.widgetId}`;
  return false;
}

function blockConsumesObjectField(
  block: SolutionBlockRow,
  objectField: string,
) {
  const normalized = normalizePathPart(objectField);
  return [...block.runtimeFieldPaths, ...block.dataMappingPaths].some((path) => normalizePathPart(path).includes(normalized));
}

function blockIconKey(
  widget: AcceleratorSolutionAvailableWidget | undefined,
  widgetId: string,
): AcceleratorWorkspaceIconKey {
  if (widgetId === "documents") return "document";
  if (widgetId === "metric_strip" || widgetId.includes("activity")) return "activity";
  if (widget?.category === "utility") return "square";
  if (widget?.category === "business") return "metric";
  return "send";
}

function blockIconTone(
  widget: AcceleratorSolutionAvailableWidget | undefined,
  sourceBindingKind?: string | null,
): AcceleratorWorkspaceIconTone {
  if (sourceBindingKind === "portal_upload") return "coral";
  if (sourceBindingKind === "airtable") return "info";
  if (widget?.category === "business") return "accent";
  return "default";
}

function buildPortalPreviewFrame(
  solution: AcceleratorSolutionEditorPayload,
  tenantName: string,
  previewObject: AcceleratorSolutionPortalPreviewObject | null,
) {
  if (previewObject) {
    const companyStage = [previewObject.company, previewObject.stage].filter(Boolean).join(" · ");
    return {
      memberInitials: previewObject.initials,
      memberName: previewObject.displayName,
      memberRole: previewObject.role ?? (solution.objectClass === "client" ? "Client" : "Member"),
      subtitle: companyStage || "Portal builder preview for a tenant managed object",
      tenantName,
      title: `Good morning, ${previewObject.firstName}`,
    };
  }
  const memberPath = solution.objectClass === "honoree_member"
    ? "datapack.honoree"
    : "datapack.member";
  return {
    memberInitials: "{}",
    memberName: `{${memberPath}.displayName}`,
    memberRole: solution.objectClass === "client" ? "Client" : "Member",
    subtitle: "Here's what's happening with your portfolio",
    tenantName,
    title: `Good morning, {${memberPath}.firstName}`,
  };
}

function buildPreviewRunSummary(
  solution: AcceleratorSolutionEditorPayload,
  previewObject: AcceleratorSolutionPortalPreviewObject | null,
) {
  const blueprintHash = hashAcceleratorPrimitiveValue(solution.blueprint);
  const sampleObjectId = previewObject?.managedObjectId ?? `preview_${solution.objectClass}_${solution.solutionSlug}`;
  return {
    blueprintHash,
    blueprintId: solution.blueprintId,
    previewRunId: `portal_builder_preview_${hashAcceleratorPrimitiveValue({
      blueprintHash,
      sampleObjectId,
    }).slice(0, 24)}`,
    projectionCount: solution.blueprint.blockInstances.length,
    releaseScoped: false as const,
    sampleObjectId,
  };
}

function buildTemporalRouteSummary(solution: AcceleratorSolutionEditorPayload) {
  const sourceKind = solution.sourceMappings[0]?.sourceKind ?? "unbound";
  const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
    blockInstances: solution.blueprint.blockInstances,
    functionBindings: solution.functionBindings
      .filter((binding): binding is { blockId: string; primitiveId: string } => (
        Boolean(binding.blockId) && Boolean(binding.primitiveId)
      ))
      .map((binding) => ({
        blockId: binding.blockId,
        primitiveId: binding.primitiveId,
      })),
  });
  const plan = buildAcceleratorSourceEventIngestionTemporalPlan({
    actorId: solution.updatedBy ?? solution.createdBy,
    blueprintId: solution.blueprintId,
    blueprintReleaseId: solution.blueprintReleaseId ?? "draft_preview",
    businessFunctionIds: solution.functionBindings
      .map((binding) => binding.businessFunctionId)
      .filter((id): id is string => Boolean(id)),
    contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
    externalId: null,
    inputHash: hashAcceleratorPrimitiveValue({
      blueprintId: solution.blueprintId,
      contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
      metricContracts: solution.metricContracts,
      sourceKind,
      updatedAt: solution.updatedAt,
    }),
    metricContracts: solution.metricContracts,
    normalizedPayload: {
      previewObjectClass: solution.objectClass,
      solutionSlug: solution.solutionSlug,
    },
    objectClass: solution.objectClass as AcceleratorPortalObjectClass,
    portalId: solution.portalId ?? solution.solutionId,
    rawPayloadRef: null,
    releaseId: solution.blueprintReleaseId ?? "draft_preview",
    sourceKind: sourceKind as AcceleratorSourceKind,
    tenantId: solution.tenantId,
  });
  return {
    activities: plan.activities,
    blueprintId: plan.input.blueprintId ?? solution.blueprintId,
    blueprintReleaseId: plan.input.blueprintReleaseId ?? null,
    contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
    failureRecordTargets: plan.failureRecordTargets,
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    workflowType: plan.workflowType,
  };
}

function normalizePathPart(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}
