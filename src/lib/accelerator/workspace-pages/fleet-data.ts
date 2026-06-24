import { loadAcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/load";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function loadAcceleratorFleetWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    dataPromise: loadAcceleratorFleetWorkspaceData({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
      tenantName: args.workspace.tenant.name ?? null,
    }),
  };
}

export type AcceleratorFleetWorkspacePageData = ReturnType<typeof loadAcceleratorFleetWorkspacePageData>;
