import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createClientMock,
  getTenantCrudDbMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadAcceleratorTenantProductConfigMock,
  loadTenantVerticalMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  loadTenantVerticalMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/tenant/load-tenant-vertical", () => ({
  loadTenantVertical: loadTenantVerticalMock,
}));

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");

  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

vi.mock("@/lib/accelerator/productization", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/productization")>("@/lib/accelerator/productization");

  return {
    ...actual,
    loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  };
});

vi.mock("@/lib/accelerator/productization/tenant-product-config-load", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

describe("accelerator workspace context", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTenantCrudDbMock.mockReturnValue({} as never);
    loadTenantVerticalMock.mockResolvedValue("accelerator");
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      branding: {
        aiHighlightColor: "#0F8A5F",
      },
    });
    loadAcceleratorTenantProductConfigMock.mockResolvedValue({
      brandName: "BFN Incubator",
      enabledPages: ["directory", "campaigns", "questionnaires", "requests", "results", "ask", "rollout", "settings"],
      presetKey: "bfn_networking",
      terminologyProfileKey: null,
      themePresetKey: null,
    });
  });

  it("builds a single workspace context with shell, settings, and ui metadata", async () => {
    const { loadAcceleratorWorkspaceContextFromContext } = await import("@/lib/accelerator/workspace-context");
    const workspace = await loadAcceleratorWorkspaceContextFromContext({
      tenant: {
        id: "tenant-1",
        name: "BFN Incubator",
        slug: "bfn-uoft",
      } as never,
      tenantRole: "admin",
      user: {
        email: "operator@example.com",
        user_metadata: {
          full_name: "Operator One",
        },
      } as never,
    });

    expect(loadTenantVerticalMock).toHaveBeenCalledWith({}, "tenant-1");
    expect(loadAcceleratorAdminSettingsForTenantMock).toHaveBeenCalledWith({
      db: {},
      tenantId: "tenant-1",
      tenantName: "BFN Incubator",
    });
    expect(loadAcceleratorTenantProductConfigMock).toHaveBeenCalledWith({
      db: {},
      tenantId: "tenant-1",
    });
    expect(workspace.settings.branding.aiHighlightColor).toBe("#0F8A5F");
    expect(workspace.aiHighlightColor).toBe("#0F8A5F");
    expect(workspace.uiConfig.workspaceLabel).toBe("BFN Incubator");
    expect(workspace.shell).toMatchObject({
      askHref: "/bfn-uoft/dashboard/ask",
      campaignsHref: "/bfn-uoft/dashboard/campaigns",
      directoryHref: "/bfn-uoft/directory",
      questionnairesHref: "/bfn-uoft/dashboard/questionnaires",
      requestsHref: "/bfn-uoft/dashboard/requests",
      resultsHref: "/bfn-uoft/dashboard/results",
      sessionUserEmail: "operator@example.com",
      sessionUserName: "Operator One",
      settingsHref: "/bfn-uoft/dashboard/settings",
      tenantName: "BFN Incubator",
      tenantSlug: "bfn-uoft",
    });
  });

  it("falls back to the resolved product-config highlight when admin settings do not override it", async () => {
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValueOnce({
      branding: {
        aiHighlightColor: null,
      },
    });
    loadAcceleratorTenantProductConfigMock.mockResolvedValueOnce({
      brandName: "Custom Network",
      defaultAiHighlightColor: "#1C7C54",
      enabledPages: ["directory", "settings"],
      presetKey: "generic_accelerator",
      terminologyProfileKey: null,
      themePresetKey: "generic_founder_portfolio",
    });

    const { loadAcceleratorWorkspaceContextFromContext } = await import("@/lib/accelerator/workspace-context");
    const workspace = await loadAcceleratorWorkspaceContextFromContext({
      tenant: {
        id: "tenant-2",
        name: "Custom Network",
        slug: "custom-network",
      } as never,
      tenantRole: "admin",
      user: null,
    });

    expect(workspace.settings.branding.aiHighlightColor).toBeNull();
    expect(workspace.aiHighlightColor).toBe("#1C7C54");
  });

  it("reuses a seeded workspace without reloading tenant context loaders", async () => {
    const { requirePageAcceleratorWorkspaceContext } = await import("@/lib/accelerator/workspace-context");
    const seededWorkspace = {
      tenant: {
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
    } as never;

    const workspace = await requirePageAcceleratorWorkspaceContext({
      access: "campaign",
      acceleratorWorkspace: Promise.resolve(seededWorkspace),
      tenantSlug: "bfn-uoft",
      nextPath: "/bfn-uoft/dashboard/campaigns",
    });

    expect(workspace).toBe(seededWorkspace);
    expect(loadTenantVerticalMock).not.toHaveBeenCalled();
    expect(loadAcceleratorAdminSettingsForTenantMock).not.toHaveBeenCalled();
    expect(loadAcceleratorTenantProductConfigMock).not.toHaveBeenCalled();
  });

  it("accepts a seeded accelerator workspace for route-group pages without reloading tenant context loaders", async () => {
    const { requireSeededAcceleratorWorkspaceContext } = await import("@/lib/accelerator/workspace-context");
    const seededWorkspace = {
      tenant: {
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
    } as never;

    const workspace = await requireSeededAcceleratorWorkspaceContext({
      access: "campaign",
      acceleratorWorkspace: Promise.resolve(seededWorkspace),
      tenantSlug: "bfn-uoft",
    });

    expect(workspace).toBe(seededWorkspace);
    expect(loadTenantVerticalMock).not.toHaveBeenCalled();
    expect(loadAcceleratorAdminSettingsForTenantMock).not.toHaveBeenCalled();
    expect(loadAcceleratorTenantProductConfigMock).not.toHaveBeenCalled();
  });
});
