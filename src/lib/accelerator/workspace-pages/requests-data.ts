import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { loadAcceleratorRequestWorkspace } from "@/lib/accelerator/request-workspace";
import type {
  AcceleratorWorkspaceRouteSearchParams,
  EnabledAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-page";
import { readFirstStringParam } from "./search-params";

const loadRecurringRequestReferenceHtml = cache(() => readFile(
  join(process.cwd(), "docs", "BFN_RECURRING_REQUEST_HTML_REFERENCE.html"),
  "utf8",
));

export function loadAcceleratorRequestsWorkspacePageData(args: {
  searchParams: AcceleratorWorkspaceRouteSearchParams | undefined;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    initialFocusCycleKey: readFirstStringParam(args.searchParams?.cycle),
    initialFocusRequestSlug: readFirstStringParam(args.searchParams?.request),
    referenceHtmlPromise: loadRecurringRequestReferenceHtml(),
    requestWorkspacePromise: loadAcceleratorRequestWorkspace({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
    }),
  };
}

export type AcceleratorRequestsWorkspacePageData = ReturnType<typeof loadAcceleratorRequestsWorkspacePageData>;
