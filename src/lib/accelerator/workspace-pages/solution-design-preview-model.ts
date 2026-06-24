import type {
  AcceleratorSolutionPortalBlockDesignerState,
  AcceleratorWorkspacePreviewBlock,
  AcceleratorWorkspacePreviewGridCell,
} from "./solutions-client-contracts";

type BlockRow = AcceleratorSolutionPortalBlockDesignerState["blockRows"][number];
type PreviewBlockBase = Omit<AcceleratorWorkspacePreviewBlock, "body" | "caption" | "items" | "kind" | "layoutSize" | "value">;
type PreviewRow = { label: string; value: string };

export function buildSolutionPreviewBlocks(args: {
  blockRows: AcceleratorSolutionPortalBlockDesignerState["blockRows"];
  templateKey: unknown;
}): AcceleratorWorkspacePreviewBlock[] {
  return args.blockRows.map((block) => {
    const base = buildPreviewBlockBase(block);
    const portalCard = portalCardForBlock(block, base);
    if (portalCard) return portalCard;

    if (isTimeSeriesBlock(block)) {
      return {
        ...base,
        caption: "Last 7 days",
        kind: "trend",
        layoutSize: "chart",
      };
    }

    return {
      ...base,
      caption: block.sourceBindingKind,
      kind: "metric",
      layoutSize: "metric",
      value: metricValueForBlock(block),
    };
  });
}

function buildPreviewBlockBase(block: BlockRow): PreviewBlockBase {
  const mappingSummary = mappingSummaryForBlock(block);
  return {
    iconKey: block.iconKey,
    gridCell: gridCellForBlock(block),
    id: `${block.id}.preview`,
    mappingItems: mappingItemsForBlock(block),
    mappingMode: block.mappingMode,
    mappingSummary,
    primitive: block.contractPrimitive,
    sourceBindingKind: block.sourceBindingKind,
    surfaceBehavior: {
      openBehavior: block.openBehavior,
      supportsExpandedSurface: block.supportsExpandedSurface,
      workspaceRoute: block.workspaceRoute,
    },
    title: block.label,
    tone: previewTone(block),
    widgetId: block.widgetId,
  };
}

function gridCellForBlock(block: BlockRow): AcceleratorWorkspacePreviewGridCell {
  const sizePreset = gridSizePresetForBlock(block);
  return {
    contractLanguage: block.contractLanguage,
    gridSystem: "accelerator.portal.grid_v1",
    order: block.order,
    sizePreset,
    spans: gridSpansForSize(sizePreset),
  };
}

function gridSizePresetForBlock(block: BlockRow) {
  if (block.widgetId === "founder_snapshot") return "hero";
  if (block.widgetId === "metric_strip" || block.widgetId === "venture_summary") return "wide";
  if (block.widgetId === "program_goals" || block.widgetId === "documents") return "wide";
  if (block.widgetId === "open_to" || block.widgetId === "latest_activity") return "medium";
  if (block.widgetId === "contact" || block.widgetId === "founder_identity") return "medium";
  return block.size || "medium";
}

function gridSpansForSize(sizePreset: string) {
  if (sizePreset === "hero") return { desktop: 4, mobile: 1, tablet: 2 };
  if (sizePreset === "wide" || sizePreset === "large") return { desktop: 2, mobile: 1, tablet: 1 };
  if (sizePreset === "small") return { desktop: 1, mobile: 1, tablet: 1 };
  return { desktop: 2, mobile: 1, tablet: 1 };
}

function portalCardForBlock(
  block: BlockRow,
  base: PreviewBlockBase,
): AcceleratorWorkspacePreviewBlock | null {
  if (block.widgetId === "founder_snapshot") {
    return {
      ...base,
      body: "{datapack.founder.bio}",
      items: [
        { label: "Strengths", value: "{datapack.networking.strengths}" },
        { label: "Growth areas", value: "{datapack.networking.growthAreas}" },
      ],
      kind: "list",
      layoutSize: "full",
      title: "Founder Note",
    };
  }
  if (block.widgetId === "metric_strip" || block.widgetId === "venture_summary") {
    return {
      ...base,
      items: ventureRows(),
      kind: "list",
      layoutSize: "wide",
      title: "Venture",
    };
  }
  if (block.widgetId === "open_to") {
    return { ...base, items: openToRows(), kind: "list", layoutSize: "metric", title: "Open To" };
  }
  if (block.widgetId === "program_goals") {
    return { ...base, items: goalRows(), kind: "list", layoutSize: "wide", title: "Program Goals" };
  }
  if (block.widgetId === "documents") {
    return { ...base, items: documentRows(), kind: "list", layoutSize: "wide", title: "Documents" };
  }
  if (block.widgetId === "latest_activity") {
    return { ...base, items: activityRows(), kind: "list", layoutSize: "metric", title: "Activity" };
  }
  if (block.widgetId === "contact" || block.widgetId === "founder_identity") {
    return {
      ...base,
      items: [{ label: "Member", value: "{datapack.founder.name}" }],
      kind: "list",
      layoutSize: "metric",
      title: "Members",
    };
  }
  return null;
}

function ventureRows(): PreviewRow[] {
  return [
    { label: "Name", value: "{datapack.startup.name}" },
    { label: "Summary", value: "{datapack.startup.oneLiner}" },
    { label: "Tags", value: "{datapack.startup.industries}" },
  ];
}

function openToRows(): PreviewRow[] {
  return [
    { label: "Open to", value: "{datapack.networking.openTo}" },
    { label: "Support asks", value: "{datapack.networking.supportQuestions}" },
    { label: "Request action", value: "{workflow.open_to_connection_request}" },
  ];
}

function goalRows(): PreviewRow[] {
  return [
    { label: "1", value: "{datapack.program.goals[0]} · {datapack.program.milestones[0]}" },
    { label: "2", value: "{datapack.program.goals[1]} · {datapack.program.milestones[1]}" },
    { label: "3", value: "{datapack.program.goals[2]} · {datapack.program.milestones[2]}" },
  ];
}

function documentRows(): PreviewRow[] {
  return [
    { label: "primary", value: "{workflow.documents.deck}" },
    { label: "field 2", value: "{workflow.documents.resources}" },
    { label: "field 3", value: "{workflow.pitch.deckSummary}" },
  ];
}

function activityRows(): PreviewRow[] {
  return [
    { label: "Portal events", value: "{workflow.meta.latestActivity}" },
    { label: "Requests", value: "{workflow.requests.open}" },
    { label: "Projection", value: "{projection.updatedAt}" },
  ];
}

function mappingItemsForBlock(block: BlockRow) {
  const fields = block.runtimeFieldPaths.length ? block.runtimeFieldPaths : [fallbackFieldPath(block)];
  const binding = block.runtimeKind === "action_workflow" ? "workflow" : "datapack";
  return fields.slice(0, 3).map((field, index) => ({
    label: index === 0 ? "primary" : `field ${index + 1}`,
    value: `{${binding}.${normalizeFieldPath(field)}}`,
  }));
}

function isTimeSeriesBlock(block: BlockRow) {
  return block.runtimeFieldPaths.some((path) => /series|timeseries|trend|history/i.test(path));
}

function mappingSummaryForBlock(block: BlockRow) {
  const firstPath = block.runtimeFieldPaths[0] ?? fallbackFieldPath(block);
  const binding = block.runtimeKind === "action_workflow" ? "workflow" : "datapack";
  return `{${binding}.${normalizeFieldPath(firstPath)}}`;
}

function fallbackFieldPath(block: BlockRow) {
  if (block.widgetId === "documents") return "documents.resources";
  if (block.widgetId === "latest_activity") return "portal_activity.events";
  if (block.widgetId === "open_to") return "networking.openTo";
  if (block.widgetId === "venture_summary") return "startup.oneLiner";
  if (block.widgetId === "metric_strip") return "traction.metrics";
  if (block.widgetId === "contact") return "founder.email";
  return block.widgetId;
}

function normalizeFieldPath(path: string) {
  return path
    .replace(/^dataPack\./, "")
    .replace(/^packet\./, "")
    .replace(/^ledger\./, "");
}

function metricValueForBlock(block: BlockRow) {
  return mappingSummaryForBlock(block);
}

function previewTone(block: BlockRow) {
  if (block.iconTone === "success" || block.iconTone === "warning") return "accent" as const;
  return block.iconTone;
}
