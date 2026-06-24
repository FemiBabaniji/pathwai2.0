import "server-only";
import { buildAcceleratorDirectoryHref } from "@/lib/accelerator/productization/selectors";
import type { AcceleratorDirectoryTransport } from "@/components/accelerator/network/directory-client";
import type { AcceleratorNetworkDirectoryData, AcceleratorNetworkDirectoryMatch, DirectoryScopeCounts } from "./types";
import type { DirectoryScope, DirectorySearchMode } from "./search-state";

export function buildDirectoryRootProps(args: {
  accessPortalSlug: string | null;
  accessToken: string | null;
  accessiblePortalSlugs: string[] | null;
  allowCrossPortalNavigation?: boolean;
  backToPortalHref: string | null;
  basePath: string;
  campaignsHref: string | null;
  clientData: AcceleratorNetworkDirectoryData;
  deferInitialSmartResults: boolean;
  initialMatches: AcceleratorNetworkDirectoryMatch[];
  initialQuery: string;
  initialScope: DirectoryScope;
  initialScopeCounts: DirectoryScopeCounts;
  initialSearchMode: DirectorySearchMode;
  initialTotalMatches: number;
  initialTotalPages: number;
  inviteToken: string | null;
  lockViewport: boolean;
  directoryDrilldownVariant?: "profile_drawer" | "founder_workspace";
  operatorHref?: string | null;
  settingsHref: string | null;
  showExportAction: boolean;
  showSurfaceNav: boolean;
  transport?: AcceleratorDirectoryTransport;
}) {
  return {
    accessPortalSlug: args.accessPortalSlug,
    accessToken: args.accessToken,
    accessiblePortalSlugs: args.accessiblePortalSlugs,
    allowCrossPortalNavigation: args.allowCrossPortalNavigation ?? false,
    backToPortalHref: args.backToPortalHref,
    baseHref: buildAcceleratorDirectoryHref({
      directoryBasePath: args.basePath,
      accessPortalSlug: args.accessPortalSlug,
      token: args.accessToken,
      invite: args.inviteToken,
    }),
    campaignsHref: args.campaignsHref,
    data: args.clientData,
    deferInitialSmartResults: args.deferInitialSmartResults,
    initialMatches: args.initialMatches,
    initialQuery: args.initialQuery,
    initialScope: args.initialScope,
    initialScopeCounts: args.initialScopeCounts,
    initialSearchMode: args.initialSearchMode,
    initialTotalMatches: args.initialTotalMatches,
    initialTotalPages: args.initialTotalPages,
    inviteToken: args.inviteToken,
    lockViewport: args.lockViewport,
    directoryDrilldownVariant: args.directoryDrilldownVariant ?? "profile_drawer",
    operatorHref: args.operatorHref ?? null,
    settingsHref: args.settingsHref,
    showExportAction: args.showExportAction,
    showSurfaceNav: args.showSurfaceNav,
    transport: args.transport,
  } as const;
}
