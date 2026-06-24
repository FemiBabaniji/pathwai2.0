import { describe, expect, it } from "vitest";
import {
  buildBfnDirectoryHref,
  parseBfnDirectoryRequestParams,
} from "@/lib/accelerator/bfn/directory-links";

describe("BFN directory access helpers", () => {
  it("preserves founder portal access while allowing context resets", () => {
    const href = buildBfnDirectoryHref({
      basePath: "/bfn-uoft/directory",
      accessPortalSlug: "naomi-clarke",
      fromSlug: "naomi-clarke",
      token: "share-123",
    });

    expect(href).toBe("/bfn-uoft/directory?portal=naomi-clarke&from=naomi-clarke&token=share-123");
  });

  it("treats the portal access slug separately from the contextual source slug", () => {
    expect(parseBfnDirectoryRequestParams({
      portal: "naomi-clarke",
      q: "fundraising mentor",
    })).toEqual({
      fromSlug: null,
      accessPortalSlug: "naomi-clarke",
      token: null,
      invite: null,
      query: "fundraising mentor",
      scope: null,
      searchMode: null,
    });
  });

  it("round-trips saved-search filters through directory hrefs", () => {
    const href = buildBfnDirectoryHref({
      basePath: "/bfn-uoft/directory",
      fromSlug: "naomi-clarke",
      query: "climate founders",
      scope: "pilot",
      searchMode: "keyword",
    });

    expect(href).toBe("/bfn-uoft/directory?from=naomi-clarke&q=climate+founders&scope=pilot&mode=keyword");
    expect(parseBfnDirectoryRequestParams({
      from: "naomi-clarke",
      q: "climate founders",
      scope: "pilot",
      mode: "keyword",
    })).toEqual({
      fromSlug: "naomi-clarke",
      accessPortalSlug: "naomi-clarke",
      token: null,
      invite: null,
      query: "climate founders",
      scope: "pilot",
      searchMode: "keyword",
    });
  });
});
