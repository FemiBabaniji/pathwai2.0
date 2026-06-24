import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AcceleratorSolutionsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView";
import { buildAcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-data";

const data = buildAcceleratorSolutionsWorkspacePageData({
  actorId: "operator@example.com",
  generatedAt: "2026-05-16T00:00:00.000Z",
  tenantId: "tenant-bfn",
  tenantName: "BFN UofT",
  tenantSlug: "bfn-uoft",
});
const body = renderToStaticMarkup(createElement(AcceleratorSolutionsWorkspacePageView, { data }));

process.stdout.write(`<!doctype html><html><head><meta charset="utf-8"><title>Solutions build slice</title><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, Arial, sans-serif; background: #F4F7F3; }
  svg { display: inline-block; vertical-align: middle; }
  a { color: inherit; }
</style></head><body>${body}</body></html>`);
