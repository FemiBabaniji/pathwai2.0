import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  dismissOnboardingBannerMock,
  getOnboardingAdminDbMock,
  getTenantOnboardingStateMock,
  markOnboardingStepCompleteMock,
  requireTenantRequestRoleMock,
  resetOnboardingDismissalMock,
} = vi.hoisted(() => ({
  dismissOnboardingBannerMock: vi.fn(),
  getOnboardingAdminDbMock: vi.fn(),
  getTenantOnboardingStateMock: vi.fn(),
  markOnboardingStepCompleteMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  resetOnboardingDismissalMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/onboarding", () => ({
  dismissOnboardingBanner: dismissOnboardingBannerMock,
  getOnboardingAdminDb: getOnboardingAdminDbMock,
  getTenantOnboardingState: getTenantOnboardingStateMock,
  markOnboardingStepComplete: markOnboardingStepCompleteMock,
  resetOnboardingDismissal: resetOnboardingDismissalMock,
}));

function buildOnboardingState(overrides: Record<string, unknown> = {}) {
  return {
    tenantId: "tenant-1",
    surface: "accelerator",
    startedAt: "2026-05-03T12:00:00.000Z",
    completedAt: null,
    dismissedBannerAt: null,
    completedStepKeys: [],
    currentStepKey: "airtable_intake",
    currentStepTitle: "Verify Airtable intake",
    steps: [
      {
        key: "airtable_intake",
        title: "Verify Airtable intake",
        description: "Confirm accepted applicants are syncing into the workspace.",
        done: false,
        cta: {
          label: "Review intake health",
          href: "/dashboard/accelerator/rollout",
        },
        derivation: "system_state",
      },
    ],
    totalSteps: 6,
    completedCount: 0,
    isComplete: false,
    shouldShowBanner: true,
    headline: "Welcome — let's set up your incubator workspace",
    description: "We'll verify intake, roster readiness, and mentor coverage.",
    continueHref: "/dashboard/onboarding",
    continueLabel: "Continue setup",
    bannerTitle: "Finish setting up your incubator workspace.",
    bannerHref: "/dashboard/onboarding",
    ...overrides,
  };
}

describe("tenant onboarding route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        tenant: { id: "tenant-1", name: "BFN UofT" },
      },
    });
    getOnboardingAdminDbMock.mockReturnValue({ id: "db" });
  });

  it("returns the accelerator onboarding state over GET", async () => {
    getTenantOnboardingStateMock.mockResolvedValue(buildOnboardingState());

    const { GET } = await import("@/app/api/tenant/onboarding/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/onboarding"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      onboarding: expect.objectContaining({
        surface: "accelerator",
        currentStepKey: "airtable_intake",
      }),
    });
    expect(getTenantOnboardingStateMock).toHaveBeenCalledWith(
      { id: "db" },
      { tenantId: "tenant-1" },
    );
  });

  it("marks a step complete through the POST step contract", async () => {
    markOnboardingStepCompleteMock.mockResolvedValue(buildOnboardingState({
      completedStepKeys: ["airtable_intake"],
      currentStepKey: "cohort_setup",
      currentStepTitle: "Confirm cohort settings",
      completedCount: 1,
    }));

    const { POST } = await import("@/app/api/tenant/onboarding/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/onboarding", {
      method: "POST",
      body: JSON.stringify({ stepKey: "airtable_intake" }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      onboarding: expect.objectContaining({
        completedStepKeys: ["airtable_intake"],
        currentStepKey: "cohort_setup",
      }),
    });
    expect(markOnboardingStepCompleteMock).toHaveBeenCalledWith(
      { id: "db" },
      { tenantId: "tenant-1", stepKey: "airtable_intake" },
    );
  });

  it("routes banner dismissal actions through the POST action contract", async () => {
    dismissOnboardingBannerMock.mockResolvedValue(buildOnboardingState({
      dismissedBannerAt: "2026-05-03T12:30:00.000Z",
      shouldShowBanner: false,
    }));

    const { POST } = await import("@/app/api/tenant/onboarding/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/onboarding", {
      method: "POST",
      body: JSON.stringify({ action: "dismiss_banner" }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      onboarding: expect.objectContaining({
        shouldShowBanner: false,
      }),
    });
    expect(dismissOnboardingBannerMock).toHaveBeenCalledWith(
      { id: "db" },
      { tenantId: "tenant-1", userId: "user-1" },
    );
  });

  it("rejects invalid onboarding payloads", async () => {
    const { POST } = await import("@/app/api/tenant/onboarding/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/onboarding", {
      method: "POST",
      body: JSON.stringify({}),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "Step key is required",
    });
    expect(markOnboardingStepCompleteMock).not.toHaveBeenCalled();
    expect(dismissOnboardingBannerMock).not.toHaveBeenCalled();
    expect(resetOnboardingDismissalMock).not.toHaveBeenCalled();
  });

  it("returns the auth response when tenant auth fails", async () => {
    requireTenantRequestRoleMock.mockResolvedValue({
      success: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    });

    const { GET } = await import("@/app/api/tenant/onboarding/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/onboarding"));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: "Forbidden",
    });
  });
});
