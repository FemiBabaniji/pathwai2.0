import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AcceleratorMipadWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorMipadWorkspacePageView";
import { buildAcceleratorMipadWorkspacePageData } from "@/lib/accelerator/workspace-pages/mipad-data";

const data = buildAcceleratorMipadWorkspacePageData({
  actorId: "operator@mipad.test",
  generatedAt: "2026-05-16T12:10:00.000Z",
  tenantId: "22222222-2222-4222-8222-222222222222",
  tenantName: "MIPAD",
  tenantSlug: "mipad",
  solutionSlug: "mipad-honoree-portfolio",
});
const body = renderToStaticMarkup(createElement(AcceleratorMipadWorkspacePageView, { data }));

process.stdout.write(`<!doctype html><html><head><meta charset="utf-8"><title>MIPAD workspace flow</title><style>
  * { box-sizing: border-box; min-width: 0; overflow-wrap: anywhere; }
  html, body { max-width: 100%; overflow-x: hidden; }
  body { margin: 0; font-family: Inter, Arial, sans-serif; background: #F6F7F2; }
  main, section, article, div, header, table { max-width: 100%; }
  code { white-space: normal; word-break: break-word; }
  table { table-layout: fixed; border-spacing: 0; }
  td, th { word-break: break-word; }
  svg { display: inline-block; vertical-align: middle; }
  a { color: inherit; }
</style></head><body>${body}</body></html>`);
