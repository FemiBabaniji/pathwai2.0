import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/dashboard";

const push = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({
    push,
    refresh,
  }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    isLoading: false,
    signOut: vi.fn(),
    user: {
      email: "alex@coarray.example.com",
      user_metadata: {
        full_name: "Alex Harper",
      },
    },
  }),
}));

import { Sidebar } from "@/components/dashboard/Sidebar";

describe("dashboard sidebar render", () => {
  beforeEach(() => {
    pathname = "/dashboard";
    push.mockReset();
    refresh.mockReset();
  });

  it("renders the shared workspace navigation in the Pathwai shell", () => {
    const html = renderToStaticMarkup(createElement(Sidebar, { compact: false }));

    expect(html).toContain("CoArray");
    expect(html).toContain("Workspace");
    expect(html).toContain("Revenue room operations");
    expect(html).toContain("Rooms");
    expect(html).toContain("Portal Editor");
    expect(html).toContain("Alex Harper");
    expect(html).toContain("Log out");
  });

  it("renders accelerator navigation when the accelerator preset is active", () => {
    pathname = "/foundry/dashboard";

    const html = renderToStaticMarkup(createElement(Sidebar, {
      compact: false,
      navPreset: "accelerator",
      tenantBasePathOverride: "/foundry",
      tenantSlugOverride: "foundry",
    }));

    expect(html).toContain("Accelerator");
    expect(html).toContain("Founder operator surface");
    expect(html).toContain("Campaigns");
    expect(html).toContain("Ask");
    expect(html).toContain("Rollout");
    expect(html).toContain("Directory");
    expect(html).toContain("Dashboard");
  });
});
