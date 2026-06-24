import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";

export type DirectoryInferenceResponse = {
  currentPage?: number;
  matches?: AcceleratorNetworkDirectoryMatch[];
  mode?: "rules" | "ai";
  pageSize?: number;
  provider?: string | null;
  scope?: "all" | "smart" | "pilot" | "recent";
  scopeCounts?: DirectoryScopeCounts;
  searchMode?: "ai" | "keyword";
  model?: string | null;
  summary?: string | null;
  totalMatches?: number;
  totalPages?: number;
};

export type DirectoryInferenceState = "idle" | "loading" | "ai" | "rules";
export type RailMode = "ai" | "saved" | "campaigns";
