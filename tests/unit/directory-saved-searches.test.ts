import { describe, expect, it } from "vitest";
import {
  buildDirectorySavedSearchHref,
  buildDirectorySavedSearchLabel,
  upsertDirectorySavedSearch,
} from "@/lib/accelerator/network-directory/saved-searches";

describe("directory saved searches", () => {
  it("builds labels that preserve scope and mode context", () => {
    expect(buildDirectorySavedSearchLabel({
      query: "climate founders",
      scope: "pilot",
      searchMode: "keyword",
    })).toBe("climate founders · Pilot-ready · Keyword");

    expect(buildDirectorySavedSearchLabel({
      fromStartupName: "Northline Robotics",
      query: null,
      scope: "smart",
      searchMode: "ai",
    })).toBe("Matches for Northline Robotics");
  });

  it("deduplicates saved searches by the full directory href", () => {
    const href = buildDirectorySavedSearchHref({
      basePath: "/bfn-uoft/directory",
      query: "fundraising mentors",
      scope: "pilot",
      searchMode: "keyword",
    });

    const first = upsertDirectorySavedSearch({
      basePath: "/bfn-uoft/directory",
      currentSearches: [],
      query: "fundraising mentors",
      scope: "pilot",
      searchMode: "keyword",
    });
    const second = upsertDirectorySavedSearch({
      basePath: "/bfn-uoft/directory",
      currentSearches: first,
      query: "fundraising mentors",
      scope: "pilot",
      searchMode: "keyword",
    });

    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(second[0]?.href).toBe(href);
  });

  it("preserves portal-holder access params in saved search hrefs", () => {
    const href = buildDirectorySavedSearchHref({
      basePath: "/immigration-workspace-demo/directory",
      accessPortalSlug: "priya-singh-immigration-workspace",
      token: "share-token-123",
      query: null,
      scope: "all",
      searchMode: "ai",
    });

    expect(href).toBe(
      "/immigration-workspace-demo/directory?portal=priya-singh-immigration-workspace&token=share-token-123",
    );

    const searches = upsertDirectorySavedSearch({
      basePath: "/immigration-workspace-demo/directory",
      accessPortalSlug: "priya-singh-immigration-workspace",
      token: "share-token-123",
      currentSearches: [],
      query: null,
      scope: "all",
      searchMode: "ai",
    });

    expect(searches[0]?.href).toBe(href);
  });
});
