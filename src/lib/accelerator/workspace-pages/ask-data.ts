import { listAskThreads } from "@/lib/accelerator/ask";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function loadAcceleratorAskWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    initialThreadsPromise: listAskThreads({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
    }),
  };
}

export type AcceleratorAskWorkspacePageData = ReturnType<typeof loadAcceleratorAskWorkspacePageData>;
