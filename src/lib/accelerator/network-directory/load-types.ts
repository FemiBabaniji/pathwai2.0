import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorNetworkDirectoryData } from "./types";

export type DirectoryProfileHydrationMode = "full" | "lazy";

export type AcceleratorNetworkDirectoryContext = {
  index: TenantPortfolioIndex;
  data: AcceleratorNetworkDirectoryData;
  settings: AcceleratorAdminSettings;
  visibleRecords: readonly TenantPortfolioIndexRecord[];
};
