import { describe, expect, it } from "vitest";
import {
  buildAcceleratorDirectoryHandoutFilename,
  buildAcceleratorDirectoryHandoutHref,
} from "@/lib/accelerator/network-directory/handout-export";

describe("accelerator network directory handout export", () => {
  it("builds a handout href with the current directory context", () => {
    const href = buildAcceleratorDirectoryHandoutHref({
      accessPortalSlug: "atlas-health",
      accessToken: "share-1",
      fromSlug: "atlas-health",
      inviteToken: "invite-1",
      query: "pilot partners",
      scope: "smart",
      searchMode: "ai",
      tenantSlug: "bfn-uoft",
    });
    const url = new URL(href, "http://localhost");

    expect(url.pathname).toBe("/api/accelerator/network-directory/handout");
    expect(url.searchParams.get("tenantSlug")).toBe("bfn-uoft");
    expect(url.searchParams.get("fromSlug")).toBe("atlas-health");
    expect(url.searchParams.get("accessPortalSlug")).toBe("atlas-health");
    expect(url.searchParams.get("token")).toBe("share-1");
    expect(url.searchParams.get("invite")).toBe("invite-1");
    expect(url.searchParams.get("query")).toBe("pilot partners");
    expect(url.searchParams.get("scope")).toBe("smart");
    expect(url.searchParams.get("searchMode")).toBe("ai");
  });

  it("builds a stable branded filename", () => {
    expect(buildAcceleratorDirectoryHandoutFilename({
      generatedAt: "2026-05-13T14:30:00.000Z",
      query: "pilot partners",
      scope: "smart",
      sourceStartupName: "Atlas Health",
      tenantName: "BFN Incubator UofT",
    })).toBe("bfn-incubator-uoft-pilot-partners-smart-directory-handout-2026-05-13.pdf");
  });
});
