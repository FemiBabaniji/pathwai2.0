import crypto from "node:crypto";
import type {
  NetworkingExperimentAssignment,
  NetworkingExperimentDefinition,
  NetworkingExperimentKey,
  NetworkingExperimentStatus,
  TenantExperimentControl,
  TenantRolloutEvaluation,
} from "./schema";

export const NETWORKING_EXPERIMENT_DEFINITIONS: readonly NetworkingExperimentDefinition[] = [
  {
    key: "stale_profile_nudge_copy",
    label: "Stale-profile nudge copy",
    description: "Tests whether supportive or urgency-framed stale-profile nudges produce better update rates.",
    surface: "campaign_copy",
    assignmentUnit: "portal",
    variants: [
      { key: "supportive_gap", label: "Supportive gap framing", description: "Frames the nudge around help and visibility." },
      { key: "matching_urgency", label: "Matching urgency framing", description: "Frames the nudge around matching quality loss." },
    ],
    metrics: {
      primaryMetric: "updateAfterCampaignRate",
      guardrailMetrics: ["suppressionRate", "failureRate"],
    },
    eligibilityFeature: "founder_intro_recommendations",
  },
  {
    key: "context_refresh_prompt",
    label: "Context refresh prompt",
    description: "Tests how the founder context agent frames new updates and background submissions.",
    surface: "context_agent",
    assignmentUnit: "portal",
    variants: [
      { key: "networking_outcomes", label: "Networking outcomes", description: "Frames updates around intros and relationship outcomes." },
      { key: "traction_story", label: "Traction story", description: "Frames updates around proof, traction, and momentum." },
    ],
    metrics: {
      primaryMetric: "proposalConfirmRate",
      guardrailMetrics: ["proposalRejectRate"],
    },
    eligibilityFeature: "founder_context_agent",
  },
  {
    key: "proposal_confirm_cta",
    label: "Proposal confirm CTA",
    description: "Tests proposal-confirmation language in the founder review surface.",
    surface: "proposal_review",
    assignmentUnit: "portal",
    variants: [
      { key: "confirm_profile", label: "Confirm profile update", description: "Explicitly references the visible profile." },
      { key: "publish_changes", label: "Publish these changes", description: "Frames confirmation as publishing reviewed changes." },
    ],
    metrics: {
      primaryMetric: "proposalConfirmRate",
      guardrailMetrics: ["proposalRevertRate", "proposalRejectRate"],
    },
    eligibilityFeature: "proposal_review_v2",
  },
  {
    key: "onboarding_step_copy",
    label: "Onboarding step copy",
    description: "Tests whether concise or guided onboarding copy improves completion.",
    surface: "onboarding",
    assignmentUnit: "tenant",
    variants: [
      { key: "fast_track", label: "Fast-track", description: "Emphasizes getting to the first portal quickly." },
      { key: "guided_setup", label: "Guided setup", description: "Emphasizes a more supported setup walkthrough." },
    ],
    metrics: {
      primaryMetric: "portalCompletionRate",
      guardrailMetrics: ["medianTimeFromIntakeToStrongNetworkingProfileHours"],
    },
    eligibilityFeature: "network_health_dashboard",
  },
  {
    key: "portal_ready_email",
    label: "Portal-ready email",
    description: "Tests whether portal-ready notifications perform better with value-framing or completeness-framing.",
    surface: "portal_ready",
    assignmentUnit: "portal",
    variants: [
      { key: "instant_value", label: "Instant value", description: "Highlights immediate discovery and introductions." },
      { key: "complete_profile", label: "Complete profile", description: "Highlights strengthening a few sections before networking." },
    ],
    metrics: {
      primaryMetric: "campaignResponseRate",
      guardrailMetrics: ["suppressionRate", "failureRate"],
    },
    eligibilityFeature: "founder_intro_recommendations",
  },
] as const;

export const NETWORKING_EXPERIMENT_DEFINITIONS_BY_KEY = new Map(
  NETWORKING_EXPERIMENT_DEFINITIONS.map((definition) => [definition.key, definition] as const),
);

function hashExperimentSubject(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function findDefinition(key: NetworkingExperimentKey) {
  return NETWORKING_EXPERIMENT_DEFINITIONS_BY_KEY.get(key) ?? null;
}

export function normalizeTenantExperimentControl(
  value: unknown,
): TenantExperimentControl | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const key = typeof record.key === "string" ? record.key : null;
  const status = typeof record.status === "string" ? record.status : null;
  if (!key || !status || !findDefinition(key as NetworkingExperimentKey)) {
    return null;
  }
  if (status !== "draft" && status !== "running" && status !== "paused" && status !== "completed") {
    return null;
  }

  return {
    key: key as NetworkingExperimentKey,
    status: status as NetworkingExperimentStatus,
    variantKeys: Array.isArray(record.variantKeys)
      ? record.variantKeys.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [],
    note: typeof record.note === "string" && record.note.trim().length > 0 ? record.note.trim() : null,
    startedAt: typeof record.startedAt === "string" && record.startedAt.trim().length > 0 ? record.startedAt : null,
  };
}

export function resolveNetworkingExperimentAssignments(args: {
  rollout: TenantRolloutEvaluation;
  tenantId: string;
  founderId?: string | null;
  portalId?: string | null;
}) : NetworkingExperimentAssignment[] {
  const assignments: NetworkingExperimentAssignment[] = [];

  for (const control of args.rollout.experimentControls) {
    if (control.status !== "running") continue;

    const definition = findDefinition(control.key);
    if (!definition) continue;
    if (definition.eligibilityFeature && !args.rollout.features[definition.eligibilityFeature]?.enabled) {
      continue;
    }

    const subjectId = definition.assignmentUnit === "tenant"
      ? args.tenantId
      : definition.assignmentUnit === "founder"
        ? args.founderId ?? null
        : args.portalId ?? null;

    if (!subjectId) continue;

    const variants = control.variantKeys.length > 0
      ? definition.variants.filter((variant) => control.variantKeys.includes(variant.key))
      : definition.variants;

    if (variants.length === 0) continue;

    const hash = hashExperimentSubject(`${definition.key}:${subjectId}`);
    const bucket = parseInt(hash.slice(0, 8), 16);
    const variant = variants[bucket % variants.length];

    assignments.push({
      experimentKey: definition.key,
      variant: variant.key,
      assignmentUnit: definition.assignmentUnit,
      subjectId,
    });
  }

  return assignments.sort((left, right) => left.experimentKey.localeCompare(right.experimentKey));
}

export function getNetworkingExperimentAssignmentVariant(args: {
  assignments: readonly NetworkingExperimentAssignment[];
  key: NetworkingExperimentKey;
}) {
  return args.assignments.find((assignment) => assignment.experimentKey === args.key)?.variant ?? null;
}

export function detectNetworkingExperimentSurfaceConflicts(args: {
  controls: readonly TenantExperimentControl[];
}) {
  const running = args.controls.filter((control) => control.status === "running");
  const activeBySurface = new Map<string, string[]>();

  for (const control of running) {
    const definition = findDefinition(control.key);
    if (!definition) continue;
    const bucket = activeBySurface.get(definition.surface) ?? [];
    bucket.push(definition.key);
    activeBySurface.set(definition.surface, bucket);
  }

  return [...activeBySurface.entries()]
    .filter(([, keys]) => keys.length > 1)
    .map(([surface, keys]) => ({
      surface,
      experimentKeys: keys.sort(),
    }));
}

