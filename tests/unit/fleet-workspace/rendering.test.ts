import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/hooks/useBreakpoint", () => ({
  useBreakpoint: () => "lg",
}));

import { FleetWorkspace } from "@/components/dashboard/fleet-workspace/FleetWorkspace";
import { buildFleetWorkspaceSeed } from "./fixtures";

describe("fleet workspace rendering", () => {
  it("renders an enabled edit-policy affordance for tenant admins", () => {
    const html = renderToStaticMarkup(
      createElement(FleetWorkspace, {
        initialSeed: buildFleetWorkspaceSeed({
          tenantRole: "admin",
        }),
      }),
    );

    expect(html).toContain("/dashboard/fleet/owners/configure-lifecycle");
    expect(html).toContain("Owners fleet");
  });

  it("renders a disabled edit-policy affordance for tenant members", () => {
    const html = renderToStaticMarkup(
      createElement(FleetWorkspace, {
        initialSeed: buildFleetWorkspaceSeed({
          tenantRole: "viewer",
        }),
      }),
    );

    expect(html).toContain("Only tenant owners and admins can edit audience policy.");
    expect(html).toContain("Edit policy");
  });

  it("uses keyboard-friendly checkbox semantics for bulk selection", () => {
    const html = renderToStaticMarkup(
      createElement(FleetWorkspace, {
        initialSeed: buildFleetWorkspaceSeed(),
      }),
    );

    expect(html).toContain('type="checkbox"');
    expect(html).toContain('aria-label="Select Owner Alpha"');
    expect(html).toContain('aria-label="Inquiry roster"');
  });

  it("renders live fleet policy summary values instead of placeholder labels", () => {
    const html = renderToStaticMarkup(
      createElement(FleetWorkspace, {
        initialSeed: buildFleetWorkspaceSeed({
          policy: {
            responseSlaHours: 6,
            defaultOwnerLabel: "Coverage team",
            autoAdvanceOnGateMet: false,
            idleThresholdDays: 10,
          },
        }),
      }),
    );

    expect(html).toContain("Response SLA");
    expect(html).toContain("6h");
    expect(html).toContain("Coverage team");
    expect(html).toContain("Off");
    expect(html).toContain("10 days");
  });
});
