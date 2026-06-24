type RuntimeProjectionInput = {
  canonicalFields: Record<string, unknown>;
  derivedFields: Record<string, unknown>;
  input: Record<string, unknown>;
};

type RuntimeRecord = Record<string, unknown>;

export function buildMediaKitProjectionPatch(args: RuntimeProjectionInput) {
  const assets = readArray(args, ["mediaAssets", "assets", "media.assets", "workflow.media.assets"])
    .map((asset, index) => normalizeAsset(asset, index));
  const approved = assets.filter((asset) => asset.approved);
  const awaitingReview = assets.filter((asset) => !asset.approved);
  const byType = groupBy(assets, (asset) => asset.type);
  const versionHistory = assets.flatMap((asset) => asset.versionHistory);
  const downloadActions = assets.map((asset) => ({ assetId: asset.id, fullUrl: asset.fullUrl }));
  const media = {
    assets,
    assetVault: {
      headshots: byType.headshot ?? [],
      logos: byType.logo ?? [],
      bios: byType.bio ?? [],
      pressBlurbs: byType.press_blurb ?? [],
      socialCards: byType.social_card ?? [],
      recognitionBadges: byType.recognition_badge ?? [],
    },
    approvedAssets: approved,
    approvedCount: approved.length,
    awaitingReviewCount: awaitingReview.length,
    totalCount: assets.length,
    headshotCount: byType.headshot?.length ?? 0,
    logoCount: byType.logo?.length ?? 0,
    bioCount: byType.bio?.length ?? 0,
    badgeCount: byType.recognition_badge?.length ?? 0,
    pressAssetCount: (byType.press_blurb?.length ?? 0) + (byType.bio?.length ?? 0),
    socialCardCount: byType.social_card?.length ?? 0,
    approvals: assets.map((asset) => ({
      assetId: asset.id,
      approved: asset.approved,
      approvedBy: asset.approvedBy,
    })),
    assetsApprovalStatus: awaitingReview.length > 0 ? "Needs review" : "Approved",
    versionHistory,
    downloadActions,
    summary: `${approved.length} approved assets · ${awaitingReview.length} awaiting review`,
  };

  return {
    mediaKitStatus: "computed",
    mediaKit: media,
    action: {
      media: {
        download: downloadActions,
        openVersion: versionHistory,
      },
    },
    media_assets: assets,
    workflow: {
      media,
    },
  };
}

export function buildMemberTasksProjectionPatch(args: RuntimeProjectionInput) {
  const tasks = readArray(args, ["tasks", "memberTasks", "workflow.tasks.items"])
    .map((task, index) => normalizeTask(task, index));
  const now = Date.now();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStart = today.getTime();
  const weekFromNow = now + 7 * 24 * 60 * 60 * 1000;
  const openTasks = tasks.filter((task) => !task.done);
  const dueThisWeek = openTasks.filter((task) => task.dueAtMs !== null && task.dueAtMs >= todayStart && task.dueAtMs <= weekFromNow);
  const overdue = openTasks.filter((task) => task.dueAtMs !== null && task.dueAtMs < todayStart);
  const completed = tasks.filter((task) => task.done);
  const completeActions = openTasks.map((task) => ({ taskId: task.id, actionId: "action.tasks.complete" }));
  const sourceWidgetActions = tasks
    .filter((task) => task.linkWidget)
    .map((task) => ({ taskId: task.id, widgetId: task.linkWidget, actionId: "action.tasks.openSourceWidget" }));
  const taskSummary = {
    items: tasks,
    open: openTasks,
    dueThisWeek,
    overdue,
    completed,
    openCount: openTasks.length,
    dueThisWeekCount: dueThisWeek.length,
    overdueCount: overdue.length,
    completedCount: completed.length,
    widgetLinks: [...new Set(tasks.map((task) => task.linkWidget).filter(Boolean))],
    completeActions,
    sourceWidgetActions,
    summary: `${openTasks.length} open tasks · ${dueThisWeek.length} due this week`,
  };

  return {
    tasksRuntimeStatus: "computed",
    action: {
      tasks: {
        complete: completeActions,
        openSourceWidget: sourceWidgetActions,
      },
    },
    memberTasks: taskSummary,
    tasks,
    workflow: {
      tasks: taskSummary,
    },
  };
}

export function buildAnnouncementsProjectionPatch(args: RuntimeProjectionInput) {
  const announcements = readArray(args, ["announcements", "posts", "workflow.announcements.items"])
    .map((announcement, index) => normalizeAnnouncement(announcement, index));
  const now = Date.now();
  const active = announcements
    .filter((announcement) => announcement.expiresAtMs === null || announcement.expiresAtMs > now)
    .sort((a, b) => b.postedAtMs - a.postedAtMs);
  const expired = announcements.filter((announcement) => announcement.expiresAtMs !== null && announcement.expiresAtMs <= now);
  const pinned = active.filter((announcement) => announcement.pinned);
  const recent = active.filter((announcement) => !announcement.pinned);
  const unread = active.filter((announcement) => !announcement.read);
  const readReceipts = active.map((announcement) => ({
    announcementId: announcement.id,
    read: announcement.read,
    readBy: announcement.readBy,
    readCount: announcement.readBy.length,
  }));
  const expiry = active
    .filter((announcement) => announcement.expiresAt)
    .map((announcement) => ({
      announcementId: announcement.id,
      expiresAt: announcement.expiresAt,
      expiresLabel: announcement.expiresLabel,
    }));
  const ctaActions = active
    .filter((announcement) => announcement.cta?.url)
    .map((announcement) => ({
      announcementId: announcement.id,
      actionId: "action.announcements.openCta",
      label: announcement.cta?.label ?? "Open",
      url: announcement.cta?.url ?? "",
    }));
  const markReadActions = unread.map((announcement) => ({
    announcementId: announcement.id,
    actionId: "action.announcements.markRead",
  }));
  const feed = {
    items: active,
    active,
    pinned,
    recent,
    unread,
    expired,
    activeCount: active.length,
    unreadCount: unread.length,
    pinnedCount: pinned.length,
    expiredCount: expired.length,
    audienceTargeting: [...new Set(active.flatMap((announcement) => announcement.audience))],
    readReceipts,
    expiry,
    ctaActions,
    attachmentCount: active.reduce((count, announcement) => count + announcement.attachments.length, 0),
    summary: `${active.length} active announcements · ${unread.length} unread · ${pinned.length} pinned`,
  };

  return {
    announcementsRuntimeStatus: "computed",
    action: {
      announcements: {
        markRead: markReadActions,
        openCta: ctaActions,
      },
    },
    announcements: active,
    announcementsFeed: feed,
    workflow: {
      announcements: feed,
    },
  };
}

function readArray(args: RuntimeProjectionInput, paths: readonly string[]) {
  for (const source of [args.input, args.derivedFields, args.canonicalFields]) {
    for (const path of paths) {
      const value = readPath(source, path);
      if (Array.isArray(value)) return value;
    }
  }
  return [];
}

function readPath(source: RuntimeRecord, path: string): unknown {
  if (path in source) return source[path];
  return path.split(".").reduce<unknown>((current, part) => (
    current && typeof current === "object" && !Array.isArray(current)
      ? (current as RuntimeRecord)[part]
      : undefined
  ), source);
}

function normalizeAsset(value: unknown, index: number) {
  const record = isRecord(value) ? value : {};
  const type = normalizeAssetType(readString(record.type ?? record.assetType ?? record.asset_type, "asset"));
  return {
    id: readString(record.id, `asset_${index + 1}`),
    type,
    fullUrl: readString(record.fullUrl ?? record.full_url ?? record.url, ""),
    thumbnail: readString(record.thumbnail ?? record.thumb_url ?? record.thumbnailUrl, ""),
    dimensions: readString(record.dimensions, ""),
    approved: readBoolean(record.approved, false),
    approvedBy: readString(record.approvedBy ?? record.approved_by, ""),
    downloadCount: readNumber(record.downloadCount ?? record.downloads, 0),
    versionHistory: Array.isArray(record.versionHistory) ? record.versionHistory : [],
  };
}

function normalizeAssetType(value: string) {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (normalized.includes("headshot")) return "headshot";
  if (normalized.includes("logo")) return "logo";
  if (normalized.includes("bio")) return "bio";
  if (normalized.includes("press")) return "press_blurb";
  if (normalized.includes("social")) return "social_card";
  if (normalized.includes("badge") || normalized.includes("recognition")) return "recognition_badge";
  return normalized || "asset";
}

function normalizeTask(value: unknown, index: number) {
  const record = isRecord(value) ? value : {};
  const dueAt = readString(record.dueAt ?? record.due_at, "");
  const title = readString(record.title, defaultTaskTitle(index));
  const done = readBoolean(record.done ?? record.completed, false);
  const dueAtMs = dueAt ? Date.parse(dueAt) : null;
  return {
    id: readString(record.id, `task_${index + 1}`),
    title,
    description: readString(record.description, ""),
    dueAt,
    dueAtMs: dueAtMs !== null && Number.isFinite(dueAtMs) ? dueAtMs : null,
    dueLabel: readString(record.dueLabel ?? record.due_label, buildDueLabel(dueAt, done)),
    priority: readString(record.priority, "normal"),
    linkWidget: readString(record.linkWidget ?? record.link_widget, inferTaskWidgetLink(title)),
    done,
    completedAt: readString(record.completedAt ?? record.completed_at ?? record.updatedAt ?? record.updated_at, ""),
  };
}

function defaultTaskTitle(index: number) {
  return [
    "Upload headshot",
    "Confirm attendance",
    "Review bio",
    "Submit speaker topics",
    "Approve profile",
  ][index] ?? "Member task";
}

function inferTaskWidgetLink(title: string) {
  const normalized = title.toLowerCase();
  if (normalized.includes("headshot")) return "media_kit";
  if (normalized.includes("attendance") || normalized.includes("rsvp")) return "event_schedule";
  if (normalized.includes("bio") || normalized.includes("profile")) return "profile_builder";
  if (normalized.includes("speaker")) return "speaker_bureau";
  return "";
}

function buildDueLabel(dueAt: string, done: boolean) {
  if (done) return "Done";
  if (!dueAt) return "No due date";
  const dueMs = Date.parse(dueAt);
  if (!Number.isFinite(dueMs)) return "Scheduled";
  const days = Math.ceil((dueMs - Date.now()) / (24 * 60 * 60 * 1000));
  if (days < 0) return "Overdue";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 7) return `In ${days} days`;
  return "Scheduled";
}

function normalizeAnnouncement(value: unknown, index: number) {
  const record = isRecord(value) ? value : {};
  const expiresAt = readString(record.expiresAt ?? record.expires_at, "");
  const postedAt = readString(record.postedAt ?? record.posted_at, "");
  const readBy = record.readBy ?? record.read_by;
  const postedAtMs = postedAt ? Date.parse(postedAt) : 0;
  const expiresAtMs = expiresAt ? Date.parse(expiresAt) : null;
  const cta = normalizeCta(record);
  const read = readBoolean(record.read, readBoolean(record.unread, true) === false);
  return {
    id: readString(record.id, `announcement_${index + 1}`),
    title: readString(record.title, "Announcement"),
    body: readString(record.body, ""),
    category: normalizeAnnouncementCategory(
      readString(record.category ?? record.type, ""),
      readString(record.title, ""),
      readString(record.body, ""),
    ),
    channel: readString(record.channel, "official"),
    pinned: readBoolean(record.pinned, false),
    postedAt,
    postedAtMs: Number.isFinite(postedAtMs) ? postedAtMs : 0,
    expiresAt,
    expiresAtMs: expiresAtMs !== null && Number.isFinite(expiresAtMs) ? expiresAtMs : null,
    expiresLabel: buildExpiryLabel(expiresAt),
    audience: Array.isArray(record.audience) ? record.audience.map(String) : [],
    readBy: Array.isArray(readBy) ? readBy.map(String) : [],
    read,
    unread: !read,
    cta,
    attachments: Array.isArray(record.attachments) ? record.attachments : [],
  };
}

function normalizeCta(record: RuntimeRecord) {
  if (isRecord(record.cta)) {
    return {
      label: readString(record.cta.label, "Open"),
      url: readString(record.cta.url, ""),
    };
  }
  const url = readString(record.ctaUrl ?? record.cta_url, "");
  if (!url) return null;
  return {
    label: readString(record.ctaLabel ?? record.cta_label, "Open"),
    url,
  };
}

function normalizeAnnouncementCategory(value: string, title = "", body = "") {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (normalized) return normalized;
  const text = `${title} ${body}`.toLowerCase();
  if (text.includes("deadline") || text.includes("due")) return "deadline";
  if (text.includes("event") || text.includes("recognition week")) return "event_notice";
  if (text.includes("sponsor") || text.includes("nomination")) return "sponsor_opportunity";
  if (text.includes("travel") || text.includes("flight") || text.includes("hotel")) return "travel_reminder";
  return "official_update";
}

function buildExpiryLabel(expiresAt: string) {
  if (!expiresAt) return "";
  const expiresMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresMs)) return "Scheduled expiry";
  const days = Math.ceil((expiresMs - Date.now()) / (24 * 60 * 60 * 1000));
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  if (days <= 14) return `Expires in ${days} days`;
  return "Expiring later";
}

function groupBy<T>(items: readonly T[], readKey: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((groups, item) => {
    const key = readKey(item);
    groups[key] = [...(groups[key] ?? []), item];
    return groups;
  }, {});
}

function isRecord(value: unknown): value is RuntimeRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function readNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}
