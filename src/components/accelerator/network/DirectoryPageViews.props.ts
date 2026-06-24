import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryMatch,
} from "@/lib/accelerator/network-directory/types";
import type { DirectoryScope, DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import type { AcceleratorDirectorySavedSearch } from "@/lib/accelerator/network-directory/saved-searches";
import type { NetworkDirectoryBranding } from "./directory-branding";
import type { DirectoryInferenceState } from "./directory-page-helpers";

export type DirectoryPageContentProps = {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: readonly string[] | null;
  allowCrossPortalNavigation?: boolean;
  activeScope: DirectoryScope;
  addMemberHref?: string | null;
  backToPortalHref?: string | null;
  branding: NetworkDirectoryBranding;
  canSaveCurrentSearch: boolean;
  currentPage: number;
  currentSavedSearchHref: string;
  data: AcceleratorNetworkDirectoryData;
  emptyStateBody: string;
  emptyStateTitle: string;
  csvHref: string;
  handoutHref: string;
  inferenceState: DirectoryInferenceState;
  isCurrentSearchSaved: boolean;
  inviteToken?: string | null;
  lockViewport?: boolean;
  directoryDrilldownVariant?: "profile_drawer" | "founder_workspace";
  operatorHref?: string | null;
  onRemoveSavedSearch: (id: string) => void;
  onSaveCurrentSearch: () => void;
  pageSize: number;
  pagedMatches: readonly AcceleratorNetworkDirectoryMatch[];
  query: string;
  savedSearches: readonly AcceleratorDirectorySavedSearch[];
  savedSearchesEnabled?: boolean;
  scopeCounts: Record<DirectoryScope, number>;
  searchMode: DirectorySearchMode;
  selectedMatch: AcceleratorNetworkDirectoryMatch | null;
  showExportAction?: boolean;
  setActiveScope: (value: DirectoryScope) => void;
  setCurrentPage: (value: number | ((value: number) => number)) => void;
  setPageSize: (value: number) => void;
  setQuery: (value: string) => void;
  setSearchMode: (value: DirectorySearchMode) => void;
  setSelectedMatchId: (value: string | null) => void;
  totalMatches: number;
  totalPages: number;
  onOpenNavigation?: () => void;
  showNavigationTrigger?: boolean;
};
