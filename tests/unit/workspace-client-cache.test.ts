// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

const WORKSPACE_CLIENT_CACHE_STORAGE_KEY = "accelerator-workspace-client-cache:v1";

const sampleShell = {
  askHref: "/bfn-uoft/dashboard/ask",
  campaignsHref: null,
  counts: {
    ask: 7,
    campaigns: 0,
    directory: 18,
    gated: 0,
    questionnaires: 0,
    requests: 3,
  },
  directoryHref: "/bfn-uoft/directory",
  enabledPages: ["directory", "requests", "results", "ask"],
  questionnairesHref: null,
  requestsHref: "/bfn-uoft/dashboard/requests",
  resultsHref: "/bfn-uoft/dashboard/results",
  sessionUserEmail: "operator@example.com",
  sessionUserName: "Operator One",
  settingsHref: null,
  tenantName: "BFN UofT",
  tenantSlug: "bfn-uoft",
  workspaceSubtitle: "Networking",
} as const;

describe("workspace client cache", () => {
  beforeEach(() => {
    vi.resetModules();
    window.sessionStorage.clear();
  });

  it("persists fetch-backed cache entries across a module reload", async () => {
    const cache = await import("@/lib/accelerator/workspace-client-cache");

    cache.writeCachedAcceleratorTerminologyProfileKey(
      "BFN-UOFT",
      "default_founder_networking_v1",
    );
    cache.writeCachedAcceleratorWorkspaceShellSnapshot(
      "BFN-UOFT",
      sampleShell,
      1_715_000_000_000,
    );

    expect(window.sessionStorage.getItem(WORKSPACE_CLIENT_CACHE_STORAGE_KEY)).toContain(
      "default_founder_networking_v1",
    );

    vi.resetModules();

    const reloadedCache = await import("@/lib/accelerator/workspace-client-cache");

    expect(
      reloadedCache.readCachedAcceleratorTerminologyProfileKey("bfn-uoft"),
    ).toBe("default_founder_networking_v1");
    expect(
      reloadedCache.readCachedAcceleratorWorkspaceShellSnapshot("bfn-uoft"),
    ).toEqual({
      fetchedAt: 1_715_000_000_000,
      shell: sampleShell,
    });
  });

  it("ignores malformed persisted entries while restoring valid ones", async () => {
    window.sessionStorage.setItem(
      WORKSPACE_CLIENT_CACHE_STORAGE_KEY,
      JSON.stringify({
        terminologyProfileKeys: {
          "bad-entry": 42,
          "good-entry": "default_founder_networking_v1",
        },
        workspaceShells: {
          "bad-shell": {
            fetchedAt: "yesterday",
            shell: {},
          },
          "good-shell": {
            fetchedAt: 123,
            shell: sampleShell,
          },
        },
      }),
    );

    const cache = await import("@/lib/accelerator/workspace-client-cache");

    expect(
      cache.readCachedAcceleratorTerminologyProfileKey("good-entry"),
    ).toBe("default_founder_networking_v1");
    expect(
      cache.readCachedAcceleratorTerminologyProfileKey("bad-entry"),
    ).toBeUndefined();
    expect(
      cache.readCachedAcceleratorWorkspaceShellSnapshot("good-shell"),
    ).toEqual({
      fetchedAt: 123,
      shell: sampleShell,
    });
    expect(
      cache.readCachedAcceleratorWorkspaceShellSnapshot("bad-shell"),
    ).toBeUndefined();
  });
});
