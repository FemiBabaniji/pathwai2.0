import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/bfn-uoft/directory";
let search = "";

const push = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({
    push,
    refresh,
  }),
  useSearchParams: () => new URLSearchParams(search),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    isLoading: false,
    signOut: vi.fn(),
    user: {
      email: "operator@coarray.example.com",
      user_metadata: {
        full_name: "Jordan Banks",
      },
    },
  }),
}));

import { AcceleratorCampaignSidebar } from "@/components/dashboard/accelerator/campaigns/AcceleratorCampaignSidebar";

describe("accelerator campaign sidebar", () => {
  beforeEach(() => {
    pathname = "/bfn-uoft/directory";
    search = "";
    push.mockReset();
    refresh.mockReset();
  });

  it("renders the BFN brand pill as a full-width stacked lockup", () => {
    const html = renderToStaticMarkup(createElement(AcceleratorCampaignSidebar, {
      tenantName: "BFN Incubator UofT",
      tenantSlug: "bfn-uoft",
      directoryHref: "/bfn-uoft/directory",
      campaignsHref: "/bfn-uoft/dashboard/campaigns",
      settingsHref: "/bfn-uoft/dashboard/settings",
      counts: {
        campaigns: 3,
        directory: 128,
        matches: 12,
      },
    }));

    expect(html).toContain("BFN Incubator UofT");
    expect(html).toContain("Directory");
    expect(html).toContain("Campaigns");
    expect(html).toContain("Ask");
    expect(html).toContain("Settings");
    expect(html).not.toContain("Matches");
    expect(html).not.toContain("Activity");
    expect(html).not.toContain("/bfn-uoft/dashboard/fleet");
    expect(html).not.toContain("Run BFN demo walkthrough");
  });

  it("highlights the active saved search when one matches the current directory URL", () => {
    pathname = "/bfn-uoft/directory";
    search = "q=climate+founders&scope=pilot&mode=keyword";

    const html = renderToStaticMarkup(createElement(AcceleratorCampaignSidebar, {
      tenantName: "BFN Incubator UofT",
      tenantSlug: "bfn-uoft",
      directoryHref: "/bfn-uoft/directory",
      campaignsHref: "/bfn-uoft/dashboard/campaigns",
      savedSearches: [
        {
          href: "/bfn-uoft/directory?q=climate+founders&scope=pilot&mode=keyword",
          label: "climate founders · Pilot-ready · Keyword",
        },
      ],
    }));

    expect(html).toContain("aria-current=\"page\"");
    expect(html).toContain("climate founders · Pilot-ready · Keyword");
  });

  it("keeps Operator as the first workspace item when available", () => {
    const html = renderToStaticMarkup(createElement(AcceleratorCampaignSidebar, {
      tenantName: "BFN Incubator UofT",
      tenantSlug: "bfn-uoft",
      directoryHref: "/bfn-uoft/directory",
      campaignsHref: "/bfn-uoft/dashboard/campaigns",
      resultsHref: "/bfn-uoft/dashboard/results",
    }));

    expect(html.indexOf("Operator")).toBeLessThan(html.indexOf("Directory"));
    expect(html.indexOf("Operator")).toBeLessThan(html.indexOf("Requests"));
  });
});
