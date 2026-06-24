import type { AcceleratorWorkspacePreviewBlock } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type {
  PortalWidgetRow,
  PortalWidgetWorkspaceModel,
  PortalWidgetWorkspaceSection,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { PortalWidgetSurfaceDefinition } from "./SolutionDesignPortalWidgetRegistry";

export const MEDIA_KIT_DEFINITION: PortalWidgetSurfaceDefinition = {
  compact: (block) => ({
    body: "{workflow.media.summary}",
    caption: "{workflow.media.approvedCount} approved · {workflow.media.awaitingReviewCount} awaiting review",
    id: block.id,
    kind: "list",
    primitive: block.primitive,
    rows: mediaCompactRows(),
    size: "wide",
    title: "Media Kit",
    tone: "coral",
    value: "{workflow.media.totalCount} assets",
  }),
  sidebar: (block) => ({
    renderLabel: `${block.gridCell.contractLanguage.render} · media_kit`,
    tokenSchema: mediaTokens(),
    workspaceEnabled: true,
  }),
  tokenSchema: () => mediaTokens(),
  workspace: (block) => workspace(block, {
    body: "{workflow.media.summary}",
    eyebrow: "Media kit · asset vault",
    metaRows: [
      { label: "approved", value: "{workflow.media.approvedCount}" },
      { label: "awaiting review", value: "{workflow.media.awaitingReviewCount}" },
      { label: "versions", value: "{workflow.media.versionHistory.length}" },
    ],
    sections: [
      { id: "headshots", label: "Headshots", meta: "{workflow.media.assetVault.headshots.length}", rows: mediaHeadshotRows(), variant: "facts" },
      { id: "press", label: "Press blurbs and bios", rows: mediaPressRows(), variant: "rows" },
      { id: "badges", label: "Recognition badges", rows: mediaBadgeRows(), variant: "facts" },
      { id: "versions", label: "Version history", rows: mediaVersionRows(), variant: "timeline" },
      { id: "downloads", label: "Download actions", rows: mediaActionRows(), variant: "links" },
    ],
    tags: [
      { label: "headshots", value: "{workflow.media.headshotCount}" },
      { label: "badges", value: "{workflow.media.badgeCount}" },
      { label: "press", value: "{workflow.media.pressAssetCount}" },
    ],
    title: "{workflow.media.totalCount} assets",
    tone: "coral",
  }),
};

export const TASKS_LIST_DEFINITION: PortalWidgetSurfaceDefinition = {
  compact: (block) => ({
    body: "{workflow.tasks.summary}",
    caption: "{workflow.tasks.dueThisWeekCount} due this week · {workflow.tasks.overdueCount} overdue",
    id: block.id,
    kind: "list",
    primitive: block.primitive,
    rows: taskCompactRows(),
    size: "wide",
    title: "My Tasks",
    tone: "accent",
    value: "{workflow.tasks.openCount} open",
  }),
  sidebar: (block) => ({
    renderLabel: `${block.gridCell.contractLanguage.render} · tasks_list`,
    tokenSchema: taskTokens(),
    workspaceEnabled: true,
  }),
  tokenSchema: () => taskTokens(),
  workspace: (block) => workspace(block, {
    body: "{workflow.tasks.summary}",
    eyebrow: "Tasks",
    metaRows: [
      { label: "open", value: "{workflow.tasks.openCount}" },
      { label: "due this week", value: "{workflow.tasks.dueThisWeekCount}" },
      { label: "completed", value: "{workflow.tasks.completedCount}" },
    ],
    sections: [
      { id: "due", label: "Due this week", rows: taskWorkspaceRows(), variant: "timeline" },
      { id: "overdue", label: "Overdue", rows: taskOverdueRows(), variant: "timeline" },
      { id: "completed", label: "Recently completed", rows: taskCompletedRows(), variant: "rows" },
      { id: "links", label: "Source widget links", rows: taskActionRows(), variant: "links" },
    ],
    tags: [
      { label: "priority", value: "{task.priority}" },
      { label: "next due", value: "{task.dueLabel}" },
      { label: "source", value: "{task.linkWidget}" },
    ],
    title: "{workflow.tasks.openCount} open tasks",
    tone: "accent",
  }),
};

export const ANNOUNCEMENTS_FEED_DEFINITION: PortalWidgetSurfaceDefinition = {
  compact: (block) => ({
    body: "{workflow.announcements.summary}",
    caption: "{workflow.announcements.unreadCount} unread · {workflow.announcements.pinnedCount} pinned",
    id: block.id,
    kind: "list",
    primitive: block.primitive,
    rows: announcementCompactRows(),
    size: "wide",
    title: "Announcements",
    tone: "warning",
    value: "{workflow.announcements.activeCount} active",
  }),
  sidebar: (block) => ({
    renderLabel: `${block.gridCell.contractLanguage.render} · announcements_feed`,
    tokenSchema: announcementTokens(),
    workspaceEnabled: true,
  }),
  tokenSchema: () => announcementTokens(),
  workspace: (block) => workspace(block, {
    body: "{workflow.announcements.summary}",
    eyebrow: "Announcements feed",
    metaRows: [
      { label: "active", value: "{workflow.announcements.activeCount}" },
      { label: "unread", value: "{workflow.announcements.unreadCount}" },
      { label: "audience", value: "{workflow.announcements.audienceTargeting[]}" },
    ],
    sections: [
      { id: "pinned", label: "Pinned", rows: announcementPinnedRows(), variant: "facts" },
      { id: "recent", label: "Recent", rows: announcementWorkspaceRows(), variant: "timeline" },
      { id: "receipts", label: "Read receipts", rows: announcementReceiptRows(), variant: "rows" },
      { id: "actions", label: "Expiry and CTAs", rows: announcementActionRows(), variant: "links" },
    ],
    tags: [
      { label: "pinned", value: "{announcement.pinned}" },
      { label: "expires", value: "{announcement.expiresAt}" },
      { label: "read by", value: "{announcement.readBy.length}" },
    ],
    title: "{workflow.announcements.activeCount} active announcements",
    tone: "warning",
  }),
};

function workspace(block: AcceleratorWorkspacePreviewBlock, model: PortalWidgetWorkspaceModel): PortalWidgetWorkspaceModel {
  return { avatar: "{}", ...model, sections: [...model.sections, runtimeSection(block)] };
}

function sidebar(block: AcceleratorWorkspacePreviewBlock, id: string) {
  return {
    renderLabel: `${block.gridCell.contractLanguage.render} · ${id}`,
    tokenSchema: tokens(block.mappingItems ?? []),
    workspaceEnabled: true,
  };
}

function runtimeSection(block: AcceleratorWorkspacePreviewBlock): PortalWidgetWorkspaceSection {
  return { id: "runtime_contract", label: "Runtime contract", rows: block.mappingItems ?? [], variant: "rows" };
}

function mediaCompactRows(): PortalWidgetRow[] {
  return [
    { label: "Headshots", value: "{workflow.media.headshotCount}" },
    { label: "Press", value: "{workflow.media.pressAssetCount}" },
    { label: "Badges", value: "{workflow.media.badgeCount}" },
  ];
}

function mediaWorkspaceRows(): PortalWidgetRow[] {
  return [
    { label: "{asset.type}", value: "{asset.thumbnail}" },
    { label: "{asset.dimensions}", value: "{asset.approved}" },
    { label: "{asset.fullUrl}", value: "{asset.downloadCount}" },
  ];
}

function mediaHeadshotRows(): PortalWidgetRow[] {
  return [
    { label: "{asset.type}", value: "{asset.thumbnail}" },
    { label: "{asset.dimensions}", value: "{asset.approved}" },
  ];
}

function mediaPressRows(): PortalWidgetRow[] {
  return [
    { label: "Bio", value: "{workflow.media.assetVault.bios[0].fullUrl}" },
    { label: "Press blurb", value: "{workflow.media.assetVault.pressBlurbs[0].fullUrl}" },
    { label: "Social card", value: "{workflow.media.assetVault.socialCards[0].thumbnail}" },
  ];
}

function mediaBadgeRows(): PortalWidgetRow[] {
  return [
    { label: "Recognition badge", value: "{workflow.media.assetVault.recognitionBadges[0].fullUrl}" },
    { label: "Approval state", value: "{asset.approved}" },
  ];
}

function mediaVersionRows(): PortalWidgetRow[] {
  return [
    { label: "{asset.version}", value: "{asset.approvedBy}" },
    { label: "{asset.id}", value: "{asset.versionHistory[]}" },
  ];
}

function mediaActionRows(): PortalWidgetRow[] {
  return [
    { label: "Download asset", value: "{action.media.download}" },
    { label: "Open version", value: "{action.media.openVersion}" },
  ];
}

function mediaTokens() {
  return tokens([
    ...mediaCompactRows(),
    ...mediaWorkspaceRows(),
    ...mediaHeadshotRows(),
    ...mediaPressRows(),
    ...mediaBadgeRows(),
    ...mediaVersionRows(),
    ...mediaActionRows(),
    { label: "Assets", value: "{assets[]}" },
    { label: "Media assets", value: "{media_assets[]}" },
    { label: "Approved", value: "{asset.approved}" },
    { label: "Thumbnail", value: "{asset.thumbnail}" },
    { label: "Full URL", value: "{asset.fullUrl}" },
    { label: "Download count", value: "{asset.downloadCount}" },
  ]);
}

function taskCompactRows(): PortalWidgetRow[] {
  return [
    { checked: false, label: "{task.title}", value: "{task.dueLabel}" },
    { checked: false, label: "{task.priority}", value: "{task.linkWidget}" },
    { checked: true, label: "{task.done}", value: "{workflow.tasks.completedCount}" },
  ];
}

function taskWorkspaceRows(): PortalWidgetRow[] {
  return [
    { checked: false, label: "{workflow.tasks.dueThisWeek[0].title}", value: "{workflow.tasks.dueThisWeek[0].dueLabel}" },
    { label: "{workflow.tasks.dueThisWeek[0].description}", value: "{workflow.tasks.dueThisWeek[0].linkWidget}" },
    { label: "{workflow.tasks.dueThisWeek[0].priority}", value: "{workflow.tasks.dueThisWeek[0].done}" },
  ];
}

function taskOverdueRows(): PortalWidgetRow[] {
  return [
    { checked: false, label: "{workflow.tasks.overdue[0].title}", value: "{workflow.tasks.overdue[0].dueLabel}" },
    { label: "{workflow.tasks.overdue[0].priority}", value: "{workflow.tasks.overdue[0].linkWidget}" },
  ];
}

function taskCompletedRows(): PortalWidgetRow[] {
  return [
    { checked: true, label: "{workflow.tasks.completed[0].title}", value: "{workflow.tasks.completed[0].completedAt}" },
  ];
}

function taskActionRows(): PortalWidgetRow[] {
  return [
    { label: "Complete task", value: "{action.tasks.complete}" },
    { label: "Open source widget", value: "{action.tasks.openSourceWidget}" },
    { label: "{workflow.tasks.completeActions[0].taskId}", value: "{workflow.tasks.sourceWidgetActions[0].widgetId}" },
  ];
}

function taskTokens() {
  return tokens([
    ...taskCompactRows(),
    ...taskWorkspaceRows(),
    ...taskOverdueRows(),
    ...taskCompletedRows(),
    ...taskActionRows(),
    { label: "Tasks", value: "{tasks[]}" },
    { label: "Task items", value: "{workflow.tasks.items[]}" },
    { label: "Open tasks", value: "{workflow.tasks.open[]}" },
    { label: "Due this week", value: "{workflow.tasks.dueThisWeek[]}" },
    { label: "Overdue tasks", value: "{workflow.tasks.overdue[]}" },
    { label: "Completed tasks", value: "{workflow.tasks.completed[]}" },
    { label: "Open count", value: "{workflow.tasks.openCount}" },
    { label: "Due count", value: "{workflow.tasks.dueThisWeekCount}" },
    { label: "Overdue count", value: "{workflow.tasks.overdueCount}" },
    { label: "Completed count", value: "{workflow.tasks.completedCount}" },
    { label: "Widget links", value: "{workflow.tasks.widgetLinks[]}" },
    { label: "Task id", value: "{task.id}" },
    { label: "Task title", value: "{task.title}" },
    { label: "Task description", value: "{task.description}" },
    { label: "Task due date", value: "{task.dueAt}" },
    { label: "Task due label", value: "{task.dueLabel}" },
    { label: "Task priority", value: "{task.priority}" },
    { label: "Task source widget", value: "{task.linkWidget}" },
    { label: "Task done", value: "{task.done}" },
  ]);
}

function announcementCompactRows(): PortalWidgetRow[] {
  return [
    { label: "{announcement.title}", value: "{announcement.pinned}" },
    { label: "{announcement.postedAt}", value: "{announcement.expiresAt}" },
    { label: "{workflow.announcements.unreadCount}", value: "{announcement.cta.url}" },
  ];
}

function announcementPinnedRows(): PortalWidgetRow[] {
  return [
    { label: "{workflow.announcements.pinned[0].title}", value: "{workflow.announcements.pinned[0].body}" },
    { label: "{workflow.announcements.pinned[0].postedAt}", value: "{workflow.announcements.pinned[0].expiresLabel}" },
  ];
}

function announcementWorkspaceRows(): PortalWidgetRow[] {
  return [
    { label: "{workflow.announcements.recent[0].title}", value: "{workflow.announcements.recent[0].body}" },
    { label: "{workflow.announcements.recent[0].category}", value: "{workflow.announcements.recent[0].audience[]}" },
  ];
}

function announcementReceiptRows(): PortalWidgetRow[] {
  return [
    { label: "{workflow.announcements.readReceipts[0].announcementId}", value: "{workflow.announcements.readReceipts[0].readCount}" },
    { label: "{announcement.read}", value: "{announcement.readBy.length}" },
  ];
}

function announcementActionRows(): PortalWidgetRow[] {
  return [
    { label: "Mark read", value: "{action.announcements.markRead}" },
    { label: "Open CTA", value: "{action.announcements.openCta}" },
    { label: "{workflow.announcements.expiry[0].expiresLabel}", value: "{workflow.announcements.ctaActions[0].url}" },
    { label: "Attachments", value: "{announcement.attachments[]}" },
  ];
}

function announcementTokens() {
  return [...new Set([
    ...tokens([...announcementCompactRows(), ...announcementPinnedRows(), ...announcementWorkspaceRows(), ...announcementReceiptRows(), ...announcementActionRows()]),
    "announcements[]", "workflow.announcements.items[]", "workflow.announcements.pinned[]", "workflow.announcements.recent[]",
    "workflow.announcements.unread[]", "workflow.announcements.expired[]", "workflow.announcements.activeCount",
    "workflow.announcements.unreadCount", "workflow.announcements.pinnedCount", "workflow.announcements.audienceTargeting[]",
    "announcement.id", "announcement.title", "announcement.body", "announcement.category", "announcement.pinned",
    "announcement.postedAt", "announcement.expiresAt", "announcement.audience[]", "announcement.cta.label", "announcement.cta.url",
  ])];
}

function tokens(rows: readonly PortalWidgetRow[]) {
  return [...new Set(rows.flatMap((row) => [row.label, row.value])
    .flatMap((value) => [...value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1] ?? "")))].filter(Boolean);
}
