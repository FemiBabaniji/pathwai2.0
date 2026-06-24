import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildExplicitBfnAcceleratorProductConfig } from "@/lib/accelerator/productization/bfn-tenant-config";

const {
  createClientMock,
  getTenantCrudDbMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadAcceleratorFleetWorkspaceDataMock,
  loadAcceleratorQuestionnaireWorkspaceMock,
  loadAcceleratorTenantProductConfigMock,
  loadFounderPortalEditingSessionMock,
  loadOperatorWorkspaceSnapshotMock,
  loadTenantVerticalMock,
  requireTenantSlugPageRoleMock,
  resolveTenantMembershipMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadAcceleratorFleetWorkspaceDataMock: vi.fn(),
  loadAcceleratorQuestionnaireWorkspaceMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  loadOperatorWorkspaceSnapshotMock: vi.fn(),
  loadTenantVerticalMock: vi.fn(),
  requireTenantSlugPageRoleMock: vi.fn(),
  resolveTenantMembershipMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

vi.mock("@/app/intake/founder/page", () => ({
  FounderIntakePageContent: () => null,
}));

vi.mock("@/components/accelerator/network/BfnNetworkDirectory", () => ({
  BfnNetworkDirectory: () => null,
}));

vi.mock("@/components/dashboard/Sidebar", () => ({
  Sidebar: () => null,
}));

vi.mock("@/components/dashboard/accelerator/fleet-workspace/AcceleratorFleetWorkspace", () => ({
  AcceleratorFleetWorkspace: () => null,
}));

vi.mock("@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace", () => ({
  AcceleratorQuestionnairesWorkspace: () => null,
}));

vi.mock("@/components/dashboard/accelerator/operator-workspace", () => ({
  AcceleratorOperatorWorkspace: () => null,
}));

vi.mock("@/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter", () => ({
  AcceleratorRolloutControlCenter: () => null,
}));

vi.mock("@/lib/accelerator/fleet-workspace/load", () => ({
  loadAcceleratorFleetWorkspaceData: loadAcceleratorFleetWorkspaceDataMock,
}));

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  readAcceleratorAdminSettings: vi.fn(() => ({
    branding: {
      aiHighlightColor: null,
    },
  })),
}));

vi.mock("@/lib/accelerator/questionnaire-workspace", () => ({
  loadAcceleratorQuestionnaireWorkspace: loadAcceleratorQuestionnaireWorkspaceMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/load", () => ({
  loadOperatorWorkspaceSnapshot: loadOperatorWorkspaceSnapshotMock,
}));

vi.mock("@/lib/accelerator/template-assistant/service", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantSlugPageRole: requireTenantSlugPageRoleMock,
  resolveTenantMembership: resolveTenantMembershipMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/accelerator/productization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/accelerator/productization")>();
  return {
    ...actual,
    loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  };
});

import {
  BFN_CAMPAIGN_WRITE_ROLES,
  BFN_DASHBOARD_READ_ROLES,
  resolveBfnDirectoryAccess,
} from "@/lib/accelerator/bfn/access";
import {
  renderBfnCampaignsPage,
  renderBfnDashboardPage,
  renderBfnFleetPage,
  renderBfnQuestionnairesPage,
  renderBfnRolloutPage,
} from "@/lib/accelerator/bfn/pages";

const READ_ROLES = ["owner", "admin", "editor", "viewer"] as const;
const CAMPAIGN_ROLES = ["owner", "admin", "editor"] as const;

type TestRole = (typeof READ_ROLES)[number];

const TEST_TENANT = {
  id: "tenant-bfn",
  slug: "bfn-uoft",
  name: "BFN UofT",
  ownerUserId: "owner-1",
  status: "active",
  hostname: "bfn-uoft.coarray.test",
  domainKind: "subdomain",
  isPrimary: true,
};

const TEST_USER = {
  id: "user-1",
  email: "member@example.com",
} as User;

function createTenantCrudDb() {
  return {
    from(table: string) {
      if (table !== "tenants") {
        throw new Error(`Unexpected table access in test: ${table}`);
      }

      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        async maybeSingle() {
          return {
            data: {
              id: TEST_TENANT.id,
              name: TEST_TENANT.name,
              settings: {},
              metadata: {
                accelerator: {
                  product: buildExplicitBfnAcceleratorProductConfig({
                    brandName: TEST_TENANT.name,
                  }),
                },
              },
            },
            error: null,
          };
        },
      };
    },
  };
}

let currentTenantRole: TestRole | null = null;

describe("BFN helper page auth", () => {
  beforeEach(() => {
    currentTenantRole = null;

    createClientMock.mockReset();
    getTenantCrudDbMock.mockReset();
    loadAcceleratorAdminSettingsForTenantMock.mockReset();
    loadAcceleratorFleetWorkspaceDataMock.mockReset();
    loadAcceleratorQuestionnaireWorkspaceMock.mockReset();
    loadAcceleratorTenantProductConfigMock.mockReset();
    loadFounderPortalEditingSessionMock.mockReset();
    loadOperatorWorkspaceSnapshotMock.mockReset();
    loadTenantVerticalMock.mockReset();
    requireTenantSlugPageRoleMock.mockReset();
    resolveTenantMembershipMock.mockReset();

    getTenantCrudDbMock.mockReturnValue(createTenantCrudDb() as never);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      branding: {
        aiHighlightColor: null,
      },
    });
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      reviewTasks: [],
      campaignStudio: {
        presets: [],
      },
      records: [],
      mentorAssignments: [],
    } as never);
    loadAcceleratorFleetWorkspaceDataMock.mockResolvedValue({} as never);
    loadAcceleratorQuestionnaireWorkspaceMock.mockResolvedValue({
      templates: [],
    });
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      presetKey: "bfn_networking",
    });

    requireTenantSlugPageRoleMock.mockImplementation(async (_tenantSlug, allowedRoles) => {
      if (!currentTenantRole || !allowedRoles.includes(currentTenantRole)) {
        throw new Error("ACCESS_DENIED");
      }

      return {
        user: TEST_USER,
        supabase: {} as never,
        tenant: TEST_TENANT,
        tenantRole: currentTenantRole,
        isPlatformAdmin: currentTenantRole === "owner",
      };
    });
  });

  it("exposes the expected BFN role sets", () => {
    expect(BFN_DASHBOARD_READ_ROLES).toEqual(READ_ROLES);
    expect(BFN_CAMPAIGN_WRITE_ROLES).toEqual(CAMPAIGN_ROLES);
  });

  it.each(READ_ROLES)("allows %s to render the BFN dashboard page", async (role) => {
    currentTenantRole = role;

    await expect(renderBfnDashboardPage()).resolves.toBeTruthy();

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_DASHBOARD_READ_ROLES,
      { nextPath: "/bfn-uoft/dashboard" },
    );
  });

  it.each(READ_ROLES)("allows %s to render the BFN fleet page", async (role) => {
    currentTenantRole = role;

    await expect(renderBfnFleetPage()).resolves.toBeTruthy();

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_DASHBOARD_READ_ROLES,
      { nextPath: "/bfn-uoft/dashboard/fleet" },
    );
  });

  it.each(CAMPAIGN_ROLES)("allows %s to render the BFN campaigns page", async (role) => {
    currentTenantRole = role;

    await expect(renderBfnCampaignsPage()).resolves.toBeTruthy();

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_CAMPAIGN_WRITE_ROLES,
      { nextPath: "/bfn-uoft/dashboard/campaigns" },
    );
  });

  it.each(CAMPAIGN_ROLES)("allows %s to render the BFN questionnaires page", async (role) => {
    currentTenantRole = role;

    await expect(renderBfnQuestionnairesPage()).resolves.toBeTruthy();

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_CAMPAIGN_WRITE_ROLES,
      { nextPath: "/bfn-uoft/dashboard/questionnaires" },
    );
  });

  it.each(READ_ROLES)("allows %s to render the BFN rollout page", async (role) => {
    currentTenantRole = role;

    await expect(renderBfnRolloutPage()).resolves.toBeTruthy();

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_DASHBOARD_READ_ROLES,
      { nextPath: "/bfn-uoft/dashboard/rollout" },
    );
  });

  it("denies viewers from the BFN campaigns page", async () => {
    currentTenantRole = "viewer";

    await expect(renderBfnCampaignsPage()).rejects.toThrow("ACCESS_DENIED");

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_CAMPAIGN_WRITE_ROLES,
      { nextPath: "/bfn-uoft/dashboard/campaigns" },
    );
  });

  it("denies viewers from the BFN questionnaires page", async () => {
    currentTenantRole = "viewer";

    await expect(renderBfnQuestionnairesPage()).rejects.toThrow("ACCESS_DENIED");

    expect(requireTenantSlugPageRoleMock).toHaveBeenCalledWith(
      "bfn-uoft",
      BFN_CAMPAIGN_WRITE_ROLES,
      { nextPath: "/bfn-uoft/dashboard/questionnaires" },
    );
  });

  it.each(READ_ROLES)("allows %s to access the BFN directory as a member", async (role) => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: role,
      isPlatformAdmin: role === "owner",
    });

    const result = await resolveBfnDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      user: TEST_USER,
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "member",
      tenantRole: role,
    });
    expect(loadFounderPortalEditingSessionMock).not.toHaveBeenCalled();
  });

  it("denies a signed-in non-member from the BFN directory", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);

    const result = await resolveBfnDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      user: TEST_USER,
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "You do not have permission to view this BFN directory.",
    });
  });
});
