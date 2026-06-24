import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE } from "@/lib/accelerator/mentors/portal-requests";

const {
  createClientMock,
  getDemoAdminClientMock,
  loadFounderPortalEditingSessionMock,
  loadTenantMentorRegistryMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadTenantMentorRegistryMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/mentors", () => ({
  loadTenantMentorRegistry: loadTenantMentorRegistryMock,
}));

function createMentorRouteDbMock(args?: {
  requestRows?: Array<Record<string, unknown>>;
  insertEventId?: string;
}) {
  const requestRows = args?.requestRows ?? [];
  const eventsQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({
      data: requestRows,
      error: null,
    }),
  };

  return {
    from: vi.fn((table: string) => {
      if (table === "engagement_events") {
        return eventsQuery;
      }

      throw new Error(`Unexpected table access: ${table}`);
    }),
    rpc: vi.fn().mockResolvedValue({
      data: args?.insertEventId ?? "event-inserted-1",
      error: null,
    }),
  };
}

describe("portal assigned mentors route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "founder@example.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        reason: null,
        profile: {
          founderName: "Alicia Stone",
          startupName: "Atlas Health",
        },
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Atlas Health",
          },
        },
      },
    });
    loadTenantMentorRegistryMock.mockResolvedValue({
      mentors: [
        {
          id: "mentor-1",
          name: "Avery Chen",
          headline: "Operator mentor",
          linkedinUrl: "https://linkedin.com/in/avery",
          industries: ["Healthtech"],
          expertise: ["Enterprise sales"],
          strengths: ["Pricing"],
          topics: ["Pilots", "Revenue"],
          availability: "available",
          notes: "Strong on GTM transitions.",
        },
        {
          id: "mentor-2",
          name: "Jordan Singh",
          headline: "Platform advisor",
          linkedinUrl: null,
          industries: ["AI"],
          expertise: ["Hiring"],
          strengths: ["Recruiting"],
          topics: ["Team building"],
          availability: "limited",
          notes: null,
        },
      ],
      assignments: [
        {
          id: "assignment-1",
          mentorId: "mentor-1",
          portalId: "portal-1",
        },
        {
          id: "assignment-2",
          mentorId: "mentor-2",
          portalId: "portal-2",
        },
      ],
    });
  });

  it("returns only mentors assigned to the founder portal and prior mentor requests", async () => {
    const db = createMentorRouteDbMock({
      requestRows: [
        {
          id: "event-1",
          payload: {
            mentorId: "mentor-1",
            mentorName: "Avery Chen",
            topic: "Pricing for enterprise pilots",
            message: "Need help deciding how to package pilot scopes.",
            founderName: "Alicia Stone",
            startupName: "Atlas Health",
          },
          created_at: "2026-05-05T01:10:00.000Z",
        },
      ],
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { GET } = await import("@/app/api/t/portal/[slug]/mentors/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/atlas/mentors?token=share-123"),
      { params: Promise.resolve({ slug: "atlas" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      assignedMentors: [
        {
          mentorId: "mentor-1",
          name: "Avery Chen",
          headline: "Operator mentor",
          linkedinUrl: "https://linkedin.com/in/avery",
          industries: ["Healthtech"],
          expertise: ["Enterprise sales"],
          strengths: ["Pricing"],
          topics: ["Pilots", "Revenue"],
          availability: "available",
          notes: "Strong on GTM transitions.",
        },
      ],
      requests: [
        {
          id: "event-1",
          mentorId: "mentor-1",
          mentorName: "Avery Chen",
          topic: "Pricing for enterprise pilots",
          message: "Need help deciding how to package pilot scopes.",
          status: "requested",
          createdAt: "2026-05-05T01:10:00.000Z",
          founderName: "Alicia Stone",
          startupName: "Atlas Health",
        },
      ],
    });
    expect(loadFounderPortalEditingSessionMock).toHaveBeenCalledWith(expect.objectContaining({
      slug: "atlas",
      token: "share-123",
    }));
  });

  it("records a mentor request against the current portal", async () => {
    const db = createMentorRouteDbMock({
      insertEventId: "event-request-1",
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/t/portal/[slug]/mentors/route");
    const response = await POST(
      new NextRequest("http://localhost/api/t/portal/atlas/mentors", {
        method: "POST",
        body: JSON.stringify({
          mentorId: "mentor-1",
          topic: "Pricing for enterprise pilots",
          message: "Need help deciding how to package pilot scopes for hospital buyers.",
          token: "share-123",
        }),
      }),
      { params: Promise.resolve({ slug: "atlas" }) },
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      request: {
        id: "event-request-1",
        mentorId: "mentor-1",
        mentorName: "Avery Chen",
        topic: "Pricing for enterprise pilots",
        message: "Need help deciding how to package pilot scopes for hospital buyers.",
        status: "requested",
        founderName: "Alicia Stone",
        startupName: "Atlas Health",
      },
    });
    expect(db.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-1",
      p_event_type: FOUNDER_ASSIGNED_MENTOR_REQUEST_EVENT_TYPE,
      p_actor_id: "user-1",
      p_actor_type: "user",
      p_payload: expect.objectContaining({
        mentorId: "mentor-1",
        mentorName: "Avery Chen",
        topic: "Pricing for enterprise pilots",
        founderName: "Alicia Stone",
        startupName: "Atlas Health",
      }),
    }));
  });
});
