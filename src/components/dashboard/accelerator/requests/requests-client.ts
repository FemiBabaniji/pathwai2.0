"use client";

import {
  buildRequestPayload,
  buildScheduledAt,
  readString,
  type FrameBuilderState,
  type RequestsWorkspaceMutationResult,
} from "./requests-workspace-shared";

export type RequestsWorkspaceTransport = {
  requestBasePath: string;
};

function buildRequestPath(args: {
  slug?: string | null;
  transport: RequestsWorkspaceTransport;
}) {
  if (!args.slug) {
    return args.transport.requestBasePath;
  }

  return `${args.transport.requestBasePath}/${encodeURIComponent(args.slug)}`;
}

function buildPublishPath(args: {
  slug: string;
  transport: RequestsWorkspaceTransport;
}) {
  return `${buildRequestPath({ slug: args.slug, transport: args.transport })}/publish`;
}

async function readPayload(response: Response) {
  return response.json().catch(() => ({})) as Promise<{ error?: string; request?: { slug?: string | null } }>;
}

export async function publishRequestsWorkspaceCycle(args: {
  launchMode: FrameBuilderState["launchMode"];
  scheduledAt: string | null;
  slug: string;
  transport: RequestsWorkspaceTransport;
}) {
  try {
    const response = await fetch(buildPublishPath({
      slug: args.slug,
      transport: args.transport,
    }), {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        launchMode: args.launchMode,
        scheduledAt: args.scheduledAt,
      }),
    });
    const payload = await readPayload(response);
    if (!response.ok) {
      return {
        ok: false,
        error: typeof payload.error === "string" ? payload.error : "Failed to publish request.",
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to publish request.",
    };
  }
}

export async function persistRequestsWorkspaceState(args: {
  mode: "draft" | "publish";
  sourceReference: string;
  state: FrameBuilderState;
  transport: RequestsWorkspaceTransport;
}): Promise<RequestsWorkspaceMutationResult> {
  try {
    const existingSlug = readString(args.state.editingRequestId);
    const saveResponse = await fetch(buildRequestPath({
      slug: existingSlug,
      transport: args.transport,
    }), {
      method: existingSlug ? "PUT" : "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(buildRequestPayload({
        sourceReference: args.sourceReference,
        state: args.state,
      })),
    });
    const saved = await readPayload(saveResponse);
    if (!saveResponse.ok) {
      return {
        ok: false,
        error: typeof saved.error === "string" ? saved.error : "Failed to save request.",
      };
    }

    const slug = existingSlug ?? readString(saved.request?.slug);
    if (!slug) {
      return {
        ok: false,
        error: "Request slug was missing from the save response.",
      };
    }

    if (args.mode === "publish") {
      const publishResult = await publishRequestsWorkspaceCycle({
        launchMode: args.state.launchMode,
        scheduledAt: args.state.launchMode === "schedule_at" ? buildScheduledAt(args.state) : null,
        slug,
        transport: args.transport,
      });
      if (!publishResult.ok) {
        return publishResult;
      }
    }

    return {
      ok: true,
      slug,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unable to save request.",
    };
  }
}

export async function sendManualRequestsWorkspaceCycle(args: {
  slug: string;
  transport: RequestsWorkspaceTransport;
}) {
  return publishRequestsWorkspaceCycle({
    launchMode: "send_now",
    scheduledAt: null,
    slug: args.slug,
    transport: args.transport,
  });
}
