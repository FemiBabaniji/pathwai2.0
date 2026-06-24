// @vitest-environment jsdom

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DirectoryActiveQuery } from "@/components/accelerator/network/DirectoryActiveQuery";

describe("DirectoryActiveQuery", () => {
  it("shows an explicit loading status while matches refresh", () => {
    const html = renderToStaticMarkup(createElement(DirectoryActiveQuery, {
      clear: () => {},
      inferenceState: "loading",
      query: "real estate",
      searchMode: "ai",
      sourceProfile: null,
    }));

    expect(html).toContain("Loading matches");
    expect(html).toContain("real estate");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Loading matches for real estate"');
    expect(html).toContain('aria-busy="true"');
  });

  it("keeps the resting query banner compact", () => {
    const html = renderToStaticMarkup(createElement(DirectoryActiveQuery, {
      clear: () => {},
      inferenceState: "rules",
      query: "real estate",
      searchMode: "ai",
      sourceProfile: null,
    }));

    expect(html).toContain("rules-backed ranking");
    expect(html).not.toContain('role="status"');
  });
});
