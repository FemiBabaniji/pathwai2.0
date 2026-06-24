import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { runImmigrationWorkspaceAssistant } from "@/lib/immigration/assistant/workspace-assistant";
import {
  loadImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/service";
import {
  parseImmigrationWorkspacePublishedDescriptor,
} from "@/lib/immigration/workspace/published-snapshot";
import { hasPortalAssistantProviderConfigured } from "@/lib/portal-ai/core/text-completion";
import {
  runAcceleratorPortalRuntimeAssistant,
  type AcceleratorPortfolioAssistantMessage,
  type AcceleratorPortfolioAssistantResult,
} from "@/lib/portal-ai/runtime/accelerator/assistant";
import { PortalRuntimeAssistantError } from "@/lib/portal-ai/runtime/errors";

export type ImmigrationPortalRuntimeAssistantResult =
  | Awaited<ReturnType<typeof runImmigrationWorkspaceAssistant>>
  | AcceleratorPortfolioAssistantResult;

export type ImmigrationPortalRuntimeAssistantArgs = {
  request: Request;
  db: Parameters<typeof runImmigrationWorkspaceAssistant>[0]["db"];
  portalId: string;
  tenantId: string | null;
  tenantSlug?: string | null;
  portalSlug: string;
  token?: string | null;
  invite?: string | null;
  publishedSnapshot: unknown;
  messages: AcceleratorPortfolioAssistantMessage[];
  purpose?: string;
  metadata?: Record<string, unknown>;
  modelByProvider?: Parameters<typeof runAcceleratorPortalRuntimeAssistant>[0]["modelByProvider"];
};

export async function runImmigrationPortalRuntimeAssistant(
  args: ImmigrationPortalRuntimeAssistantArgs,
): Promise<ImmigrationPortalRuntimeAssistantResult> {
  const workspaceDescriptor = parseImmigrationWorkspacePublishedDescriptor(args.publishedSnapshot);
  if (workspaceDescriptor) {
    const workspaceSnapshot = await loadImmigrationWorkspacePublicSnapshot({
      db: args.db,
      portalId: args.portalId,
    });
    if (!workspaceSnapshot) {
      throw new PortalRuntimeAssistantError({
        code: "workspace_unavailable",
        message: "Portal workspace is not available yet.",
        status: 404,
      });
    }

    return runImmigrationWorkspaceAssistant({
      db: args.db,
      portalId: args.portalId,
      tenantId: args.tenantId,
      portalLabel: workspaceSnapshot.portalSummary.portalName
        ?? workspaceSnapshot.template.productConfig?.brandName
        ?? workspaceSnapshot.workspace.matter.displayName,
      messages: args.messages,
      snapshot: workspaceSnapshot,
    });
  }

  if (!hasPortalAssistantProviderConfigured()) {
    throw new PortalRuntimeAssistantError({
      code: "assistant_not_configured",
      message: "Portal assistant is not configured.",
      status: 503,
    });
  }

  const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(args.publishedSnapshot);
  if (!acceleratorSnapshot) {
    throw new PortalRuntimeAssistantError({
      code: "legacy_snapshot_unavailable",
      message: "Legacy accelerator portal snapshot is unavailable.",
      status: 409,
    });
  }

  return runAcceleratorPortalRuntimeAssistant({
    request: args.request,
    db: args.db,
    portalId: args.portalId,
    tenantId: args.tenantId,
    tenantSlug: args.tenantSlug ?? null,
    fromSlug: args.portalSlug,
    accessPortalSlug: args.portalSlug,
    token: args.token ?? null,
    invite: args.invite ?? null,
    dataPack: acceleratorSnapshot.acceleratorDataPack,
    messages: args.messages,
    purpose: args.purpose ?? "portal_live_assistant",
    modelByProvider: args.modelByProvider,
    metadata: args.metadata,
    publishedSnapshot: args.publishedSnapshot,
  });
}
