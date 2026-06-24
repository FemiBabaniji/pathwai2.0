import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createAcceleratorMentorMock,
  getDemoAdminClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadTenantMentorRegistryMock,
  requireTenantRequestRoleMock,
  requireTenantSlugRequestRoleMock,
  sendAcceleratorMentorInvitationEmailMock,
} = vi.hoisted(() => ({
  createAcceleratorMentorMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadTenantMentorRegistryMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  requireTenantSlugRequestRoleMock: vi.fn(),
  sendAcceleratorMentorInvitationEmailMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
  requireTenantSlugRequestRole: requireTenantSlugRequestRoleMock,
}));

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
}));

vi.mock("@/lib/accelerator/mentors", () => ({
  createAcceleratorMentor: createAcceleratorMentorMock,
  loadTenantMentorRegistry: loadTenantMentorRegistryMock,
}));

vi.mock("@/lib/accelerator/mentors/notifications", () => ({
  sendAcceleratorMentorInvitationEmail: sendAcceleratorMentorInvitationEmailMock,
}));

describe("accelerator mentors route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    getDemoAdminClientMock.mockReturnValue({ ok: true });
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN Incubator UofT" },
        user: { id: "user-1" },
      },
    });
    requireTenantSlugRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN Incubator UofT" },
        user: { id: "user-1" },
      },
    });
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      notifications: {
        mentorInvitationEmails: true,
      },
    });
    sendAcceleratorMentorInvitationEmailMock.mockResolvedValue({
      success: true,
      providerMessageId: "msg-1",
      fromAddress: "BFN Incubator UofT <noreply@example.com>",
    });
  });

  it("sends a mentor invitation email after creating a mentor when notifications are enabled", async () => {
    createAcceleratorMentorMock.mockResolvedValue({
      id: "mentor-1",
      tenantId: "tenant-1",
      name: "Avery Chen",
      email: "avery@example.com",
    });

    const { POST } = await import("@/app/api/accelerator/mentors/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/mentors", {
      method: "POST",
      body: JSON.stringify({
        name: "Avery Chen",
        email: "avery@example.com",
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      mentor: {
        id: "mentor-1",
        name: "Avery Chen",
      },
    });
    expect(sendAcceleratorMentorInvitationEmailMock).toHaveBeenCalledWith({
      tenantId: "tenant-1",
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      mentorName: "Avery Chen",
      mentorEmail: "avery@example.com",
    });
  });

  it("skips mentor invitation email when notifications are disabled", async () => {
    createAcceleratorMentorMock.mockResolvedValue({
      id: "mentor-1",
      tenantId: "tenant-1",
      name: "Avery Chen",
      email: "avery@example.com",
    });
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      notifications: {
        mentorInvitationEmails: false,
      },
    });

    const { POST } = await import("@/app/api/accelerator/mentors/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/mentors", {
      method: "POST",
      body: JSON.stringify({
        name: "Avery Chen",
        email: "avery@example.com",
      }),
    }));

    expect(response.status).toBe(201);
    expect(sendAcceleratorMentorInvitationEmailMock).not.toHaveBeenCalled();
  });
});
