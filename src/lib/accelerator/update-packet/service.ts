import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import {
  splitAcceleratorPacketOwnership,
  type AcceleratorPacketPatchSource,
} from "@/lib/accelerator/packet/ownership";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import {
  type AcceleratorPortalContext,
} from "./context";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import {
  buildUpdatedPortalClient,
  buildUpdatedPortalExtras,
  buildUpdatedPortalFleet,
  buildUpdatedPortalGatedState,
  buildUpdatedPortalPatch,
  buildUpdatedPortalTenantBranding,
  resolveNextPortalLedger,
  resolveNextPortalName,
  resolveSnapshotPublishedAt,
} from "./state-helpers";
export {
  loadAcceleratorPortalContext,
  resolveAcceleratorFounderClaimState,
} from "./context";
export { buildAcceleratorDocumentResource } from "./document-resource";
export type {
  AcceleratorPortalClaimState,
  AcceleratorPortalContext,
} from "./context";

export function buildUpdatedAcceleratorPortalState(args: {
  context: AcceleratorPortalContext;
  patch?: unknown;
  additionalResources?: AcceleratorResourceCard[];
  publishedAt?: string | null;
  portalName?: string | null;
  updateSource?: AcceleratorPacketPatchSource;
  portfolioState?: PortfolioStoredState | null;
  tenantBranding?: {
    tenantName?: string | null;
    accentColor?: string | null;
    logoUrl?: string | null;
  } | null;
}) {
  return buildUpdatedAcceleratorPortalStateWriteBundle(args).portalState;
}

export function buildUpdatedAcceleratorPortalStateWriteBundle(args: {
  context: AcceleratorPortalContext;
  patch?: unknown;
  additionalResources?: AcceleratorResourceCard[];
  publishedAt?: string | null;
  portalName?: string | null;
  updateSource?: AcceleratorPacketPatchSource;
  portfolioState?: PortfolioStoredState | null;
  tenantBranding?: {
    tenantName?: string | null;
    accentColor?: string | null;
    logoUrl?: string | null;
  } | null;
}) {
  const nextPortalName = resolveNextPortalName(args);
  const nextPortalLedger = resolveNextPortalLedger(args);
  const snapshotDataPack = normalizeAcceleratorDataPack(
    args.context.snapshot?.acceleratorDataPack,
    nextPortalName,
  );
  const tenantBranding = buildUpdatedPortalTenantBranding({
    context: args.context,
    nextPortalName,
    snapshotDataPack,
    tenantBranding: args.tenantBranding,
  });
  const ownership = {
    source: args.updateSource ?? "operator_update",
    founderClaimed: args.context.claimState?.founderClaimed ?? false,
  } as const;
  const nextPatch = buildUpdatedPortalPatch({
    patch: args.patch,
    snapshotDataPack,
  });
  const ownershipSplit = splitAcceleratorPacketOwnership({
    patch: nextPatch,
    ownership,
  });

  const nextPortalState = buildAcceleratorPortalState({
    template: args.context.template,
    engagement: {
      name: nextPortalName,
      phase: args.context.portal.phase ?? "intake",
    },
    client: buildUpdatedPortalClient(args.context),
    fleet: buildUpdatedPortalFleet(args.context),
    existingDataPack: snapshotDataPack,
    patch: ownershipSplit.allowedPatch,
    ownership,
    portfolioState: nextPortalLedger,
    additionalResources: args.additionalResources ?? [],
    tenantBranding,
    publishedAt: args.publishedAt ?? resolveSnapshotPublishedAt(args.context) ?? new Date().toISOString(),
  });
  const portalStateGated = buildUpdatedPortalGatedState({
    context: args.context,
    gatedPatch: ownershipSplit.gatedPatch,
    portfolioState: nextPortalLedger,
  });

  return {
    portalState: {
      ...nextPortalState,
      portfolioState: nextPortalLedger,
      portalLedger: nextPortalLedger,
      ...buildUpdatedPortalExtras(args.context),
    },
    portalStateGated,
  };
}
