export type RecognitionWeekReadinessCheckId =
  | "profileCompleteness"
  | "documentUploads"
  | "speakerInfo"
  | "eventRsvp"
  | "mediaAssetApproval";

export type RecognitionWeekReadinessCheckState = "complete" | "needs_review" | "missing";

export type RecognitionWeekReadinessCheck = {
  id: RecognitionWeekReadinessCheckId;
  label: string;
  state: RecognitionWeekReadinessCheckState;
  complete: boolean;
  detail: string;
  sourceToken: string;
  sourceWidgetId: string;
};

export type RecognitionWeekReadinessProjection = {
  pct: number;
  score: number;
  status: "ready" | "watch" | "needs_action";
  completeCount: number;
  pendingCount: number;
  totalCount: number;
  summary: string;
  computedForEvent: "recognition-week";
  checks: Record<RecognitionWeekReadinessCheckId, RecognitionWeekReadinessCheck>;
};

const CHECK_DEFINITIONS = [
  ["profileCompleteness", "Profile complete", "datapack.member.profileCompleteness", "founder_snapshot"],
  ["documentUploads", "Documents uploaded", "workflow.documents.approvalStatus", "documents"],
  ["speakerInfo", "Speaker info", "datapack.speaker.infoCompleteness", "readiness_scorecard"],
  ["eventRsvp", "Event RSVP", "workflow.event.rsvpStatus", "readiness_scorecard"],
  ["mediaAssetApproval", "Media assets approved", "workflow.media.assetsApprovalStatus", "documents"],
] as const satisfies readonly [
  RecognitionWeekReadinessCheckId,
  string,
  string,
  string,
][];

export function buildRecognitionWeekReadinessPatch(args: {
  canonicalFields?: Record<string, unknown>;
  derivedFields?: Record<string, unknown>;
  input?: Record<string, unknown>;
}) {
  const readiness = buildRecognitionWeekReadinessProjection(args);
  return {
    readinessStatus: "computed",
    readinessScore: readiness.score,
    readinessLabel: readiness.status,
    readiness,
    recognitionWeekReadiness: readiness,
  };
}

export function buildRecognitionWeekReadinessProjection(args: {
  canonicalFields?: Record<string, unknown>;
  derivedFields?: Record<string, unknown>;
  input?: Record<string, unknown>;
}): RecognitionWeekReadinessProjection {
  const source = {
    ...(args.canonicalFields ?? {}),
    ...(args.derivedFields ?? {}),
    ...(args.input ?? {}),
  };
  const checks = Object.fromEntries(
    CHECK_DEFINITIONS.map(([id, label, sourceToken, sourceWidgetId]) => [
      id,
      buildReadinessCheck({ id, label, source, sourceToken, sourceWidgetId }),
    ]),
  ) as Record<RecognitionWeekReadinessCheckId, RecognitionWeekReadinessCheck>;
  const allChecks = Object.values(checks);
  const completeCount = allChecks.filter((check) => check.complete).length;
  const totalCount = allChecks.length;
  const pct = totalCount === 0 ? 0 : Math.round((completeCount / totalCount) * 100);

  return {
    pct,
    score: pct,
    status: pct >= 85 ? "ready" : pct >= 65 ? "watch" : "needs_action",
    completeCount,
    pendingCount: totalCount - completeCount,
    totalCount,
    summary: `${completeCount} of ${totalCount} Recognition Week checks complete`,
    computedForEvent: "recognition-week",
    checks,
  };
}

function buildReadinessCheck(args: {
  id: RecognitionWeekReadinessCheckId;
  label: string;
  source: Record<string, unknown>;
  sourceToken: string;
  sourceWidgetId: string;
}): RecognitionWeekReadinessCheck {
  const state = classifyCheckState(args.id, args.source);
  return {
    id: args.id,
    label: args.label,
    state,
    complete: state === "complete",
    detail: detailForCheck(args.label, state),
    sourceToken: args.sourceToken,
    sourceWidgetId: args.sourceWidgetId,
  };
}

function classifyCheckState(
  id: RecognitionWeekReadinessCheckId,
  source: Record<string, unknown>,
): RecognitionWeekReadinessCheckState {
  const value = firstValue(source, pathsForCheck(id));
  if (isCompleteSignal(value)) return "complete";
  if (isReviewSignal(value)) return "needs_review";
  return "missing";
}

function pathsForCheck(id: RecognitionWeekReadinessCheckId) {
  const paths = {
    profileCompleteness: ["profileCompleteness", "profile.complete", "member.profileCompleteness", "readiness.profileCompleteness"],
    documentUploads: ["documentUploads", "documents.approvalStatus", "documentsApproved", "readiness.documentUploads"],
    speakerInfo: ["speakerInfo", "speaker.infoCompleteness", "speakerTopics", "readiness.speakerInfo"],
    eventRsvp: ["eventRsvp", "event.rsvpStatus", "rsvpStatus", "readiness.eventRsvp"],
    mediaAssetApproval: ["mediaAssetApproval", "media.assetsApprovalStatus", "mediaAssetsApproved", "readiness.mediaAssetApproval"],
  } satisfies Record<RecognitionWeekReadinessCheckId, readonly string[]>;
  return paths[id];
}

function firstValue(source: Record<string, unknown>, paths: readonly string[]) {
  for (const path of paths) {
    const value = readPath(source, path);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
}

function readPath(source: Record<string, unknown>, path: string): unknown {
  if (path in source) return source[path];
  return path.split(".").reduce<unknown>((current, segment) => (
    current && typeof current === "object" && segment in current
      ? (current as Record<string, unknown>)[segment]
      : undefined
  ), source);
}

function isCompleteSignal(value: unknown) {
  if (value === true) return true;
  if (typeof value === "number") return value >= 80;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value !== "string") return false;
  return /^(approved|attending|complete|completed|confirmed|done|ready|received|submitted|yes)$/i.test(value.trim());
}

function isReviewSignal(value: unknown) {
  if (typeof value === "number") return value > 0;
  if (typeof value !== "string") return false;
  return /^(draft|in_review|needs_review|partial|pending|uploaded|watch)$/i.test(value.trim());
}

function detailForCheck(label: string, state: RecognitionWeekReadinessCheckState) {
  if (state === "complete") return `${label} is complete`;
  if (state === "needs_review") return `${label} needs review`;
  return `${label} is missing`;
}
