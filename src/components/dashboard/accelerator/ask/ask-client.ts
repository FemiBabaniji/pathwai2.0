import type {
  AskAction,
  AskStreamEvent,
  AskThreadDetail,
} from "@/lib/accelerator/ask";

export type AskWorkspaceTransport = {
  actionsPath: string;
  queryStreamPath: string;
  threadBasePath: string;
};

export async function fetchAskThread(args: {
  tenantSlug: string;
  threadId: string;
  transport: AskWorkspaceTransport;
}) {
  const response = await fetch(`${args.transport.threadBasePath}/${encodeURIComponent(args.threadId)}?tenantSlug=${encodeURIComponent(args.tenantSlug)}`, {
    method: "GET",
  });
  const payload = await response.json().catch(() => null) as AskThreadDetail | { error?: string } | null;
  if (!response.ok || !payload || !("thread" in payload)) {
    throw new Error(payload && "error" in payload ? payload.error : "Failed to load Ask thread.");
  }
  return payload;
}

export async function updateAskThreadSaved(args: {
  saved: boolean;
  tenantSlug: string;
  threadId: string;
  transport: AskWorkspaceTransport;
}) {
  const response = await fetch(`${args.transport.threadBasePath}/${encodeURIComponent(args.threadId)}?tenantSlug=${encodeURIComponent(args.tenantSlug)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantSlug: args.tenantSlug,
      saved: args.saved,
    }),
  });
  const payload = await response.json().catch(() => null) as AskThreadDetail | { error?: string } | null;
  if (!response.ok || !payload || !("thread" in payload)) {
    throw new Error(payload && "error" in payload ? payload.error : "Failed to update saved state.");
  }
  return payload;
}

export async function deleteAskThread(args: {
  tenantSlug: string;
  threadId: string;
  transport: AskWorkspaceTransport;
}) {
  const response = await fetch(`${args.transport.threadBasePath}/${encodeURIComponent(args.threadId)}?tenantSlug=${encodeURIComponent(args.tenantSlug)}`, {
    method: "DELETE",
  });
  const payload = await response.json().catch(() => null) as { error?: string } | null;
  if (!response.ok) {
    throw new Error(payload?.error || "Failed to delete Ask thread.");
  }
}

export function buildAskThreadExportHref(args: {
  tenantSlug: string;
  threadId: string;
  transport: AskWorkspaceTransport;
}) {
  return `${args.transport.threadBasePath}/${encodeURIComponent(args.threadId)}/export?tenantSlug=${encodeURIComponent(args.tenantSlug)}`;
}

export async function invokeAskAction(args: {
  action: AskAction;
  tenantSlug: string;
  transport: AskWorkspaceTransport;
}) {
  const response = await fetch(args.transport.actionsPath, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantSlug: args.tenantSlug,
      invoke: args.action.invoke,
    }),
  });
  const payload = await response.json().catch(() => null) as {
    error?: string;
    message?: string;
    copyText?: string;
  } | null;
  if (!response.ok) {
    throw new Error(payload?.error || "Unable to run this Ask action.");
  }
  return payload;
}

export async function openAskQueryStream(args: {
  onEvent: (event: AskStreamEvent) => void;
  questionText: string;
  tenantSlug: string;
  threadId: string | null;
  transport: AskWorkspaceTransport;
  signal: AbortSignal;
}) {
  const response = await fetch(args.transport.queryStreamPath, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal: args.signal,
    body: JSON.stringify({
      tenantSlug: args.tenantSlug,
      questionText: args.questionText,
      threadId: args.threadId,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || "Failed to run Ask query.");
  }

  if (!response.body) {
    throw new Error("Ask stream did not start.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let terminalEvent: "complete" | "error" | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const chunk = buffer.slice(0, boundaryIndex);
      buffer = buffer.slice(boundaryIndex + 2);

      const data = chunk
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");

      if (data) {
        const event = JSON.parse(data) as AskStreamEvent;
        args.onEvent(event);
        if (event.type === "complete") {
          terminalEvent = "complete";
        } else if (event.type === "error") {
          terminalEvent = "error";
        }
      }

      boundaryIndex = buffer.indexOf("\n\n");
    }
  }

  if (!terminalEvent && !args.signal.aborted) {
    throw new Error("Ask stream ended before the answer completed.");
  }
}
