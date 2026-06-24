import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AcceleratorFleetWorkspace } from "@/components/dashboard/accelerator/fleet-workspace/AcceleratorFleetWorkspace";
import type { AcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/types";

const data: AcceleratorFleetWorkspaceData = {
  tenantName: "BFN Incubator",
  counts: {
    fleets: 1,
    portals: 2,
    investorReady: 1,
    developing: 1,
    needsInputs: 0,
  },
  fleets: [
    {
      id: "fleet-1",
      slug: "spring-2026",
      name: "Spring 2026",
      semanticRole: "active_portfolio",
      cohort: "Spring 2026",
      program: "Incubator",
      status: "active",
      portalCount: 2,
      investorReadyCount: 1,
      developingCount: 1,
      needsInputsCount: 0,
      latestPortalAt: "2026-04-29T12:00:00.000Z",
      templateVersionIds: ["template-version-1"],
    },
  ],
  portals: [
    {
      id: "eng-1",
      slug: "northline",
      name: "Northline Robotics",
      clientName: "Northline Robotics",
      oneLiner: "Automation systems for warehouse teams",
      stage: "Seed",
      readinessScore: 92,
      readinessLabel: "Investor-ready",
      templateVersionId: "template-version-1",
      templateName: "Startup Portfolio",
      fleetId: "fleet-1",
      fleetName: "Spring 2026",
      cohort: "Spring 2026",
      program: "Incubator",
      updatedAt: "2026-04-29T12:00:00.000Z",
      lastFounderActivityAt: "2026-04-29T12:15:00.000Z",
      recentFounderActivity: [
        {
          summary: "Founder updated traction and fundraising progress.",
          at: "2026-04-29T12:15:00.000Z",
          eventType: "founder_portal_updated",
        },
      ],
      published: true,
    },
    {
      id: "eng-2",
      slug: "stackline",
      name: "Stackline Health",
      clientName: "Stackline Health",
      oneLiner: "Operations tooling for clinics",
      stage: "Pre-seed",
      readinessScore: 68,
      readinessLabel: "Developing",
      templateVersionId: "template-version-1",
      templateName: "Startup Portfolio",
      fleetId: "fleet-1",
      fleetName: "Spring 2026",
      cohort: "Spring 2026",
      program: "Incubator",
      updatedAt: "2026-04-28T12:00:00.000Z",
      lastFounderActivityAt: null,
      recentFounderActivity: [],
      published: true,
    },
  ],
  unassignedPortals: [],
};

describe("accelerator fleet workspace render", () => {
  it("renders cohort summaries and startup readiness without hospitality wording", () => {
    const html = renderToStaticMarkup(createElement(AcceleratorFleetWorkspace, {
      data,
      canManagePortals: true,
      tenantSlug: "bfn-uoft",
    }));

    expect(html).toContain("Accelerator fleet workspace");
    expect(html).toContain("BFN Incubator");
    expect(html).toContain("Spring 2026");
    expect(html).toContain("Northline Robotics");
    expect(html).toContain("Investor-ready");
    expect(html).toContain("Recent founder updates");
    expect(html).toContain("Founder updated traction and fundraising progress.");
    expect(html).toContain("Open founder portal");
    expect(html).toContain("Graduate to Alumni");
    expect(html).not.toContain("proposal");
    expect(html).not.toContain("delivery");
  });
});
