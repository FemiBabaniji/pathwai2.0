import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

import { AcceleratorRolloutControlCenter } from "@/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";

describe("accelerator rollout control center render", () => {
  it("renders tenant rollout controls as a dedicated page surface", () => {
    const baseSnapshot = buildOperatorWorkspaceSnapshot({
      index: buildTenantCapabilityFixtureIndex([
        buildTenantCapabilityRecord({
          portalId: "portal-1",
          portalSlug: "atlas-health",
          startupName: "Atlas Health",
          founderName: "Alicia Stone",
          founderEmail: "alicia@atlashealth.example.com",
          founderLocation: "Toronto",
          stage: "MVP",
          industries: ["Health Tech"],
          openTo: ["Investors"],
          supportAreas: ["Fundraising"],
          expertiseOffered: ["Product Strategy"],
          strengths: ["Community Design"],
          goals: ["Pilot customers"],
        }),
      ]),
      portals: [],
      now: new Date("2026-05-12T12:15:00.000Z"),
    });
    const snapshot = {
      ...baseSnapshot,
      rolloutSummary: {
        rollout: {
          tenantId: baseSnapshot.tenantId,
          rolloutState: "enabled",
          updatedAt: "2026-05-12T12:15:00.000Z",
          features: {
            founder_context_agent: {
              key: "founder_context_agent",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
            founder_ai_search: {
              key: "founder_ai_search",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
            founder_intro_recommendations: {
              key: "founder_intro_recommendations",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
            mentor_matching: {
              key: "mentor_matching",
              enabled: false,
              rolloutState: "enabled",
              source: "default",
              reason: "Disabled in test fixture.",
            },
            operator_recommendation_panel: {
              key: "operator_recommendation_panel",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
            proposal_review_v2: {
              key: "proposal_review_v2",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
            network_health_dashboard: {
              key: "network_health_dashboard",
              enabled: true,
              rolloutState: "enabled",
              source: "default",
              reason: "Enabled in test fixture.",
            },
          },
          experimentControls: [
            {
              key: "portal_ready_email",
              status: "running",
              variantKeys: ["control", "warmer-copy"],
              note: "Run the portal-ready email experiment in this fixture.",
              startedAt: "2026-05-12T12:15:00.000Z",
            },
          ],
        },
        automationRules: [
          {
            id: "rule-1",
            tenantId: baseSnapshot.tenantId,
            trigger: "onboarding_step_incomplete",
            action: "create_operator_task",
            audience: "operator",
            cooldownHours: 24,
            targetWidgetId: null,
            experimentKey: null,
            metadata: {},
            isEnabled: true,
            createdAt: "2026-05-12T12:15:00.000Z",
            updatedAt: "2026-05-12T12:15:00.000Z",
          },
        ],
        health: null,
        airtableFounderIntake: {
          status: "live",
          webhookUrl: "https://bfn-uoft.coarray.com/api/intake/founder/airtable",
          tenantSlug: "bfn-uoft",
          secretConfigured: true,
          activeSourceCount: 3,
          linkedPortalCount: 3,
          baseCount: 1,
          tableLabels: ["Founder Intake"],
          lastSeenAt: "2026-05-12T11:55:00.000Z",
          loadError: null,
        },
      },
    } satisfies OperatorWorkspaceSnapshot;

    const html = renderToStaticMarkup(
      createElement(AcceleratorRolloutControlCenter, {
        tenantName: snapshot.tenantName,
        rolloutSummary: snapshot.rolloutSummary,
        dashboardHref: "/dashboard/accelerator",
        fleetHref: "/dashboard/accelerator/fleet",
        campaignsHref: "/dashboard/accelerator/campaigns",
      }),
    );

    expect(html).toContain("Tenant rollout controls");
    expect(html).toContain("Tenant rollout state");
    expect(html).toContain("Core founder features");
    expect(html).toContain("Airtable founder intake");
    expect(html).toContain("Webhook target");
    expect(html).toContain("POST https://bfn-uoft.coarray.com/api/intake/founder/airtable");
    expect(html).toContain("Experiments");
    expect(html).toContain("Automation rules");
    expect(html).toContain("Dashboard");
    expect(html).toContain("Fleet");
    expect(html).toContain("Campaigns");
  });
});
