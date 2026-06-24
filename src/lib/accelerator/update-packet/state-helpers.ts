import { readAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantAiHighlightColor } from "@/lib/accelerator/ai-highlight";
import { resolvePersistedDiscordAgentConfig } from "@/lib/accelerator/discord-agent/published-config";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type { AcceleratorPortalContext } from "./context";
import { asRecord } from "./context";

function hasOwnEntries(value: Record<string, unknown>) {
  return Object.keys(value).length > 0;
}

export function resolveNextPortalName(args: {
  portalName?: string | null;
  context: AcceleratorPortalContext;
}) {
  return args.portalName?.trim() || args.context.portal.name;
}

export function resolveNextPortalLedger(args: {
  portfolioState?: PortfolioStoredState | null;
  context: AcceleratorPortalContext;
}) {
  return args.portfolioState ?? args.context.snapshot?.portfolioState ?? null;
}

export function resolveSnapshotPublishedAt(context: AcceleratorPortalContext) {
  return typeof context.snapshot?.publishedAt === "string"
    ? context.snapshot.publishedAt
    : null;
}

export function buildUpdatedPortalClient(context: AcceleratorPortalContext) {
  return context.client
    ? {
        name: context.client.name ?? null,
        website: context.client.website ?? null,
        logoUrl: context.client.logo_url ?? null,
      }
    : null;
}

export function buildUpdatedPortalFleet(context: AcceleratorPortalContext) {
  return context.fleet
    ? {
        id: context.fleet.id,
        slug: context.fleet.slug ?? null,
        name: context.fleet.name ?? null,
        metadata: context.fleet.metadata,
      }
    : null;
}

export function buildUpdatedPortalPatch(args: {
  patch?: unknown;
  snapshotDataPack: ReturnType<typeof normalizeAcceleratorDataPack>;
}) {
  const patchRecord = asRecord(args.patch);
  const documents = asRecord(patchRecord.documents);

  return {
    ...patchRecord,
    documents: {
      ...documents,
      deck: documents.deck ?? args.snapshotDataPack.documents.deck,
    },
  };
}

export function buildUpdatedPortalTenantBranding(args: {
  context: AcceleratorPortalContext;
  nextPortalName: string;
  snapshotDataPack: ReturnType<typeof normalizeAcceleratorDataPack>;
  tenantBranding?: {
    tenantName?: string | null;
    accentColor?: string | null;
    logoUrl?: string | null;
  } | null;
}) {
  const tenantSettings = args.context.tenant
    ? readAcceleratorAdminSettings(
        args.context.tenant.settings,
        args.context.tenant.name ?? args.snapshotDataPack.branding.tenantName ?? args.nextPortalName,
      )
    : null;
  const accentColor = resolveAcceleratorTenantAiHighlightColor({
    configuredColor: tenantSettings?.branding.aiHighlightColor,
    defaultColor: args.context.template.productConfig?.defaultAiHighlightColor
      ?? args.context.snapshot.template.productConfig?.defaultAiHighlightColor
      ?? null,
  });
  const brandLogoSrc = args.context.template.productConfig?.brandLogoSrc
    ?? args.context.snapshot.template.productConfig?.brandLogoSrc
    ?? null;

  return {
    tenantName: args.tenantBranding?.tenantName
      ?? args.context.template.productConfig?.brandName
      ?? args.context.tenant?.name
      ?? args.context.snapshot.template.productConfig?.brandName
      ?? args.snapshotDataPack.branding.tenantName
      ?? null,
    accentColor: args.tenantBranding?.accentColor
      ?? accentColor
      ?? args.snapshotDataPack.branding.accentColor
      ?? null,
    logoUrl: args.tenantBranding?.logoUrl
      ?? brandLogoSrc
      ?? args.snapshotDataPack.branding.logoUrl
      ?? null,
  };
}

export function buildUpdatedPortalExtras(context: AcceleratorPortalContext) {
  const discordAgentConfig = resolvePersistedDiscordAgentConfig(context.portal.portal_state);
  return discordAgentConfig ? { discordAgentConfig } : {};
}

export function buildUpdatedPortalGatedState(args: {
  context: AcceleratorPortalContext;
  gatedPatch?: unknown;
  portfolioState?: PortfolioStoredState | null;
}) {
  const existingOverlay = asRecord(args.context.portal.portal_state_gated);
  const gatedPatchRecord = asRecord(args.gatedPatch);
  const nextOverlay = {
    ...existingOverlay,
    ...gatedPatchRecord,
  } as Record<string, unknown>;

  return hasOwnEntries(nextOverlay) ? nextOverlay : null;
}
