import { loadAcceleratorResultsWorkspace } from "@/lib/accelerator/results-workspace";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { readResultsExportRuntimeConfig } from "@/lib/documents/provider-registry.server";

export function loadAcceleratorResultsWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    exportRuntimeConfig: readResultsExportRuntimeConfig(),
    workspacePromise: loadAcceleratorResultsWorkspace({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
      tenantSlug: args.workspace.tenant.slug,
    }),
  };
}

export type AcceleratorResultsWorkspacePageData = ReturnType<typeof loadAcceleratorResultsWorkspacePageData>;
