import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";
import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";
import type { AcceleratorDirectoryTransport } from "./directory-client";

export type UseBfnNetworkDirectoryStateArgs = {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  data: {
    sourceProfile: { slug: string } | null;
    tenant: { slug: string };
  };
  deferInitialSmartResults?: boolean;
  initialMatches?: AcceleratorNetworkDirectoryMatch[];
  initialQuery?: string;
  initialScope?: DirectoryScope | null;
  initialScopeCounts: DirectoryScopeCounts;
  initialSearchMode?: DirectorySearchMode | null;
  initialTotalMatches: number;
  initialTotalPages: number;
  inviteToken?: string | null;
  transport?: AcceleratorDirectoryTransport;
};
