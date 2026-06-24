"use client";

import {
  buildAcceleratorNotificationBlockPayload,
  createAcceleratorNotificationBlockDraft,
  readAcceleratorNotificationBlockPrimitive,
  type AcceleratorNotificationBlockDraft,
  type AcceleratorNotificationBlockType,
} from "@/lib/accelerator/notifications/notification-block-primitives";

export type AcceleratorNotificationDeliveryRoute =
  | {
    kind: "portal_request";
    launchMode?: "send_now";
    requestBasePath: string;
  };

export const DEFAULT_ACCELERATOR_NOTIFICATION_DELIVERY_ROUTE = {
  kind: "portal_request",
  launchMode: "send_now",
  requestBasePath: "/api/accelerator/requests",
} satisfies AcceleratorNotificationDeliveryRoute;

export async function deliverAcceleratorNotificationBlock(args: {
  draft?: AcceleratorNotificationBlockDraft;
  route?: AcceleratorNotificationDeliveryRoute;
  sourceReference?: string | null;
  targetPortalIds: readonly string[];
  tenantSlug?: string | null;
  type?: AcceleratorNotificationBlockType;
}) {
  const route = args.route ?? DEFAULT_ACCELERATOR_NOTIFICATION_DELIVERY_ROUTE;
  if (route.kind !== "portal_request") {
    throw new Error("Unsupported notification delivery route.");
  }

  const draft = args.draft ?? (
    args.type ? createAcceleratorNotificationBlockDraft(args.type) : null
  );
  if (!draft) {
    throw new Error("Notification block type is required.");
  }
  const primitive = readAcceleratorNotificationBlockPrimitive(draft.type);
  const payload = buildAcceleratorNotificationBlockPayload({
    draft,
    sourceReference: args.sourceReference,
    targetPortalIds: args.targetPortalIds,
  });
  const slug = await savePortalRequestBlock({
    payload,
    requestBasePath: route.requestBasePath,
    slug: primitive.slug,
    tenantSlug: args.tenantSlug ?? null,
  });
  await publishPortalRequestBlock({
    launchMode: route.launchMode ?? "send_now",
    requestBasePath: route.requestBasePath,
    slug,
    tenantSlug: args.tenantSlug ?? null,
  });
  return { route: route.kind, slug };
}

async function savePortalRequestBlock(args: {
  payload: ReturnType<typeof buildAcceleratorNotificationBlockPayload>;
  requestBasePath: string;
  slug: string;
  tenantSlug: string | null;
}) {
  const updateResponse = await fetch(
    `${args.requestBasePath}/${encodeURIComponent(args.slug)}`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...args.payload,
        tenantSlug: args.tenantSlug,
      }),
    },
  );
  if (updateResponse.ok) {
    const payload = await readPayload(updateResponse);
    return payload.request?.slug ?? args.slug;
  }
  if (updateResponse.status !== 404) {
    throw new Error(readError(await readPayload(updateResponse), "Failed to save notification block."));
  }

  const createResponse = await fetch(args.requestBasePath, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...args.payload,
      tenantSlug: args.tenantSlug,
    }),
  });
  const payload = await readPayload(createResponse);
  if (!createResponse.ok) {
    throw new Error(readError(payload, "Failed to create notification block."));
  }
  return payload.request?.slug ?? args.slug;
}

async function publishPortalRequestBlock(args: {
  launchMode: "send_now";
  requestBasePath: string;
  slug: string;
  tenantSlug: string | null;
}) {
  const response = await fetch(
    `${args.requestBasePath}/${encodeURIComponent(args.slug)}/publish`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        launchMode: args.launchMode,
        tenantSlug: args.tenantSlug,
      }),
    },
  );
  const payload = await readPayload(response);
  if (!response.ok) {
    throw new Error(readError(payload, "Failed to deliver notification block."));
  }
}

async function readPayload(response: Response) {
  return response.json().catch(() => ({})) as Promise<{
    error?: string;
    request?: { slug?: string | null };
  }>;
}

function readError(
  payload: { error?: string } | null | undefined,
  fallback: string,
) {
  return typeof payload?.error === "string" ? payload.error : fallback;
}
