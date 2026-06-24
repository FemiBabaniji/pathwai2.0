import type { DirectoryScope, DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import type { UseBfnNetworkDirectoryStateArgs } from "./useBfnNetworkDirectoryState.types";

export type UseDirectoryRemoteMatchesArgs = {
  activeScope: DirectoryScope;
  args: UseBfnNetworkDirectoryStateArgs;
  currentPage: number;
  deferredQuery: string;
  hasInitialContext: boolean;
  initialRequestKey: string;
  pageSize: number;
  searchMode: DirectorySearchMode;
  shouldUpgradeInitialSmartResults: boolean;
};
