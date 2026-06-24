import type { AcceleratorNetworkDirectoryData, AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { DirectoryScope, DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";
import type { AcceleratorDirectoryTransport } from "./directory-client";

export type AcceleratorNetworkDirectoryProps = {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: string[] | null;
  allowCrossPortalNavigation?: boolean;
  backToPortalHref?: string | null;
  baseHref?: string;
  campaignsHref?: string | null;
  data: AcceleratorNetworkDirectoryData;
  deferInitialSmartResults?: boolean;
  initialMatches?: AcceleratorNetworkDirectoryMatch[];
  initialQuery?: string;
  initialScope?: DirectoryScope | null;
  initialScopeCounts?: DirectoryScopeCounts;
  initialSearchMode?: DirectorySearchMode | null;
  initialTotalMatches?: number;
  initialTotalPages?: number;
  inviteToken?: string | null;
  lockViewport?: boolean;
  directoryAccessMode?: "public" | "workspace";
  directoryDrilldownVariant?: "profile_drawer" | "founder_workspace";
  operatorHref?: string | null;
  settingsHref?: string | null;
  showExportAction?: boolean;
  showSurfaceNav?: boolean;
  transport?: AcceleratorDirectoryTransport;
};

export type BfnNetworkDirectoryProps = AcceleratorNetworkDirectoryProps;
