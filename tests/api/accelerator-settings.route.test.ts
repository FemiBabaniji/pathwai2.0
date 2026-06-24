import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  getDemoAdminClientMock,
  loadOperatorWorkspaceSnapshotMock,
  requireTenantRequestRoleMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  loadOperatorWorkspaceSnapshotMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/load", () => ({
  loadOperatorWorkspaceSnapshot: loadOperatorWorkspaceSnapshotMock,
}));

describe("accelerator settings route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      records: [
        {
          portalId: "portal-atlas",
          portalSlug: "atlas-health",
          founderName: "Naomi Clarke",
          startupName: "Atlas Health",
          founderEmail: "naomi@example.com",
          status: "healthy",
          lastActivityAt: null,
          readinessScore: 88,
          readinessLabel: "Network-ready",
          attentionReasons: [],
          pendingProposalCount: 0,
        },
      ],
      founderDetails: [
        {
          portalId: "portal-atlas",
          portalSlug: "atlas-health",
          portalShareToken: null,
          founderName: "Naomi Clarke",
          founderEmail: "naomi@example.com",
          startupName: "Atlas Health",
          headline: null,
          stage: "MVP",
          founderLocation: null,
          founderBio: null,
          readinessScore: 88,
          readinessLabel: "Network-ready",
          record: {},
          attentionReasons: [],
          widgetHealth: [],
          latestActivity: [],
          proposals: [],
          recommendations: [],
          insights: [],
          matchEdges: [],
          mentorAssignments: [],
          mentorMatches: [],
        },
      ],
      mentors: [],
      mentorAssignments: [],
    });
  });

  function buildDb() {
    let tenantRow: {
      name: string;
      settings: Record<string, unknown>;
    } = {
      name: "BFN UofT",
      settings: {
        accelerator: {
          product: {
            presetKey: "bfn_networking",
            overrides: {
              shellPresetKey: "bfn_networking_shell",
              themePresetKey: "bfn_editorial",
              widgetSetKey: "bfn_founder_portfolio_v2",
            },
          },
        },
        acceleratorAdmin: {
          programName: "Black Founders Network",
          cohortLabel: "Spring 2026",
          reviewBeforePublish: true,
          automation: {
            autoAssignNewMembers: false,
          },
          onboarding: {
            compactIntakeCompletedAt: null,
          },
        },
      },
    };

    let onboardingProgress: {
      metadata: Record<string, unknown>;
    } = {
      metadata: {
        acceleratorAdminOnboardingDraft: {
          programName: "BFN UofT Accelerator",
          cohortLabel: "Summer 2026",
          reviewBeforePublish: false,
          autoAssignNewMembers: true,
        },
      },
    };

    const db = Object.assign(createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return { data: tenantRow, error: null };
      }

      if (state.table === "tenants" && state.action === "update") {
        const values = state.values as { settings?: Record<string, unknown> };
        tenantRow = {
          ...tenantRow,
          ...values,
        };
        return { data: tenantRow, error: null };
      }

      if (state.table === "tenant_onboarding_progress" && state.action === "update") {
        const values = state.values as { metadata?: Record<string, unknown> };
        onboardingProgress = {
          ...(onboardingProgress ?? {}),
          ...values,
        };
        return { data: onboardingProgress, error: null };
      }

      return { data: null, error: null };
    }, (state) => {
      if (state.fn === "tenant_onboarding_ensure_progress") {
        return { data: onboardingProgress, error: null };
      }
      return { data: null, error: null };
    }), {
      auth: {
        admin: {
          updateUserById: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } }, error: null }),
        },
      },
    });

    return { db, readTenantRow: () => tenantRow, readOnboardingProgress: () => onboardingProgress };
  }

  it("returns compact intake values merged from settings and drafts", { timeout: 30_000 }, async () => {
    const { db } = buildDb();

    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN UofT" },
        user: {
          id: "user-1",
          email: "naomi@example.com",
          user_metadata: {
            full_name: "Naomi Clarke",
            acceleratorAdminOnboardingDraft: {
              fullName: "Naomi C.",
              phone: "+1 416 555 0111",
            },
          },
        },
      },
    });

    const { GET } = await import("@/app/api/accelerator/settings/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/settings"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      intake: {
        email: "naomi@example.com",
        values: {
          fullName: "Naomi C.",
          phone: "+1 416 555 0111",
          programName: "BFN UofT Accelerator",
          cohortLabel: "Summer 2026",
          reviewBeforePublish: false,
          autoAssignNewMembers: true,
        },
      },
      setup: {
        founders: [
          expect.objectContaining({
            founderName: "Naomi Clarke",
            startupName: "Atlas Health",
            stage: "MVP",
            assignmentCount: 0,
          }),
        ],
        mentors: [],
        mentorAssignments: [],
      },
      settings: {
        programName: "Black Founders Network",
      },
    });
  });

  it("saves onboarding drafts without completing the cohort setup step", async () => {
    const { db, readOnboardingProgress } = buildDb();

    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN UofT" },
        user: {
          id: "user-1",
          email: "naomi@example.com",
          user_metadata: {},
        },
      },
    });

    const { PATCH } = await import("@/app/api/accelerator/settings/route");
    const response = await PATCH(new NextRequest("http://localhost/api/accelerator/settings", {
      method: "PATCH",
      body: JSON.stringify({
        onboardingIntakeDraft: {
          fullName: "Naomi Clarke",
          phone: "+1 416 555 0188",
          programName: "BFN UofT Accelerator",
          cohortLabel: "Fall 2026",
          reviewBeforePublish: true,
          autoAssignNewMembers: false,
        },
      }),
    }));

    expect(response.status).toBe(200);
    expect(readOnboardingProgress().metadata).toMatchObject({
      acceleratorAdminOnboardingDraft: {
        cohortLabel: "Fall 2026",
      },
    });
    expect(db.auth.admin.updateUserById).toHaveBeenCalledWith("user-1", expect.objectContaining({
      user_metadata: expect.objectContaining({
        acceleratorAdminOnboardingDraft: expect.objectContaining({
          fullName: "Naomi Clarke",
          phone: "+1 416 555 0188",
        }),
      }),
    }));
  });

  it("rejects invalid compact intake submissions", async () => {
    const { db } = buildDb();

    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN UofT" },
        user: {
          id: "user-1",
          email: "naomi@example.com",
          user_metadata: {},
        },
      },
    });

    const { PATCH } = await import("@/app/api/accelerator/settings/route");
    const response = await PATCH(new NextRequest("http://localhost/api/accelerator/settings", {
      method: "PATCH",
      body: JSON.stringify({
        onboardingIntake: {
          fullName: "",
          phone: "123",
          programName: "",
          cohortLabel: "",
          reviewBeforePublish: true,
          autoAssignNewMembers: false,
        },
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.any(String),
      errors: expect.objectContaining({
        fullName: expect.any(String),
        programName: expect.any(String),
      }),
    });
  });

  it("finalizes compact intake into accelerator settings and clears the draft", async () => {
    const { db, readOnboardingProgress, readTenantRow } = buildDb();

    getDemoAdminClientMock.mockReturnValue(db);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", name: "BFN UofT" },
        user: {
          id: "user-1",
          email: "naomi@example.com",
          user_metadata: {
            acceleratorAdminOnboardingDraft: {
              fullName: "Naomi Draft",
              phone: "+1 416 555 0111",
            },
          },
        },
      },
    });

    const { PATCH } = await import("@/app/api/accelerator/settings/route");
    const response = await PATCH(new NextRequest("http://localhost/api/accelerator/settings", {
      method: "PATCH",
      body: JSON.stringify({
        onboardingIntake: {
          fullName: "Naomi Clarke",
          phone: "+1 416 555 0188",
          programName: "BFN UofT Accelerator",
          cohortLabel: "Fall 2026",
          reviewBeforePublish: false,
          autoAssignNewMembers: true,
        },
      }),
    }));

    expect(response.status).toBe(200);
    expect(readTenantRow().settings).toMatchObject({
      accelerator: {
        product: {
          presetKey: "bfn_networking",
          overrides: {
            shellPresetKey: "accelerator_editorial_shell",
            themePresetKey: "accelerator_editorial",
            widgetSetKey: "accelerator_portfolio_editorial_v1",
          },
        },
      },
      acceleratorAdmin: {
        programName: "BFN UofT Accelerator",
        cohortLabel: "Fall 2026",
        reviewBeforePublish: false,
        automation: {
          autoAssignNewMembers: true,
        },
        onboarding: {
          compactIntakeCompletedAt: expect.any(String),
        },
      },
    });
    expect(readOnboardingProgress().metadata).toEqual({});
    expect(db.auth.admin.updateUserById).toHaveBeenCalledWith("user-1", expect.objectContaining({
      user_metadata: expect.objectContaining({
        full_name: "Naomi Clarke",
        phone: "+1 416 555 0188",
      }),
    }));
    expect(findQuery(db.queries, "tenants", "update")).toBeTruthy();
  });

  it("returns the auth failure response unchanged", async () => {
    requireTenantRequestRoleMock.mockResolvedValue({
      success: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    });

    const { GET } = await import("@/app/api/accelerator/settings/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/settings"));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: "Forbidden",
    });
  });
});
