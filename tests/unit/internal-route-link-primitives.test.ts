import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SettingsHeaderAction } from "@/components/dashboard/accelerator/settings/SettingsUiPrimitives";
import { SettingsUtilityAnchor } from "@/components/dashboard/accelerator/settings/settings-ui-actions";
import { PathwaiButton } from "@/components/pathwai/PathwaiPrimitives";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    createElement("a", { href, "data-next-link": "true", ...props }, children)
  ),
}));

describe("internal route link primitives", () => {
  it("renders internal PathwaiButton hrefs through Next Link", () => {
    const markup = renderToStaticMarkup(
      createElement(PathwaiButton, { href: "/bfn-uoft/directory" }, "Open directory"),
    );

    expect(markup).toContain('data-next-link="true"');
    expect(markup).toContain('href="/bfn-uoft/directory"');
  });

  it("keeps external PathwaiButton hrefs as plain anchors", () => {
    const markup = renderToStaticMarkup(
      createElement(PathwaiButton, { href: "https://example.com" }, "Open external"),
    );

    expect(markup).not.toContain('data-next-link="true"');
    expect(markup).toContain('href="https://example.com"');
  });

  it("renders internal settings anchors through Next Link", () => {
    const utilityMarkup = renderToStaticMarkup(
      createElement(SettingsUtilityAnchor, { href: "/bfn-uoft/dashboard/requests" }, "Open request"),
    );
    const headerMarkup = renderToStaticMarkup(
      createElement(SettingsHeaderAction, { href: "/bfn-uoft/directory" }, "Open directory"),
    );

    expect(utilityMarkup).toContain('data-next-link="true"');
    expect(headerMarkup).toContain('data-next-link="true"');
  });
});
