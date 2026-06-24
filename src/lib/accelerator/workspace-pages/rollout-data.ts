import { loadAcceleratorRolloutControlCenterSummary } from "@/lib/accelerator/rollout-control-center";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function loadAcceleratorRolloutWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    rolloutSummaryPromise: loadAcceleratorRolloutControlCenterSummary({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
      tenantSlug: args.workspace.tenant.slug,
    }),
  };
}

export type AcceleratorRolloutWorkspacePageData = ReturnType<typeof loadAcceleratorRolloutWorkspacePageData>;
