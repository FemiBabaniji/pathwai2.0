import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
  type AcceleratorTerminologyProfileKey,
} from "@/lib/accelerator/productization";

type FounderPortalReadyEventDb = {
  rpc: (
    fn: string,
    args: {
      p_engagement_id: string;
      p_event_type: string;
      p_payload: Record<string, unknown>;
      p_actor_id: string | null;
      p_actor_type: string;
      p_automation_account_id: string | null;
    },
  ) => PromiseLike<{ error?: unknown }>;
};

export const FOUNDER_PORTAL_READY_EVENT_TYPES = {
  PORTAL_BOOTSTRAPPED: "founder_networking_portal_bootstrapped",
  PORTAL_READY_NOTIFICATION_REQUESTED: "founder_networking_portal_ready_notification_requested",
  PORTAL_READY_NOTIFICATION_SENT: "founder_networking_portal_ready_notification_sent",
} as const;

export type FounderPortalReadySource =
  | "public_founder_intake"
  | "airtable_founder_ingestion"
  | "accelerator_intake";

export type FounderPortalReadyDelivery =
  | "in_app_response"
  | "async_notification_request"
  | "none";

export type FounderPortalReadyStatus =
  | "delivered_in_app"
  | "notification_requested"
  | "not_requested";

export type FounderPortalReadyState = {
  status: FounderPortalReadyStatus;
  source: FounderPortalReadySource;
  delivery: FounderPortalReadyDelivery;
  title: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  note: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  portalSlug: string | null;
  portalToken: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildPortalReadyTitle(startupName: string, transform: (text: string) => string) {
  return transform(`${startupName} networking portal is ready`);
}

function buildPortalReadyDescription(
  founderName: string | null,
  startupName: string,
  transform: (text: string) => string,
) {
  const intro = founderName
    ? `${founderName}, your founder networking portal for ${startupName} is live.`
    : `Your founder networking portal for ${startupName} is live.`;
  return transform(`${intro} Review it, strengthen any sections that need more signal, and use it to make stronger introductions across the program.`);
}

function buildPortalReadyNote(transform: (text: string) => string) {
  return transform("Some sections may still benefit from more detail. Open the portal to review your networking profile and improve the parts that matter most.");
}

function buildPortalReadySummary(portalReady: FounderPortalReadyState) {
  switch (portalReady.status) {
    case "delivered_in_app":
      return "Founder networking portal bootstrapped and delivered in the intake response.";
    case "notification_requested":
      return "Founder networking portal bootstrapped and queued for founder notification.";
    default:
      return "Founder networking portal bootstrapped.";
  }
}

export function buildFounderPortalReadyState(args: {
  founderName?: string | null;
  founderEmail?: string | null;
  startupName: string;
  portalUrl: string;
  portalSlug?: string | null;
  portalToken?: string | null;
  source: FounderPortalReadySource;
  status: FounderPortalReadyStatus;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
}) {
  const terminologyProfile = getAcceleratorTerminologyProfile(
    args.terminologyProfileKey ?? "default_founder_networking_v1",
  ) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!;
  const transform = (text: string) => applyAcceleratorTerminologyText({
    profile: terminologyProfile,
    text,
  });
  return {
    status: args.status,
    source: args.source,
    delivery: args.status === "delivered_in_app"
      ? "in_app_response"
      : args.status === "notification_requested"
        ? "async_notification_request"
        : "none",
    title: buildPortalReadyTitle(args.startupName, transform),
    description: buildPortalReadyDescription(readString(args.founderName), args.startupName, transform),
    ctaLabel: transform("Open networking portal"),
    ctaUrl: args.portalUrl,
    note: buildPortalReadyNote(transform),
    founderName: readString(args.founderName),
    founderEmail: readString(args.founderEmail),
    startupName: args.startupName,
    portalSlug: readString(args.portalSlug),
    portalToken: readString(args.portalToken),
  } satisfies FounderPortalReadyState;
}

async function insertFounderPortalEvent(args: {
  db: FounderPortalReadyEventDb;
  portalId: string;
  actorId: string | null;
  actorType: string;
  eventType: string;
  payload: Record<string, unknown>;
}) {
  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: args.eventType,
    p_payload: args.payload,
    p_actor_id: args.actorId,
    p_actor_type: args.actorType,
    p_automation_account_id: null,
  });

  if (error) {
    const message = (
      error
      && typeof error === "object"
      && "message" in error
      && typeof (error as { message?: unknown }).message === "string"
    )
      ? (error as { message: string }).message
      : error;
    console.error("[founder-portal-ready] failed to record event", {
      eventType: args.eventType,
      portalId: args.portalId,
      error: message,
    });
  }
}

export async function recordFounderPortalReadyEvents(args: {
  db: FounderPortalReadyEventDb;
  portalId: string;
  actorId: string | null;
  actorType?: "user" | "system";
  founderName?: string | null;
  founderEmail?: string | null;
  startupName: string;
  templateVersionId?: string | null;
  observationId?: string | null;
  mode?: "created" | "updated" | null;
  portalReady: FounderPortalReadyState;
}) {
  const actorType = args.actorType ?? "user";
  const founderName = readString(args.founderName);
  const founderEmail = readString(args.founderEmail);
  const basePayload = {
    summary: buildPortalReadySummary(args.portalReady),
    startupName: args.startupName,
    founderName,
    founderEmail,
    templateVersionId: readString(args.templateVersionId),
    observationId: readString(args.observationId),
    mode: readString(args.mode),
    portalReady: args.portalReady,
  } satisfies Record<string, unknown>;

  await insertFounderPortalEvent({
    db: args.db,
    portalId: args.portalId,
    actorId: args.actorId,
    actorType,
    eventType: FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_BOOTSTRAPPED,
    payload: basePayload,
  });

  if (args.portalReady.status === "notification_requested" || args.portalReady.status === "delivered_in_app") {
    await insertFounderPortalEvent({
      db: args.db,
      portalId: args.portalId,
      actorId: args.actorId,
      actorType,
      eventType: FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_READY_NOTIFICATION_REQUESTED,
      payload: {
        ...basePayload,
        summary: args.portalReady.status === "delivered_in_app"
          ? "Founder portal-ready notification requested and delivered in the intake response."
          : "Founder portal-ready notification requested.",
        purpose: "portal_ready",
        audience: "founder",
      },
    });
  }

  if (args.portalReady.status === "delivered_in_app") {
    await insertFounderPortalEvent({
      db: args.db,
      portalId: args.portalId,
      actorId: args.actorId,
      actorType,
      eventType: FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_READY_NOTIFICATION_SENT,
      payload: {
        ...basePayload,
        summary: "Founder portal-ready notification delivered in the founder intake response.",
        purpose: "portal_ready",
        audience: "founder",
        deliveryChannel: "in_app_response",
      },
    });
  }
}
