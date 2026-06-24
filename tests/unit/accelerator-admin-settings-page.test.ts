import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { buildAcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import { AcceleratorAdminSettingsPage } from "@/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage";

describe("accelerator admin settings page", () => {
  it("renders the BFN admin settings shell with Discord oversight access", () => {
    const settings = buildDefaultAcceleratorAdminSettings("BFN Incubator UofT");
    const productConfig = resolveAcceleratorTenantProductConfig({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      metadata: {
        vertical: "accelerator",
      },
      settings: null,
    });
    const airtableSummary = buildAcceleratorAirtableSettingsSummary({
      connection: {
        status: "live",
        webhookUrl: "https://bfn-uoft.coarray.com/api/intake/founder/airtable",
        tenantSlug: "bfn-uoft",
        secretConfigured: true,
        activeSourceCount: 2,
        linkedPortalCount: 6,
        baseCount: 1,
        tableLabels: ["Founder Intake"],
        lastSeenAt: "2026-05-12T11:55:00.000Z",
        loadError: null,
      },
      founderCount: 6,
      productConfig,
      recordsNeedingAttention: 1,
      reviewTaskCount: 2,
    });

    const html = renderToStaticMarkup(
      createElement(AcceleratorAdminSettingsPage, {
        airtableSummary,
        directoryHref: "/bfn-uoft/directory",
        founders: [
          {
            portalId: "portal-1",
            founderEmail: "naomi@example.com",
            founderName: "Naomi Clarke",
            stage: "MVP",
            startupName: "Atlas Health",
          },
        ],
        initialAssignments: [],
        initialIntakeReviews: [],
        initialMentorAccess: [],
        initialMentors: [],
        initialMentorRecommendations: [],
        initialSettings: settings,
        rolloutHref: "/bfn-uoft/dashboard/rollout",
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
      }),
    );

    expect(html).toContain("Settings");
    expect(html).toContain("Discord");
    expect(html).toContain("Program");
    expect(html).toContain("Loading program settings");
    expect(html).toContain("Open directory");
    expect(html).not.toContain("Manage operator access");
    expect(html).not.toContain("Auto-assign new members");
    expect(html).not.toContain("data:text/json");
  });
});
