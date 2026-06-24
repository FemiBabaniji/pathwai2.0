import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  createTenantInvitationMock,
  listTenantInvitationsMock,
  listTenantMembersMock,
} = vi.hoisted(() => ({
  createTenantInvitationMock: vi.fn(),
  listTenantInvitationsMock: vi.fn(),
  listTenantMembersMock: vi.fn(),
}));

vi.mock("@/lib/tenant/invitations", () => ({
  createTenantInvitation: createTenantInvitationMock,
  listTenantInvitations: listTenantInvitationsMock,
  listTenantMembers: listTenantMembersMock,
}));

import {
  ensureAcceleratorMentorWorkspaceAccess,
  loadAcceleratorMentorWorkspaceAccessSummaries,
} from "@/lib/accelerator/mentors/access";

describe("accelerator mentor workspace access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("classifies mentor registry access state from assignments, members, and pending invites", async () => {
    listTenantMembersMock.mockResolvedValue([
      {
        tenantId: "tenant-1",
        userId: "user-1",
        role: "viewer",
        invitedBy: null,
        joinedAt: "2026-05-11T00:00:00.000Z",
        createdAt: "2026-05-11T00:00:00.000Z",
        updatedAt: "2026-05-11T00:00:00.000Z",
        email: "mentor-active@example.com",
        fullName: "Active Mentor",
      },
    ]);
    listTenantInvitationsMock.mockResolvedValue([
      {
        id: "inv-1",
        tenantId: "tenant-1",
        email: "mentor-pending@example.com",
        role: "viewer",
        status: "pending",
        expiresAt: "2099-01-01T00:00:00.000Z",
        invitedBy: "owner-1",
        acceptedAt: null,
        acceptedBy: null,
        revokedAt: null,
        revokedBy: null,
        metadata: {},
        createdAt: "2026-05-11T00:00:00.000Z",
        updatedAt: "2026-05-11T00:00:00.000Z",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            { id: "portal-1", slug: "atlas-health", tenant_id: "tenant-1" },
            { id: "portal-2", slug: "nova-labs", tenant_id: "tenant-1" },
            { id: "portal-3", slug: "sora-care", tenant_id: "tenant-1" },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const summaries = await loadAcceleratorMentorWorkspaceAccessSummaries({
      db: db as never,
      tenantId: "tenant-1",
      registry: {
        mentors: [
          {
            id: "mentor-active",
            tenantId: "tenant-1",
            name: "Active Mentor",
            headline: null,
            email: "mentor-active@example.com",
            linkedinUrl: null,
            industries: [],
            expertise: [],
            strengths: [],
            topics: [],
            compatibleStages: [],
            availability: "available",
            capacity: null,
            notes: null,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
          {
            id: "mentor-pending",
            tenantId: "tenant-1",
            name: "Pending Mentor",
            headline: null,
            email: "mentor-pending@example.com",
            linkedinUrl: null,
            industries: [],
            expertise: [],
            strengths: [],
            topics: [],
            compatibleStages: [],
            availability: "limited",
            capacity: null,
            notes: null,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
          {
            id: "mentor-needs-email",
            tenantId: "tenant-1",
            name: "Needs Email",
            headline: null,
            email: null,
            linkedinUrl: null,
            industries: [],
            expertise: [],
            strengths: [],
            topics: [],
            compatibleStages: [],
            availability: "available",
            capacity: null,
            notes: null,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
          {
            id: "mentor-unassigned",
            tenantId: "tenant-1",
            name: "Registry Only",
            headline: null,
            email: "mentor-unassigned@example.com",
            linkedinUrl: null,
            industries: [],
            expertise: [],
            strengths: [],
            topics: [],
            compatibleStages: [],
            availability: "available",
            capacity: null,
            notes: null,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
        assignments: [
          {
            id: "assign-1",
            tenantId: "tenant-1",
            mentorId: "mentor-active",
            portalId: "portal-1",
            notes: null,
            assignedBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
          {
            id: "assign-2",
            tenantId: "tenant-1",
            mentorId: "mentor-pending",
            portalId: "portal-2",
            notes: null,
            assignedBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
          {
            id: "assign-3",
            tenantId: "tenant-1",
            mentorId: "mentor-needs-email",
            portalId: "portal-3",
            notes: null,
            assignedBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
      },
    });

    expect(summaries).toEqual(expect.arrayContaining([
      expect.objectContaining({
        mentorId: "mentor-active",
        assignedPortalSlugs: ["atlas-health"],
        status: "active",
      }),
      expect.objectContaining({
        mentorId: "mentor-pending",
        assignedPortalSlugs: ["nova-labs"],
        pendingInvitationId: "inv-1",
        status: "invite_pending",
      }),
      expect.objectContaining({
        mentorId: "mentor-needs-email",
        assignedPortalSlugs: ["sora-care"],
        status: "email_required",
      }),
      expect.objectContaining({
        mentorId: "mentor-unassigned",
        assignedPortalSlugs: [],
        status: "registry_only",
      }),
    ]));
  });

  it("creates a viewer invitation the first time an assigned mentor needs scoped workspace access", async () => {
    listTenantMembersMock.mockResolvedValue([]);
    listTenantInvitationsMock.mockResolvedValue([]);
    createTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-mentor-1",
      },
      tokenIssued: "token-123",
      emailDelivery: { success: true },
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            { id: "portal-1", slug: "atlas-health", tenant_id: "tenant-1" },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const access = await ensureAcceleratorMentorWorkspaceAccess({
      db: db as never,
      tenantId: "tenant-1",
      tenantName: "BFN UofT",
      acceptUrlBase: "https://bfn-uoft.coarray.com",
      invitedByUserId: "owner-1",
      inviterEmail: "owner@example.com",
      mentor: {
        id: "mentor-1",
        email: "mentor-new@example.com",
      },
      registry: {
        mentors: [
          {
            id: "mentor-1",
            tenantId: "tenant-1",
            name: "New Mentor",
            headline: null,
            email: "mentor-new@example.com",
            linkedinUrl: null,
            industries: [],
            expertise: [],
            strengths: [],
            topics: [],
            compatibleStages: [],
            availability: "available",
            capacity: null,
            notes: null,
            createdBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
        assignments: [
          {
            id: "assign-1",
            tenantId: "tenant-1",
            mentorId: "mentor-1",
            portalId: "portal-1",
            notes: null,
            assignedBy: null,
            updatedBy: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
      },
    });

    expect(createTenantInvitationMock).toHaveBeenCalledWith(db, expect.objectContaining({
      email: "mentor-new@example.com",
      role: "viewer",
      metadata: expect.objectContaining({
        mentor_id: "mentor-1",
        portal_ids: ["portal-1"],
        portal_slugs: ["atlas-health"],
        source: "accelerator_mentor_assignment",
      }),
    }));
    expect(access).toEqual(expect.objectContaining({
      mentorId: "mentor-1",
      pendingInvitationId: "inv-mentor-1",
      status: "invite_pending",
    }));
  });
});
