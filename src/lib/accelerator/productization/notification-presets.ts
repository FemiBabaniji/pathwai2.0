import type {
  AcceleratorNotificationPreset,
  AcceleratorNotificationPurposeKey,
} from "./schema";

const PURPOSES = [
  "portal_ready",
  "update_request",
  "context_refresh",
  "stale_profile_nudge",
] as const satisfies readonly AcceleratorNotificationPurposeKey[];

export const ACCELERATOR_NOTIFICATION_PRESETS = {
  bfn_founder_notifications_v1: {
    key: "bfn_founder_notifications_v1",
    name: "BFN Founder Notifications V1",
    enabledPurposes: PURPOSES,
    defaultCadence: {
      portal_ready: "immediate_once",
      update_request: "operator_initiated",
      context_refresh: "monthly",
      stale_profile_nudge: "biweekly_after_stale_signal",
    },
    copyFamilies: {
      portal_ready: "warm_networking",
      update_request: "high_touch_review",
      context_refresh: "networking_refresh",
      stale_profile_nudge: "networking_urgency",
    },
    requiresOperatorApprovalFor: [
      "update_request",
      "context_refresh",
      "stale_profile_nudge",
    ],
    subjectTemplates: {
      portal_ready: "Your founder networking portal is ready",
      update_request: "Please refresh your founder networking profile",
      context_refresh: "Share your latest founder update",
      stale_profile_nudge: "Your networking profile could use one more update",
    },
    bodyTemplates: {
      portal_ready: "Your founder networking portal is ready to review. Open it, strengthen any sections that need more signal, and start using it for introductions across the program.",
      update_request: "Please review your founder networking profile and add any new context that would make introductions, matching, and operator support more accurate.",
      context_refresh: "Share any new traction, positioning, asks, or founder-development context so your networking profile stays current and the tenant controller can improve search and matching.",
      stale_profile_nudge: "Your networking profile is missing enough recent signal that matching and discovery quality are starting to drop. Add one or two current updates so the right people can find and help you.",
    },
  },
  generic_founder_notifications_v1: {
    key: "generic_founder_notifications_v1",
    name: "Generic Founder Notifications V1",
    enabledPurposes: PURPOSES,
    defaultCadence: {
      portal_ready: "immediate_once",
      update_request: "operator_initiated",
      context_refresh: "monthly",
      stale_profile_nudge: "monthly_after_stale_signal",
    },
    copyFamilies: {
      portal_ready: "concise_networking",
      update_request: "concise_review",
      context_refresh: "concise_refresh",
      stale_profile_nudge: "concise_refresh",
    },
    requiresOperatorApprovalFor: [
      "update_request",
      "context_refresh",
      "stale_profile_nudge",
    ],
    subjectTemplates: {
      portal_ready: "Your founder networking portal is ready",
      update_request: "Please refresh your founder profile",
      context_refresh: "Share your latest founder update",
      stale_profile_nudge: "Your founder profile needs a refresh",
    },
    bodyTemplates: {
      portal_ready: "Your founder networking portal is ready to review. Open it, tighten any thin sections, and use it to make stronger introductions across the program.",
      update_request: "Please review your founder profile and add any recent context that would improve introductions, matching, and operator support.",
      context_refresh: "Share any new traction, positioning, asks, or founder-development context so your profile stays current and search stays accurate.",
      stale_profile_nudge: "Your founder profile is missing enough recent signal that search and matching quality are starting to drop. Add one or two current updates so the right people can find and help you.",
    },
  },
} as const satisfies Record<string, AcceleratorNotificationPreset>;

export function getAcceleratorNotificationPreset(key: string | null | undefined) {
  if (!key) return null;
  return ACCELERATOR_NOTIFICATION_PRESETS[key as keyof typeof ACCELERATOR_NOTIFICATION_PRESETS] ?? null;
}

export function isAcceleratorNotificationPurposeEnabled(args: {
  preset: AcceleratorNotificationPreset;
  purpose: AcceleratorNotificationPurposeKey;
}) {
  return args.preset.enabledPurposes.includes(args.purpose);
}
