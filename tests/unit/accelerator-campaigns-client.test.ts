import { afterEach, describe, expect, it, vi } from "vitest";
import {
  submitCampaignStudioRun,
  updateCampaignStudioTemplate,
} from "@/components/dashboard/accelerator/campaigns/campaigns-client";

describe("accelerator campaigns client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("updates campaign templates through the injected template transport path", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        template: {
          id: "template-1",
          templateKey: "portal_ready",
          audience: "all_founders",
          status: "active",
          deliveryChannel: "email",
          targetPortalIds: [],
          subject: "Ready to go live",
          body: "Open your founder profile.",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const template = await updateCampaignStudioTemplate({
      audience: "all_founders",
      body: "Open your founder profile.",
      deliveryChannel: "email",
      enabled: true,
      subject: "Ready to go live",
      targetPortalIds: [],
      templateKey: "portal_ready",
      transport: {
        campaignBasePath: "/api/tenant-campaigns",
        templateBasePath: "/api/tenant-campaign-templates",
        tenantSlug: "bfn-uoft",
      },
    });

    expect(template).toMatchObject({
      id: "template-1",
      templateKey: "portal_ready",
      deliveryChannel: "email",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tenant-campaign-templates/portal_ready?tenantSlug=bfn-uoft",
      expect.objectContaining({
        method: "PATCH",
      }),
    );
  });

  it("submits campaign runs through the injected campaign transport path", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        campaign: {
          id: "campaign-1",
          purpose: "portal_ready",
          status: "sent",
          deliveryChannel: "email",
          audience: "all_founders",
          targetPortalIds: [],
          scheduledAt: null,
          sentAt: "2026-05-13T14:00:00.000Z",
        },
        targets: [
          {
            portalId: "portal-1",
            portalSlug: "sora-health",
            founderName: "Naomi Clarke",
            founderEmail: "naomi@example.com",
            startupName: "Sora Health",
            rationale: null,
          },
        ],
        template: {
          id: "template-1",
          templateKey: "portal_ready",
          status: "active",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const payload = await submitCampaignStudioRun({
      action: "send",
      audience: "all_founders",
      automationPreset: null,
      body: "Open your founder profile.",
      deliveryChannel: "email",
      purpose: "portal_ready",
      questionnaire: null,
      questionnaireTemplateId: null,
      questionnaireTemplateSlug: null,
      questionnaireTemplateTitle: null,
      scheduledAt: null,
      subject: "Ready to go live",
      targetPortalIds: [],
      templateDescription: "Activate founders with strong profile signal.",
      templateEnabled: true,
      templateKey: "portal_ready",
      templateSource: "manual",
      templateTitle: "Portal ready",
      transport: {
        campaignBasePath: "/api/tenant-campaigns",
        templateBasePath: "/api/tenant-campaign-templates",
        tenantSlug: "bfn-uoft",
      },
    });

    expect(payload.campaign).toMatchObject({
      id: "campaign-1",
      status: "sent",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tenant-campaigns?tenantSlug=bfn-uoft",
      expect.objectContaining({
        method: "POST",
      }),
    );
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({
      templateKey: "portal_ready",
      templateSource: "manual",
      deliveryChannel: "email",
    });
  });
});
