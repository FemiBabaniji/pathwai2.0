import { describe, expect, it } from "vitest";
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { buildAcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/selectors";

const template = {
  templateId: "template-1",
  versionId: "template-version-1",
  slug: "startup_portfolio" as const,
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: null,
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

function buildSnapshot(args: { name: string; oneLiner: string; readinessTraction?: string }) {
  return buildAcceleratorPortalState({
    template,
    engagement: {
      name: args.name,
      phase: "intake",
    },
    existingDataPack: {
      founder: {
        name: "Founder",
        role: "Founder",
      },
      startup: {
        name: args.name,
        oneLiner: args.oneLiner,
        problem: "Problem statement",
        solution: "Solution statement",
      },
      traction: {
        summary: args.readinessTraction ?? "Two paying pilots",
      },
      documents: {
        deck: {
          label: "Deck",
          href: "https://example.com/deck.pdf",
          kind: "deck",
        },
      },
    },
    tenantBranding: {
      tenantName: "BFN Incubator",
    },
  });
}

describe("accelerator fleet workspace selectors", () => {
  it("summarizes cohorts, readiness, and template lineage without hospitality semantics", () => {
    const data = buildAcceleratorFleetWorkspaceData({
      tenantName: "BFN Incubator",
      fleets: [
        {
          id: "fleet-1",
          slug: "spring-2026",
          name: "Spring 2026",
          status: "active",
          metadata: {
            cohort: "Spring 2026",
            program: "Incubator",
            semanticRole: "active_portfolio",
          },
          sort_order: 10,
        },
      ],
      engagements: [
        {
          id: "eng-1",
          slug: "northline",
          name: "Northline Robotics",
          fleet_id: "fleet-1",
          portal_template_version_id: "template-version-1",
          updated_at: "2026-04-29T12:00:00.000Z",
          portal_state: buildSnapshot({
            name: "Northline Robotics",
            oneLiner: "Automation systems for warehouse teams",
          }),
          client_name: "Northline Robotics",
        },
      ],
      events: [
        {
          engagement_id: "eng-1",
          event_type: "founder_portal_updated",
          created_at: "2026-04-29T12:15:00.000Z",
          payload: {
            summary: "Founder updated traction and fundraising progress.",
          },
        },
        {
          engagement_id: "eng-1",
          event_type: "portal_saved",
          created_at: "2026-04-29T12:05:00.000Z",
          payload: {},
        },
        {
          engagement_id: "eng-1",
          event_type: "founder_context_submitted",
          created_at: "2026-04-29T12:20:00.000Z",
          payload: {
            kind: "update",
          },
        },
      ],
    });

    expect(data.counts.portals).toBe(1);
    expect(data.fleets[0]).toMatchObject({
      name: "Spring 2026",
      semanticRole: "active_portfolio",
      cohort: "Spring 2026",
      program: "Incubator",
      portalCount: 1,
      templateVersionIds: ["template-version-1"],
    });
    expect(data.portals[0]).toMatchObject({
      name: "Northline Robotics",
      oneLiner: "Automation systems for warehouse teams",
      templateVersionId: "template-version-1",
      lastFounderActivityAt: "2026-04-29T12:20:00.000Z",
    });
    expect(data.portals[0].recentFounderActivity).toMatchObject([
      {
        summary: "Founder submitted new context for review.",
        eventType: "founder_context_submitted",
      },
      {
        summary: "Founder updated traction and fundraising progress.",
        eventType: "founder_portal_updated",
      },
      {
        summary: "Portal saved to founder account.",
        eventType: "portal_saved",
      },
    ]);
  });
});
