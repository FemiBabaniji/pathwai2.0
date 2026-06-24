import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  deleteAcceleratorMentorAssignmentMock,
  getDemoAdminClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadTenantMentorRegistryMock,
  loadTenantPortfolioIndexMock,
  requireTenantRequestRoleMock,
  requireTenantSlugRequestRoleMock,
  sendAcceleratorMentorAssignmentEmailMock,
  upsertAcceleratorMentorAssignmentMock,
} = vi.hoisted(() => ({
  deleteAcceleratorMentorAssignmentMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadTenantMentorRegistryMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  requireTenantSlugRequestRoleMock: vi.fn(),
  sendAcceleratorMentorAssignmentEmailMock: vi.fn(),
  upsertAcceleratorMentorAssignmentMock: vi.fn(),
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
  deleteAcceleratorMentorAssignment: deleteAcceleratorMentorAssignmentMock,
  ensureAcceleratorMentorWorkspaceAccess: vi.fn().mockResolvedValue({
    ok: true,
    mentorPortalAccessId: "access-1",
  }),
  loadAcceleratorMentorWorkspaceAccessSummaries: vi.fn().mockResolvedValue([]),
  loadTenantMentorRegistry: loadTenantMentorRegistryMock,
  upsertAcceleratorMentorAssignment: upsertAcceleratorMentorAssignmentMock,
}));

vi.mock("@/lib/accelerator/mentors/notifications", () => ({
  sendAcceleratorMentorAssignmentEmail: sendAcceleratorMentorAssignmentEmailMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", () => ({
  loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
}));

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", () => ({
  loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
}));

describe("accelerator mentor assignments route", () => {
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
        assignmentNotifications: true,
      },
    });
    loadTenantMentorRegistryMock.mockResolvedValue({
      mentors: [
        {
          id: "mentor-1",
          name: "Avery Chen",
          email: "avery@example.com",
        },
      ],
      assignments: [],
    });
    loadTenantPortfolioIndexMock.mockResolvedValue({
      records: [
        {
          portalId: "portal-1",
          founderName: "Alicia Stone",
          startupName: "Atlas Health",
        },
      ],
    });
    sendAcceleratorMentorAssignmentEmailMock.mockResolvedValue({
      success: true,
      providerMessageId: "msg-1",
      fromAddress: "BFN Incubator UofT <noreply@example.com>",
    });
  });

  it("creates mentor assignments through the tenant-scoped service layer", async () => {
    upsertAcceleratorMentorAssignmentMock.mockResolvedValue({
      id: "assignment-1",
      tenantId: "tenant-1",
      mentorId: "mentor-1",
      portalId: "portal-1",
      notes: null,
      createdAt: "2026-05-03T12:10:00.000Z",
      updatedAt: "2026-05-03T12:10:00.000Z",
    });

    const { POST } = await import("@/app/api/accelerator/mentors/assignments/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/mentors/assignments", {
      method: "POST",
      body: JSON.stringify({
        mentorId: "mentor-1",
        portalId: "portal-1",
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      assignment: {
        id: "assignment-1",
        mentorId: "mentor-1",
        portalId: "portal-1",
      },
    });
    expect(requireTenantRequestRoleMock).toHaveBeenCalledTimes(1);
    expect(upsertAcceleratorMentorAssignmentMock).toHaveBeenCalledWith(expect.objectContaining({
      actorUserId: "user-1",
      mentorId: "mentor-1",
      portalId: "portal-1",
      tenantId: "tenant-1",
    }));
    expect(sendAcceleratorMentorAssignmentEmailMock).toHaveBeenCalledWith({
      tenantId: "tenant-1",
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      mentorName: "Avery Chen",
      mentorEmail: "avery@example.com",
      founderName: "Alicia Stone",
      startupName: "Atlas Health",
    });
  });

  it("removes mentor assignments through the slug-aware tenant-scoped service layer", async () => {
    deleteAcceleratorMentorAssignmentMock.mockResolvedValue(undefined);

    const { DELETE } = await import("@/app/api/accelerator/mentors/assignments/route");
    const response = await DELETE(new NextRequest("http://localhost/api/accelerator/mentors/assignments", {
      method: "DELETE",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        mentorId: "mentor-1",
        portalId: "portal-1",
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ ok: true });
    expect(requireTenantSlugRequestRoleMock).toHaveBeenCalledWith("bfn-uoft", expect.any(Array));
    expect(deleteAcceleratorMentorAssignmentMock).toHaveBeenCalledWith(expect.objectContaining({
      mentorId: "mentor-1",
      portalId: "portal-1",
      tenantId: "tenant-1",
    }));
  });

  it("skips assignment email when the assignment already exists", async () => {
    loadTenantMentorRegistryMock.mockResolvedValue({
      mentors: [
        {
          id: "mentor-1",
          name: "Avery Chen",
          email: "avery@example.com",
        },
      ],
      assignments: [
        {
          id: "assignment-existing",
          mentorId: "mentor-1",
          portalId: "portal-1",
        },
      ],
    });
    upsertAcceleratorMentorAssignmentMock.mockResolvedValue({
      id: "assignment-1",
      tenantId: "tenant-1",
      mentorId: "mentor-1",
      portalId: "portal-1",
      notes: null,
      createdAt: "2026-05-03T12:10:00.000Z",
      updatedAt: "2026-05-03T12:15:00.000Z",
    });

    const { POST } = await import("@/app/api/accelerator/mentors/assignments/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/mentors/assignments", {
      method: "POST",
      body: JSON.stringify({
        mentorId: "mentor-1",
        portalId: "portal-1",
      }),
    }));

    expect(response.status).toBe(201);
    expect(sendAcceleratorMentorAssignmentEmailMock).not.toHaveBeenCalled();
  });
});
