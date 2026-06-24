import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PortalBuilderWorkspace } from "@/components/dashboard/accelerator/portal-builder/PortalBuilderWorkspace";
import { buildPortalBuilderWorkspaceModel } from "@/lib/accelerator/portal-builder";

const model = buildPortalBuilderWorkspaceModel({
  tenantId: "tenant-bfn",
  generatedAt: "2026-05-16T00:00:00.000Z",
});
const body = renderToStaticMarkup(createElement(PortalBuilderWorkspace, { model }));

process.stdout.write(`<!doctype html><html><head><meta charset="utf-8"><title>Dynamic portal builder</title><style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, Arial, sans-serif; background: #F4F7F3; padding: 24px; }
  svg { display: inline-block; vertical-align: middle; }
  button { font: inherit; }
</style></head><body>${body}</body></html>`);
