import type {
  AcceleratorWorkspacePreviewBlock,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type {
  PortalWidgetCardModel,
  PortalWidgetRow,
  PortalWidgetWorkspaceModel,
  PortalWidgetWorkspaceSection,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { READINESS_SCORECARD_DEFINITION } from "./SolutionDesignReadinessWidgetDefinition";
import {
  ANNOUNCEMENTS_FEED_DEFINITION,
  MEDIA_KIT_DEFINITION,
  TASKS_LIST_DEFINITION,
} from "./SolutionDesignMipadMemberWidgetDefinitions";

type CompactDraft = Omit<PortalWidgetCardModel, "icon" | "selected" | "viewport">;

export type PortalWidgetSidebarSurfaceModel = {
  renderLabel: string;
  tokenSchema: readonly string[];
  workspaceEnabled: boolean;
};

export type PortalWidgetSurfaceDefinition = {
  compact: (block: AcceleratorWorkspacePreviewBlock) => CompactDraft;
  sidebar: (block: AcceleratorWorkspacePreviewBlock) => PortalWidgetSidebarSurfaceModel;
  tokenSchema: (block: AcceleratorWorkspacePreviewBlock) => readonly string[];
  workspace: (block: AcceleratorWorkspacePreviewBlock) => PortalWidgetWorkspaceModel;
};

export function resolvePortalWidgetSurfaceDefinition(block: AcceleratorWorkspacePreviewBlock) {
  return WIDGET_SURFACE_REGISTRY[block.widgetId] ?? DEFAULT_WIDGET_DEFINITION;
}

export function buildPortalWidgetCompactDraft(block: AcceleratorWorkspacePreviewBlock) {
  return resolvePortalWidgetSurfaceDefinition(block).compact(block);
}

export function buildPortalWidgetSidebarSurface(
  block: AcceleratorWorkspacePreviewBlock,
  discoveredTokens: readonly string[] = [],
) {
  const definition = resolvePortalWidgetSurfaceDefinition(block);
  const surface = definition.sidebar(block);
  const contractTokens = definition.tokenSchema(block);
  return {
    ...surface,
    tokenSchema: discoveredTokens.length ? uniqueTokens([...discoveredTokens, ...contractTokens]) : contractTokens,
  };
}

export function buildPortalWidgetWorkspaceModel(block: AcceleratorWorkspacePreviewBlock) {
  return resolvePortalWidgetSurfaceDefinition(block).workspace(block);
}

export function tokensForPortalWidgetBlock(block: AcceleratorWorkspacePreviewBlock) {
  return resolvePortalWidgetSurfaceDefinition(block).tokenSchema(block);
}

const FOUNDER_DEFINITION: PortalWidgetSurfaceDefinition = {
  compact: (block) => ({
    appearance: "feature",
    avatar: "{}",
    body: "{datapack.founder.bio}",
    caption: block.caption,
    chips: [
      { label: "industry", value: "{datapack.startup.industry}" },
      { label: "expertise.0", value: "{datapack.founder.expertise[0]}" },
      { label: "expertise.1", value: "{datapack.founder.expertise[1]}" },
    ],
    headline: "{datapack.member.displayName} · {datapack.startup.name}",
    id: block.id,
    kind: "list",
    primitive: block.primitive,
    rows: previewRows(block),
    size: "full",
    title: "Founder Note",
    tone: block.tone,
    value: block.mappingSummary,
  }),
  sidebar: (block) => sidebarSurface(block),
  tokenSchema: (block) => tokenValues([
    "{datapack.member.initials}",
    "{datapack.member.displayName}",
    "{datapack.startup.name}",
    "{datapack.founder.bio}",
    "{datapack.startup.industry}",
    "{datapack.founder.expertise[0]}",
    "{datapack.founder.expertise[1]}",
    ...previewRows(block).flatMap((row) => [row.label, row.value]),
  ]),
  workspace: (block) => workspaceModel(block, [
    { id: "highlights", label: "Highlights", rows: founderHighlightRows(), variant: "facts" },
    { id: "experience", label: "Work experience", meta: "runtime list", rows: founderExperienceRows(), variant: "timeline" },
    { id: "education", label: "Education", meta: "runtime list", rows: founderEducationRows(), variant: "timeline" },
    { id: "links", label: "Links", rows: founderLinkRows(), variant: "links" },
  ], {
    avatar: "{}",
    body: "{datapack.founder.bio}",
    eyebrow: "Founder profile",
    metaRows: [
      { label: "role", value: "{datapack.member.role}" },
      { label: "startup", value: "{datapack.startup.name}" },
      { label: "location", value: "{datapack.member.location}" },
    ],
    tags: [
      { label: "tag.1", value: "{datapack.startup.industry}" },
      { label: "tag.2", value: "{datapack.founder.expertise[0]}" },
      { label: "tag.3", value: "{datapack.founder.expertise[1]}" },
    ],
    title: "{datapack.member.displayName}",
  }),
};

const VENTURE_DEFINITION = widgetDefinition({
  caption: "{datapack.startup.oneLiner}",
  sections: (block) => [
    { id: "venture", label: "Venture brief", rows: previewRows(block), variant: "rows" },
    { id: "signals", label: "Program signals", rows: block.mappingItems ?? previewRows(block), variant: "facts" },
  ],
});

const OPEN_TO_DEFINITION = widgetDefinition({
  caption: "What you're looking for right now",
  sections: (block) => [
    { id: "asks", label: "Currently seeking", rows: previewRows(block), variant: "pills" },
    { id: "actions", label: "Action contract", rows: block.mappingItems ?? previewRows(block), variant: "rows" },
  ],
  size: "metric",
});

const DOCUMENT_DEFINITION = widgetDefinition({
  caption: "Recent uploads",
  sections: (block) => [
    { id: "documents", label: "Document shelf", rows: previewRows(block), variant: "links" },
    { id: "runtime", label: "Runtime reads", rows: block.mappingItems ?? previewRows(block), variant: "rows" },
  ],
});

const ACTIVITY_DEFINITION = widgetDefinition({
  caption: "Last 7 days",
  sections: (block) => [
    { id: "events", label: "Portal events", rows: previewRows(block), variant: "rows" },
    { id: "runtime", label: "Runtime reads", rows: block.mappingItems ?? previewRows(block), variant: "facts" },
  ],
  size: "metric",
});

const DEFAULT_WIDGET_DEFINITION = widgetDefinition({
  caption: undefined,
  sections: (block) => [
    { id: "tokens", label: "Runtime fields", rows: previewRows(block), variant: "rows" },
    { id: "contract", label: "Render contract", rows: block.mappingItems ?? previewRows(block), variant: "rows" },
  ],
});

const WIDGET_SURFACE_REGISTRY: Record<string, PortalWidgetSurfaceDefinition> = {
  announcements_feed: ANNOUNCEMENTS_FEED_DEFINITION,
  documents: DOCUMENT_DEFINITION,
  founder_snapshot: FOUNDER_DEFINITION,
  latest_activity: ACTIVITY_DEFINITION,
  media_kit: MEDIA_KIT_DEFINITION,
  metric_strip: VENTURE_DEFINITION,
  open_to: OPEN_TO_DEFINITION,
  readiness_scorecard: READINESS_SCORECARD_DEFINITION,
  tasks_list: TASKS_LIST_DEFINITION,
  venture_summary: VENTURE_DEFINITION,
};

function widgetDefinition(args: {
  caption?: string;
  sections: (block: AcceleratorWorkspacePreviewBlock) => PortalWidgetWorkspaceSection[];
  size?: CompactDraft["size"];
}): PortalWidgetSurfaceDefinition {
  return {
    compact: (block) => ({
      body: block.body,
      caption: args.caption ?? block.caption,
      id: block.id,
      kind: block.kind,
      primitive: block.primitive,
      rows: previewRows(block),
      size: args.size ?? block.layoutSize ?? "wide",
      title: block.title,
      tone: block.tone,
      value: block.mappingSummary,
    }),
    sidebar: (block) => sidebarSurface(block),
    tokenSchema: (block) => tokenValues([
      block.body,
      block.caption,
      block.mappingSummary,
      block.value,
      ...(previewRows(block)).flatMap((row) => [row.label, row.value]),
      ...(block.mappingItems ?? []).flatMap((row) => [row.label, row.value]),
    ]),
    workspace: (block) => workspaceModel(block, args.sections(block)),
  };
}

function workspaceModel(
  block: AcceleratorWorkspacePreviewBlock,
  sections: PortalWidgetWorkspaceSection[],
  overrides: Partial<PortalWidgetWorkspaceModel> = {},
): PortalWidgetWorkspaceModel {
  return {
    avatar: initialsFromTitle(block.title),
    body: block.body ?? block.mappingSummary,
    eyebrow: `${block.title} workspace`,
    metaRows: [
      { label: "render", value: block.gridCell.contractLanguage.render },
      { label: "source", value: sourceLabel(block.gridCell.contractLanguage.source) },
    ],
    sections,
    tags: previewRows(block).slice(0, 3),
    title: block.title,
    tone: block.tone,
    ...overrides,
  };
}

function sourceLabel(source: AcceleratorWorkspacePreviewBlock["gridCell"]["contractLanguage"]["source"]) {
  return `${source.bindingKind} · ${source.mappingMode} · ${source.runtimeKind}`;
}

function sidebarSurface(block: AcceleratorWorkspacePreviewBlock): PortalWidgetSidebarSurfaceModel {
  return {
    renderLabel: `${block.gridCell.contractLanguage.render} · ${block.widgetId}`,
    tokenSchema: tokensForBlockShape(block),
    workspaceEnabled: block.surfaceBehavior.supportsExpandedSurface,
  };
}

function previewRows(block: AcceleratorWorkspacePreviewBlock): readonly PortalWidgetRow[] {
  if (block.items?.length) return block.items;
  if (block.mappingItems?.length) return block.mappingItems;
  return [{ label: "mapping", value: block.mappingSummary }];
}

function tokensForBlockShape(block: AcceleratorWorkspacePreviewBlock) {
  return tokenValues([
    block.body,
    block.caption,
    block.mappingSummary,
    block.value,
    ...(previewRows(block)).flatMap((row) => [row.label, row.value]),
    ...(block.mappingItems ?? []).flatMap((row) => [row.label, row.value]),
  ]);
}

function tokenValues(values: readonly (string | null | undefined)[]) {
  return [...new Set(values.flatMap((value) => [...(value ?? "").matchAll(/\{([^{}]+)\}/g)].map((match) => match[1] ?? "")))].filter(Boolean);
}

function uniqueTokens(values: readonly string[]) {
  return [...new Set(values)].filter(Boolean);
}

function founderHighlightRows(): PortalWidgetRow[] {
  return [
    { label: "Years operating", value: "{datapack.founder.yearsExp}" },
    { label: "Ventures founded", value: "{datapack.founder.venturesCount}" },
    { label: "Capital raised", value: "{datapack.founder.capitalRaised}" },
  ];
}

function founderExperienceRows(): PortalWidgetRow[] {
  return [
    { label: "{datapack.founder.experience[0].role}", value: "{datapack.founder.experience[0].summary}" },
    { label: "{datapack.founder.experience[1].role}", value: "{datapack.founder.experience[1].summary}" },
    { label: "{datapack.founder.experience[2].role}", value: "{datapack.founder.experience[2].summary}" },
  ];
}

function founderEducationRows(): PortalWidgetRow[] {
  return [
    { label: "{datapack.founder.education[0].school}", value: "{datapack.founder.education[0].degree}" },
    { label: "{datapack.founder.education[1].school}", value: "{datapack.founder.education[1].degree}" },
  ];
}

function founderLinkRows(): PortalWidgetRow[] {
  return [
    { label: "LinkedIn", value: "{datapack.member.linkedin}" },
    { label: "Website", value: "{datapack.startup.website}" },
    { label: "Email", value: "{datapack.member.email}" },
  ];
}

function initialsFromTitle(title: string) {
  return title.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}
