import type { PortalBlockRuntimeSubblock } from "./block-runtime-language";

export function defaultPortalBlockRuntimeSubblocks(widgetId: string): PortalBlockRuntimeSubblock[] {
  if (widgetId === "founder_snapshot" || widgetId === "founder.profile") {
    return [
      subblock(widgetId, "summary", "datapack.founder", "one"),
      subblock(widgetId, "highlights", "datapack.founder", "many"),
      subblock(widgetId, "highlights.years_operating", "datapack.founder.yearsExp", "one", "highlights"),
      subblock(widgetId, "highlights.ventures_founded", "datapack.founder.venturesCount", "one", "highlights"),
      subblock(widgetId, "highlights.capital_raised", "datapack.founder.capitalRaised", "one", "highlights"),
      subblock(widgetId, "experience", "datapack.founder.experience", "many"),
      subblock(widgetId, "experience.role", "datapack.founder.experience[].role", "one", "experience"),
      subblock(widgetId, "experience.summary", "datapack.founder.experience[].summary", "one", "experience"),
      subblock(widgetId, "education", "datapack.founder.education", "many"),
      subblock(widgetId, "education.school", "datapack.founder.education[].school", "one", "education"),
      subblock(widgetId, "education.degree", "datapack.founder.education[].degree", "one", "education"),
      subblock(widgetId, "expertise", "datapack.founder.expertise", "many"),
      subblock(widgetId, "networking", "datapack.networking", "many"),
      subblock(widgetId, "networking.strengths", "datapack.networking.strengths", "many", "networking"),
      subblock(widgetId, "networking.growth_areas", "datapack.networking.growthAreas", "many", "networking"),
      subblock(widgetId, "links", "datapack.member.links", "many"),
    ];
  }
  if (widgetId === "documents") {
    return [
      subblock(widgetId, "document_shelf", "workflow.documents", "many"),
      subblock(widgetId, "document_shelf.deck", "workflow.documents.deck", "one", "document_shelf"),
      subblock(widgetId, "document_shelf.resources", "workflow.documents.resources", "many", "document_shelf"),
      subblock(widgetId, "pitch", "datapack.pitch", "one"),
      subblock(widgetId, "pitch.deck_summary", "datapack.pitch.deckSummary", "one", "pitch"),
      subblock(widgetId, "runtime_reads", "workflow.documents", "many"),
    ];
  }
  if (widgetId === "open_to") {
    return [
      subblock(widgetId, "asks", "datapack.networking", "many"),
      subblock(widgetId, "asks.strengths", "datapack.networking.strengths", "many", "asks"),
      subblock(widgetId, "asks.growth_areas", "datapack.networking.growthAreas", "many", "asks"),
      subblock(widgetId, "actions", "workflow.open_to_connection_request", "one"),
    ];
  }
  if (widgetId === "readiness_scorecard" || widgetId === "readiness.scorecard") {
    return readinessSubblocks(widgetId);
  }
  if (widgetId === "media_kit" || widgetId === "media.kit") return mediaKitSubblocks(widgetId);
  if (widgetId === "tasks_list" || widgetId === "tasks.list") return taskListSubblocks(widgetId);
  if (widgetId === "announcements_feed" || widgetId === "announcements.feed") {
    return announcementSubblocks(widgetId);
  }
  if (widgetId === "venture_summary" || widgetId === "metric_strip") {
    return ventureSignalSubblocks(widgetId);
  }
  if (widgetId === "latest_activity") {
    return [
      subblock(widgetId, "portal_events", "workflow.meta", "many"),
      subblock(widgetId, "requests", "workflow.requests", "many"),
      subblock(widgetId, "projection", "projection.updatedAt", "one"),
    ];
  }
  return [subblock(widgetId, "runtime_fields", "datapack.runtime", "many")];
}

function ventureSignalSubblocks(widgetId: string) {
  return [
    subblock(widgetId, "venture_brief", "datapack.startup", "one"),
    subblock(widgetId, "venture_brief.name", "datapack.startup.name", "one", "venture_brief"),
    subblock(widgetId, "venture_brief.logo", "datapack.startup.logoUrl", "one", "venture_brief"),
    subblock(widgetId, "venture_brief.summary", "datapack.startup.oneLiner", "one", "venture_brief"),
    subblock(widgetId, "venture_brief.tags", "datapack.startup.industries", "many", "venture_brief"),
    subblock(widgetId, "venture_brief.business_model", "datapack.startup.businessModel", "one", "venture_brief"),
    subblock(widgetId, "venture_brief.stage", "datapack.startup.stage", "one", "venture_brief"),
    subblock(widgetId, "venture_brief.revenue_status", "datapack.traction.revenueStatus", "one", "venture_brief"),
    subblock(widgetId, "program_signals", "datapack.program", "many"),
    subblock(widgetId, "program_signals.cohort", "datapack.program.cohort", "one", "program_signals"),
    subblock(widgetId, "readiness", "datapack.acceleratorPresentation", "many"),
    subblock(widgetId, "readiness.score", "datapack.acceleratorPresentation.readinessScore", "one", "readiness"),
  ];
}

function readinessSubblocks(widgetId: string) {
  return [
    subblock(widgetId, "score", "workflow.readiness", "one"),
    subblock(widgetId, "recognition_week", "workflow.recognitionWeek", "one"),
    subblock(widgetId, "required_checks", "workflow.readiness.checks", "many"),
    subblock(widgetId, "required_checks.profile_completeness", "workflow.readiness.checks.profileCompleteness", "one", "required_checks"),
    subblock(widgetId, "required_checks.document_uploads", "workflow.readiness.checks.documentUploads", "one", "required_checks"),
    subblock(widgetId, "required_checks.speaker_info", "workflow.readiness.checks.speakerInfo", "one", "required_checks"),
    subblock(widgetId, "required_checks.event_rsvp", "workflow.readiness.checks.eventRsvp", "one", "required_checks"),
    subblock(widgetId, "required_checks.media_asset_approval", "workflow.readiness.checks.mediaAssetApproval", "one", "required_checks"),
    subblock(widgetId, "source_contract", "datapack.member", "many"),
    subblock(widgetId, "document_contract", "workflow.documents", "many"),
    subblock(widgetId, "action_deeplinks", "action.readiness", "many"),
  ];
}

function mediaKitSubblocks(widgetId: string) {
  return [
    subblock(widgetId, "asset_vault", "workflow.media", "many"),
    subblock(widgetId, "asset_vault.headshots", "workflow.media.assets.headshots", "many", "asset_vault"),
    subblock(widgetId, "asset_vault.logos", "workflow.media.assets.logos", "many", "asset_vault"),
    subblock(widgetId, "asset_vault.bios", "workflow.media.assets.bios", "many", "asset_vault"),
    subblock(widgetId, "asset_vault.press_blurbs", "workflow.media.assets.pressBlurbs", "many", "asset_vault"),
    subblock(widgetId, "asset_vault.social_cards", "workflow.media.assets.socialCards", "many", "asset_vault"),
    subblock(widgetId, "asset_vault.recognition_badges", "workflow.media.assets.recognitionBadges", "many", "asset_vault"),
    subblock(widgetId, "approval_state", "workflow.media.approvals", "many"),
    subblock(widgetId, "version_history", "workflow.media.versionHistory", "many"),
    subblock(widgetId, "download_actions", "action.media", "many"),
  ];
}

function taskListSubblocks(widgetId: string) {
  return [
    subblock(widgetId, "task_groups", "workflow.tasks", "many"),
    subblock(widgetId, "task_groups.open", "workflow.tasks.open", "many", "task_groups"),
    subblock(widgetId, "task_groups.due_this_week", "workflow.tasks.dueThisWeek", "many", "task_groups"),
    subblock(widgetId, "task_groups.overdue", "workflow.tasks.overdue", "many", "task_groups"),
    subblock(widgetId, "task_groups.completed", "workflow.tasks.completed", "many", "task_groups"),
    subblock(widgetId, "task_priority", "workflow.tasks.items.priority", "many"),
    subblock(widgetId, "complete_action", "action.tasks.complete", "many"),
    subblock(widgetId, "source_widget_links", "action.tasks.openSourceWidget", "many"),
  ];
}

function announcementSubblocks(widgetId: string) {
  return [
    subblock(widgetId, "official_posts", "workflow.announcements", "many"),
    subblock(widgetId, "official_posts.pinned", "workflow.announcements.pinned", "many", "official_posts"),
    subblock(widgetId, "official_posts.recent", "workflow.announcements.recent", "many", "official_posts"),
    subblock(widgetId, "official_posts.unread", "workflow.announcements.unread", "many", "official_posts"),
    subblock(widgetId, "official_posts.expired", "workflow.announcements.expired", "many", "official_posts"),
    subblock(widgetId, "read_receipts", "workflow.announcements.readReceipts", "many"),
    subblock(widgetId, "audience_targeting", "workflow.announcements.audienceTargeting", "many"),
    subblock(widgetId, "expiry_rules", "workflow.announcements.expiry", "many"),
    subblock(widgetId, "mark_read_action", "action.announcements.markRead", "many"),
    subblock(widgetId, "cta_actions", "action.announcements.openCta", "many"),
  ];
}

function subblock(
  widgetId: string,
  id: string,
  tokenRoot: string,
  cardinality: PortalBlockRuntimeSubblock["cardinality"],
  parent: PortalBlockRuntimeSubblock["parent"] = "widget",
): PortalBlockRuntimeSubblock {
  return {
    cardinality,
    id,
    input: `input.${id}`,
    parent,
    path: `${widgetId}.${id}`,
    render: `render.${widgetId}.subblock.${id}`,
    token_root: tokenRoot,
  };
}
