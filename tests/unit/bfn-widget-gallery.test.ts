import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BfnWidgetGallery } from "@/components/accelerator/portfolio/BfnWidgetGallery";

describe("BFN widget gallery", () => {
  it("renders the compact widget library card before a widget is selected", () => {
    const html = renderToStaticMarkup(createElement(BfnWidgetGallery, {
      query: "",
      surface: "default",
      widgetId: null,
    }));

    expect(html).toContain("BFN widget library");
    expect(html).toContain("Search widgets and integrations...");
    expect(html).toContain("Basic blocks");
    expect(html).toContain("Recommended");
    expect(html).toContain("Inline workspaces");
    expect(html).toContain("BFN widgets");
    expect(html).toContain("/bfn-uoft/widget-library?surface=default&amp;widget=founder_identity");
    expect(html).toContain("/bfn-uoft/widget-library?surface=workspace&amp;widget=documents");
    expect(html).not.toContain("Back to widget library");
    expect(html).toContain("/bfn-uoft/sample-portal");
  });

  it("renders a centered preview stage when a widget is selected", () => {
    const html = renderToStaticMarkup(createElement(BfnWidgetGallery, {
      query: "",
      surface: "default",
      widgetId: "documents",
    }));

    expect(html).toContain("BFN widget preview");
    expect(html).toContain("Back to widget library");
    expect(html).toContain("Documents");
    expect(html).toContain("Surface: Default");
    expect(html).toContain("Pitch &amp; investor");
    expect(html).toContain("Grouped automatically from the packet.");
    expect(html).toContain("/bfn-uoft/widget-library?surface=default");
    expect(html).not.toContain("Search widgets and integrations...");
  });

  it("renders a customer-facing workspace preview when a workspace-capable widget is selected", () => {
    const html = renderToStaticMarkup(createElement(BfnWidgetGallery, {
      query: "",
      surface: "workspace",
      widgetId: "documents",
    }));

    expect(html).not.toContain("BFN widget preview");
    expect(html).not.toContain("Back to widget library");
    expect(html).toContain("Search files…");
    expect(html).toContain("Pitch &amp; investor");
    expect(html).toContain("grouped from live packet data");
    expect(html).toContain("Drop a PDF here, or click to preview it locally");
  });
});
