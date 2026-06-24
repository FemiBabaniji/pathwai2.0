import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildMultiFounderTenantIndexFixture } from "../unit/tenant-controller-capabilities.fixtures";

const {
  getDemoAdminClientMock,
  requireAcceleratorRequestRoleMock,
  loadTenantPortfolioIndexMock,
  loadAcceleratorTenantProductConfigMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadTenantMentorRegistryMock,
  recordFounderNotificationCampaignMock,
  queueFounderNotificationCampaignDeliveriesMock,
  loadFounderNotificationCampaignRecordMock,
  persistFounderNotificationCampaignRecordMock,
  requestAnalyticsHealthRefreshMock,
  sendAcceleratorMentorAssignmentEmailMock,
  upsertAcceleratorMentorAssignmentMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  requireAcceleratorRequestRoleMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadTenantMentorRegistryMock: vi.fn(),
  recordFounderNotificationCampaignMock: vi.fn(),
  queueFounderNotificationCampaignDeliveriesMock: vi.fn(),
  loadFounderNotificationCampaignRecordMock: vi.fn(),
  persistFounderNotificationCampaignRecordMock: vi.fn(),
  requestAnalyticsHealthRefreshMock: vi.fn(),
  sendAcceleratorMentorAssignmentEmailMock: vi.fn(),
  upsertAcceleratorMentorAssignmentMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/access", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/access")>("@/lib/accelerator/access");
  return {
    ...actual,
    requireAcceleratorRequestRole: requireAcceleratorRequestRoleMock,
  };
});

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index")>("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/productization", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/productization")>("@/lib/accelerator/productization");
  return {
    ...actual,
    loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  };
});

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");
  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

vi.mock("@/lib/accelerator/mentors", () => ({
  loadTenantMentorRegistry: loadTenantMentorRegistryMock,
  upsertAcceleratorMentorAssignment: upsertAcceleratorMentorAssignmentMock,
}));

vi.mock("@/lib/accelerator/productization/tenant-product-config-load", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/accelerator/mentors/notifications", () => ({
  sendAcceleratorMentorAssignmentEmail: sendAcceleratorMentorAssignmentEmailMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaigns", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/notifications/founder-campaigns")>("@/lib/accelerator/notifications/founder-campaigns");
  return {
    ...actual,
    recordFounderNotificationCampaign: recordFounderNotificationCampaignMock,
  };
});

vi.mock("@/lib/accelerator/notifications/founder-campaign-deliveries", () => ({
  queueFounderNotificationCampaignDeliveries: queueFounderNotificationCampaignDeliveriesMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaign-records", () => ({
  loadFounderNotificationCampaignRecord: loadFounderNotificationCampaignRecordMock,
  persistFounderNotificationCampaignRecord: persistFounderNotificationCampaignRecordMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

describe("accelerator ask actions route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    getDemoAdminClientMock.mockReturnValue({} as object);
    requireAcceleratorRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator UofT",
          slug: "bfn-uoft",
          hostname: "bfn.example.com",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadAcceleratorTenantProductConfigMock.mockResolvedValue(null);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      directoryVisibility: true,
      allowPublicProfiles: true,
      reviewBeforePublish: true,
      matchingEnabled: true,
      profileRequirements: {
        founderIdentity: "optional",
        founderSnapshot: "optional",
        ventureSummary: "optional",
        documents: "optional",
        links: "optional",
        tractionMetrics: "optional",
      },
      completionThreshold: 50,
      promptSparseProfiles: true,
      roleLimits: {
        profileReviewers: 3,
        mentorManagers: 2,
        assignmentManagers: 2,
      },
      notifications: {
        mentorInvitationEmails: true,
        founderReminders: true,
        assignmentNotifications: true,
      },
      automation: {
        matchingSuggestions: true,
        autoAssignNewMembers: false,
        minimumMatchConfidence: 50,
      },
      onboarding: {
        compactIntakeCompletedAt: null,
      },
    });
    recordFounderNotificationCampaignMock.mockImplementation(async ({ campaign, targets }) => ({
      campaign,
      targets,
      eventTypes: ["founder_notification_campaign_created", "founder_bulk_update_requested"],
      eventIds: ["evt-1"],
    }));
    queueFounderNotificationCampaignDeliveriesMock.mockResolvedValue({
      deliveryCount: 1,
      queuedDeliveries: 1,
      skippedDeliveries: 0,
      jobId: "job-1",
      scheduledFor: "2026-05-11T12:00:00.000Z",
      deliveryIds: ["delivery-1"],
    });
    loadFounderNotificationCampaignRecordMock.mockResolvedValue(null);
    persistFounderNotificationCampaignRecordMock.mockResolvedValue(null);
    requestAnalyticsHealthRefreshMock.mockResolvedValue(undefined);
    loadTenantMentorRegistryMock.mockResolvedValue({
      mentors: [
        {
          id: "mentor-fundraising",
          name: "Jordan Lee",
          email: "jordan@example.com",
        },
      ],
      assignments: [],
    });
    upsertAcceleratorMentorAssignmentMock.mockResolvedValue({
      id: "assignment-1",
      tenantId: "tenant-1",
      mentorId: "mentor-fundraising",
      portalId: "portal-atlas",
      notes: "Assigned from Ask AI.",
      createdAt: "2026-05-11T12:00:00.000Z",
      updatedAt: "2026-05-11T12:00:00.000Z",
    });
    sendAcceleratorMentorAssignmentEmailMock.mockResolvedValue({
      success: true,
      providerMessageId: "email-1",
      fromAddress: "bfn@example.com",
    });
  });

  it("queues a questionnaire-backed profile refresh request directly from Ask", async () => {
    const { POST } = await import("@/app/api/accelerator/ask/actions/route");

    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/actions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        invoke: {
          kind: "send_request_loop",
          requestTemplate: "profile_refresh",
          channel: "email",
          targetPortalIds: ["portal-sparrow"],
          questionText: "Give me a quick status summary for Sparrow Labs.",
          scopeLabel: "Sparrow Labs",
        },
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(recordFounderNotificationCampaignMock).toHaveBeenCalledTimes(1);
    expect(queueFounderNotificationCampaignDeliveriesMock).toHaveBeenCalledTimes(1);
    expect(queueFounderNotificationCampaignDeliveriesMock.mock.calls[0]?.[0]).toMatchObject({
      tenantSlug: "bfn-uoft",
      actorUserId: "user-1",
    });
    expect(recordFounderNotificationCampaignMock.mock.calls[0]?.[0].campaign).toMatchObject({
      purpose: "update_request",
      deliveryChannel: "email",
      audience: "specific_portals",
      questionnaire: expect.objectContaining({
        title: "Founder profile refresh",
      }),
    });
    expect(persistFounderNotificationCampaignRecordMock.mock.calls[0]?.[0].metadata).toMatchObject({
      source: "ask_action",
      askActionKind: "send_request_loop",
      requestTemplate: "profile_refresh",
    });
    expect(requestAnalyticsHealthRefreshMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      reason: "ask_action_request_loop",
    }));
    expect(json.message).toContain("email + portal profile refresh request");
  });

  it("assigns a mentor directly from Ask and triggers the mentor notification path", async () => {
    const { POST } = await import("@/app/api/accelerator/ask/actions/route");

    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/actions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        invoke: {
          kind: "assign_mentor",
          portalId: "portal-atlas",
          mentorId: "mentor-fundraising",
          mentorName: "Jordan Lee",
          founderLabel: "Atlas Health",
          questionText: "Which mentor is the best fit for Atlas Health right now?",
        },
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(loadTenantMentorRegistryMock).toHaveBeenCalledTimes(1);
    expect(upsertAcceleratorMentorAssignmentMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-atlas",
      mentorId: "mentor-fundraising",
      actorUserId: "user-1",
      notes: expect.stringContaining("Assigned from Ask AI."),
    }));
    expect(sendAcceleratorMentorAssignmentEmailMock).toHaveBeenCalledWith({
      tenantId: "tenant-1",
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      mentorName: "Jordan Lee",
      mentorEmail: "jordan@example.com",
      founderName: "Alicia Stone",
      startupName: "Atlas Health",
    });
    expect(requestAnalyticsHealthRefreshMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      reason: "ask_action_assign_mentor",
    }));
    expect(json.message).toContain("Assigned Jordan Lee to Atlas Health");
  });

  it("builds a grounded intro draft directly from Ask", async () => {
    const { POST } = await import("@/app/api/accelerator/ask/actions/route");

    const response = await POST(new NextRequest("http://localhost/api/accelerator/ask/actions", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        invoke: {
          kind: "draft_intro",
          sourcePortalId: "portal-atlas",
          targetPortalId: "portal-beacon",
          sourceLabel: "Atlas Health",
          targetLabel: "Beacon Care",
          rationale: "Atlas Health and Beacon Care show clear two-way value on fundraising and care operations.",
          questionText: "Which founder intro opportunities look strongest?",
        },
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.message).toContain("Copied intro draft for Atlas Health and Beacon Care");
    expect(json.copyText).toContain("Subject: Intro: Atlas Health <> Beacon Care");
    expect(json.copyText).toContain("Atlas Health and Beacon Care show clear two-way value");
    expect(json.copyText).toContain("Suggested recipients:");
  });
});
