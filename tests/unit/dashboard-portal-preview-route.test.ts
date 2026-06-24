import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import { createSupabaseMock } from "../helpers/supabase";

const {
  createClientMock,
  getTenantCrudDbMock,
  loadAcceleratorTemplateForTenantMock,
  loadAcceleratorTemplateVersionByIdMock,
  requireAcceleratorReadPageRoleMock,
  buildOperatorCaseFileByEngagementIdMock,
  loadOperatorWorkspaceSnapshotMock,
  loadImmigrationWorkspacePublicSnapshotMock,
  loadImmigrationOperatorWorkspaceSnapshotMock,
  loadHospitalityPortalInstanceByEngagementIdMock,
  mapHospitalityPortalInstanceRowMock,
} = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadAcceleratorTemplateForTenantMock: vi.fn(),
  loadAcceleratorTemplateVersionByIdMock: vi.fn(),
  requireAcceleratorReadPageRoleMock: vi.fn(),
  buildOperatorCaseFileByEngagementIdMock: vi.fn(),
  loadOperatorWorkspaceSnapshotMock: vi.fn(),
  loadImmigrationWorkspacePublicSnapshotMock: vi.fn(),
  loadImmigrationOperatorWorkspaceSnapshotMock: vi.fn(),
  loadHospitalityPortalInstanceByEngagementIdMock: vi.fn(),
  mapHospitalityPortalInstanceRowMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("next/link", () => {
  return {
    default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
      React.createElement("a", { href, ...props }, children)
    ),
  };
});

vi.mock("@/components/accelerator/StartupPortfolioCanvas", () => ({
  StartupPortfolioCanvas: ({ template }: { template: { name: string } }) => (
    createElement("div", { "data-testid": "startup-portfolio-canvas" }, `startup:${template.name}`)
  ),
}));

vi.mock("@/components/portal/immigration/ImmigrationWorkspaceCanvas", () => ({
  ImmigrationWorkspaceCanvas: ({ snapshot }: { snapshot: { workspace: { matter: { displayName: string } } } }) => (
    createElement("div", { "data-testid": "immigration-workspace-canvas" }, `immigration:${snapshot.workspace.matter.displayName}`)
  ),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  FounderPortalEditingProvider: ({
    children,
    slug,
    runtimeFamily,
  }: {
    children: React.ReactNode;
    slug?: string | null;
    runtimeFamily?: string | null;
  }) => createElement(
    "div",
    { "data-testid": "founder-portal-editing-provider" },
    `editing-provider:${runtimeFamily ?? "none"}:${slug ?? "none"}`,
    children,
  ),
}));

vi.mock("@/components/portal-system/PortalWorkspaceShell", () => ({
  PortalWorkspaceShell: ({
    children,
    tenantName,
    tenantSlug,
    mobileTitle,
  }: {
    children: React.ReactNode;
    tenantName: string;
    tenantSlug: string;
    mobileTitle?: string;
  }) => createElement(
    "div",
    { "data-testid": "portal-workspace-shell" },
    `shell:${tenantSlug}:${tenantName}:${mobileTitle ?? "Workspace"}`,
    children,
  ),
}));

vi.mock("@/components/dashboard/accelerator/operator-workspace", () => ({
  AcceleratorOperatorWorkspace: ({
    initialPortalId,
    previewActionLabel,
    previewHrefMode,
    previewHrefState,
    snapshot,
  }: {
    initialPortalId: string | null;
    previewActionLabel: string;
    previewHrefMode?: string;
    previewHrefState?: string;
    snapshot: { tenantSlug: string };
  }) => createElement(
    "div",
    { "data-testid": "accelerator-operator-workspace" },
    `workspace:${snapshot.tenantSlug}:${initialPortalId ?? "none"}:${previewActionLabel}:${previewHrefMode ?? "operator"}:${previewHrefState ?? "draft"}`,
  ),
}));

vi.mock("@/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspace", () => ({
  ImmigrationOperatorWorkspace: ({
    initialPortalId,
    previewActionLabel,
    snapshot,
  }: {
    initialPortalId?: string | null;
    previewActionLabel?: string | null;
    snapshot: { tenantId: string };
  }) => createElement(
    "div",
    { "data-testid": "immigration-operator-workspace" },
    `immigration-operator:${snapshot.tenantId}:${initialPortalId ?? "none"}:${previewActionLabel ?? "none"}`,
  ),
}));

vi.mock("@/components/dashboard/hospitality/HospitalityPortalCanvas", () => ({
  HospitalityPortalCanvas: () => createElement("div", { "data-testid": "hospitality-portal-canvas" }, "hospitality-canvas"),
}));

vi.mock("@/components/dashboard/hospitality/OperatorWorkspace", () => ({
  OperatorWorkspace: () => createElement("div", { "data-testid": "hospitality-operator-workspace" }, "hospitality-workspace"),
}));

vi.mock("@/components/dashboard/portal-controls/PortalControlsPanel", () => ({
  PortalControlsPanel: () => createElement("div", { "data-testid": "portal-controls-panel" }, "controls-panel"),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/control-room/build-operator-case-file", () => ({
  buildOperatorCaseFileByEngagementId: buildOperatorCaseFileByEngagementIdMock,
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorReadPageRole: requireAcceleratorReadPageRoleMock,
}));

vi.mock("@/lib/accelerator/operator-workspace/load", () => ({
  loadOperatorWorkspaceSnapshot: loadOperatorWorkspaceSnapshotMock,
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  loadImmigrationWorkspacePublicSnapshot: loadImmigrationWorkspacePublicSnapshotMock,
  loadImmigrationOperatorWorkspaceSnapshot: loadImmigrationOperatorWorkspaceSnapshotMock,
}));

vi.mock("@/lib/accelerator/repositories/template-repository", () => ({
  loadAcceleratorTemplateForTenant: loadAcceleratorTemplateForTenantMock,
  loadAcceleratorTemplateVersionById: loadAcceleratorTemplateVersionByIdMock,
}));

vi.mock("@/lib/hospitality/repositories/portal-instance-repository", () => ({
  loadHospitalityPortalInstanceByEngagementId: loadHospitalityPortalInstanceByEngagementIdMock,
  mapHospitalityPortalInstanceRow: mapHospitalityPortalInstanceRowMock,
}));

function buildAcceleratorPortalState(runtimeFamily: "accelerator" | "immigration" = "accelerator") {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = buildBfnSamplePortalDataPack();
  const presentation = buildBfnSamplePortalPresentation(template, dataPack);

  return {
    runtimeFamily,
    publishedAt: "2026-05-10T12:00:00.000Z",
    vertical: "accelerator" as const,
    template: {
      id: template.templateId,
      versionId: template.versionId,
      slug: template.slug,
      ref: template.ref,
      name: template.name,
      summary: template.summary,
      version: template.version,
      sections: template.draft.sections,
      theme: template.draft.theme,
      widgetFamily: template.draft.widgetFamily,
      labels: template.draft.labels,
    },
    acceleratorDataPack: dataPack,
    acceleratorPresentation: presentation,
    portfolioState: null,
  };
}

function buildImmigrationWorkspacePortalState() {
  return {
    runtimeFamily: "immigration" as const,
    vertical: "immigration_workspace" as const,
    snapshotKind: "immigration_workspace_v2" as const,
    workspaceVersion: 2 as const,
    publishedAt: "2026-05-10T12:00:00.000Z",
    claimEmail: "client@example.com",
    portalSummary: {
      portalName: "Global Bridge Immigration Workspace",
      clientName: "Sora Health",
      ownerName: "Naomi Clarke",
    },
    template: {
      tenantId: "tenant-1",
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Immigration Workspace",
      summary: null,
      version: 1,
      draft: {
        vertical: "accelerator",
        sections: [],
        theme: {},
        widgetFamily: {},
      },
      productConfig: null,
    },
  };
}

function buildPreviewSupabase(args?: {
  engagement?:
    | Record<string, unknown>
    | null;
  tenant?:
    | Record<string, unknown>
    | null;
  founderRuntimeFamily?: "accelerator" | "immigration";
}) {
  const founderRuntimeFamily = args?.founderRuntimeFamily ?? "accelerator";
  const founderPublishedRuntime = buildAcceleratorPortalState(founderRuntimeFamily);
  return createSupabaseMock((state) => {
    if (state.table === "engagements" && state.action === "select") {
      if (args?.engagement === null) {
        return {
          data: null,
          error: { message: "Not found" },
        };
      }

      return {
        data: {
          id: "eng-accelerator-1",
          tenant_id: "tenant-1",
          slug: "sora-health",
          name: "Sora Health",
          phase: "intake",
          updated_at: "2026-05-10T12:00:00.000Z",
          share_token: "share-123",
          share_token_expires_at: null,
          share_token_revoked_at: null,
          client_id: "client-1",
          owner_id: "user-1",
          value: null,
          currency: null,
          published_runtime_family: founderRuntimeFamily,
          published_runtime_json: founderPublishedRuntime,
          published_runtime_updated_at: "2026-05-10T12:00:00.000Z",
          ...(args?.engagement ?? {}),
        },
        error: null,
      };
    }

    if (state.table === "clients" && state.action === "select") {
      return {
        data: {
          id: "client-1",
          name: "Sora Health",
          logo_url: null,
        },
        error: null,
      };
    }

    if (state.table === "workspace_settings" && state.action === "select") {
      return {
        data: {
          full_name: "Naomi Clarke",
          company: "BFN Incubator",
          portal_template: null,
          portal_brand_name: null,
          portal_accent_color: null,
          portal_blueprint: null,
          billing_status: "active",
        },
        error: null,
      };
    }

    if (state.table === "tenants" && state.action === "select") {
      if (args?.tenant === null) {
        return {
          data: null,
          error: null,
        };
      }

      return {
        data: {
          id: "tenant-1",
          slug: "bfn-uoft",
          name: "BFN Incubator UofT",
          metadata: {
            provisioningType: "accelerator",
            vertical: "accelerator",
          },
          settings: {},
          ...(args?.tenant ?? {}),
        },
        error: null,
      };
    }

    return { data: null, error: null };
  });
}

async function renderPreviewRoute(searchParams?: Record<string, string | undefined>) {
  const { default: PortalPreviewPage } = await import("@/app/dashboard/portal-preview/[engagementId]/page");
  const element = await PortalPreviewPage({
    params: Promise.resolve({ engagementId: "eng-accelerator-1" }),
    searchParams: Promise.resolve(searchParams ?? {}),
  });
  return renderToStaticMarkup(element);
}

describe("dashboard portal preview route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    createClientMock.mockResolvedValue(buildPreviewSupabase());
    getTenantCrudDbMock.mockReturnValue(buildPreviewSupabase());
    loadAcceleratorTemplateForTenantMock.mockResolvedValue(buildBfnSamplePortalTemplate());
    loadAcceleratorTemplateVersionByIdMock.mockResolvedValue(null);
    requireAcceleratorReadPageRoleMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
      },
      tenantRole: "viewer",
      user: {
        id: "user-1",
      },
      supabase: {} as never,
      isPlatformAdmin: false,
    });
    buildOperatorCaseFileByEngagementIdMock.mockResolvedValue(null);
    loadHospitalityPortalInstanceByEngagementIdMock.mockResolvedValue({ data: null, error: null });
    mapHospitalityPortalInstanceRowMock.mockReturnValue({ snapshot: null });
    loadOperatorWorkspaceSnapshotMock.mockResolvedValue({
      tenantSlug: "bfn-uoft",
      tenantName: "BFN Incubator UofT",
      records: [{ portalId: "eng-accelerator-1" }],
    });
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue({
      ...buildImmigrationWorkspacePortalState(),
      workspace: {
        matter: {
          id: "matter-1",
          displayName: "Global Bridge Immigration Workspace",
          clientName: "Sora Health",
          matterType: "Permanent residence case",
          pathway: "Express Entry",
          stream: "Federal Skilled Worker",
          fileNumber: "CA-ENGACC",
          jurisdiction: "Canada",
          currentMacroStage: "assessment",
          currentStage: "eligibility_assessment",
          riskStatus: "watching",
          verificationStatus: "in_review",
          deadlineAt: null,
          summary: "Matter summary.",
        },
        currentFamilyMemberId: null,
        people: [],
        requests: [],
        documents: [],
        appointments: [],
        reviewTasks: [],
        activity: [],
        cards: [],
        drillTargets: {},
        stageCatalog: [],
        stageSummary: {
          completedCount: 1,
          totalCount: 4,
          activeLabel: "Eligibility assessment",
        },
      },
    });
    loadImmigrationOperatorWorkspaceSnapshotMock.mockResolvedValue({
      tenantId: "tenant-1",
      tenantSlug: "global-bridge",
      tenantName: "Global Bridge",
      generatedAt: "2026-05-10T12:00:00.000Z",
      queue: [],
      detail: null,
    });
  });

  it("renders the client-facing accelerator preview by default", async () => {
    const html = await renderPreviewRoute();

    expect(html).toContain("Accelerator preview");
    expect(html).toContain("Current startup portfolio surface.");
    expect(html).toContain("href=\"/t/portal/sora-health?token=share-123\"");
    expect(html).toContain("data-testid=\"startup-portfolio-canvas\"");
    expect(html).not.toContain("data-testid=\"accelerator-operator-workspace\"");
    expect(loadOperatorWorkspaceSnapshotMock).not.toHaveBeenCalled();
    expect(requireAcceleratorReadPageRoleMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
      nextPath: "/dashboard/portal-preview/eng-accelerator-1",
    });
  });

  it("renders immigration previews from the immigration runtime family and namespace", async () => {
    const immigrationPreviewDb = buildPreviewSupabase({
      founderRuntimeFamily: "immigration",
      tenant: {
        slug: "global-bridge",
        metadata: {
          provisioningType: "immigration_workspace",
          vertical: "immigration",
        },
      },
    });
    createClientMock.mockResolvedValue(immigrationPreviewDb);
    getTenantCrudDbMock.mockReturnValue(immigrationPreviewDb);

    const html = await renderPreviewRoute();

    expect(html).toContain("Immigration preview");
    expect(html).toContain("Current immigration workspace surface.");
    expect(html).toContain("href=\"/i/portal/sora-health?token=share-123\"");
    expect(requireAcceleratorReadPageRoleMock).toHaveBeenCalledWith({
      tenantSlug: "global-bridge",
      nextPath: "/dashboard/portal-preview/eng-accelerator-1",
    });
  });

  it("renders immigration workspace v2 previews from the matter-native renderer", async () => {
    const immigrationPreviewDb = buildPreviewSupabase({
      founderRuntimeFamily: "immigration",
      engagement: {
        portal_state: buildImmigrationWorkspacePortalState(),
        published_runtime_json: buildImmigrationWorkspacePortalState(),
      },
      tenant: {
        slug: "global-bridge",
        metadata: {
          provisioningType: "immigration_workspace",
          vertical: "immigration",
        },
      },
    });
    createClientMock.mockResolvedValue(immigrationPreviewDb);
    getTenantCrudDbMock.mockReturnValue(immigrationPreviewDb);

    const html = await renderPreviewRoute();

    expect(html).toContain("Immigration preview");
    expect(html).toContain("Current immigration workspace surface.");
    expect(html).toContain("data-testid=\"founder-portal-editing-provider\"");
    expect(html).toContain("editing-provider:immigration:sora-health");
    expect(html).toContain("data-testid=\"immigration-workspace-canvas\"");
    expect(loadImmigrationWorkspacePublicSnapshotMock).toHaveBeenCalledWith({
      db: expect.any(Object),
      portalId: "eng-accelerator-1",
    });
  });

  it("renders the immigration operator workspace for v2 operator preview", async () => {
    const immigrationPreviewDb = buildPreviewSupabase({
      founderRuntimeFamily: "immigration",
      engagement: {
        portal_state: buildImmigrationWorkspacePortalState(),
        published_runtime_json: buildImmigrationWorkspacePortalState(),
      },
      tenant: {
        slug: "global-bridge",
        metadata: {
          provisioningType: "immigration_workspace",
          vertical: "immigration",
        },
      },
    });
    createClientMock.mockResolvedValue(immigrationPreviewDb);
    getTenantCrudDbMock.mockReturnValue(immigrationPreviewDb);

    const html = await renderPreviewRoute({ mode: "operator" });

    expect(html).toContain("Current immigration operator workspace.");
    expect(html).toContain("data-testid=\"portal-workspace-shell\"");
    expect(html).toContain("shell:global-bridge:Global Bridge:Operator workspace");
    expect(html).toContain("data-testid=\"immigration-operator-workspace\"");
    expect(html).toContain("immigration-operator:tenant-1:eng-accelerator-1:Open immigration workspace preview");
    expect(loadImmigrationOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith({
      db: expect.any(Object),
      tenantId: "tenant-1",
      initialPortalId: "eng-accelerator-1",
    });
  });

  it("renders the dedicated accelerator operator preview when mode=operator", async () => {
    const html = await renderPreviewRoute({ mode: "operator" });

    expect(html).toContain("Current accelerator operator workspace.");
    expect(html).toContain("data-testid=\"accelerator-operator-workspace\"");
    expect(html).toContain("workspace:bfn-uoft:eng-accelerator-1:Open startup portfolio preview:client:draft");
    expect(html).not.toContain("data-testid=\"startup-portfolio-canvas\"");
    expect(loadOperatorWorkspaceSnapshotMock).toHaveBeenCalledTimes(1);
    expect(loadOperatorWorkspaceSnapshotMock).toHaveBeenCalledWith({
      db: expect.any(Object),
      tenantId: "tenant-1",
    });
    expect(requireAcceleratorReadPageRoleMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
      nextPath: "/dashboard/portal-preview/eng-accelerator-1?mode=operator",
    });
  });

  it("passes live preview state through the operator workspace preview href config", async () => {
    const html = await renderPreviewRoute({ mode: "operator", view: "live" });

    expect(html).toContain("workspace:bfn-uoft:eng-accelerator-1:Open startup portfolio preview:client:live");
    expect(requireAcceleratorReadPageRoleMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
      nextPath: "/dashboard/portal-preview/eng-accelerator-1?mode=operator&view=live",
    });
  });

  it("renders the dedicated accelerator controls preview when mode=controls", async () => {
    const html = await renderPreviewRoute({ mode: "controls" });

    expect(html).toContain("Current accelerator controls surface.");
    expect(html).toContain("data-testid=\"accelerator-controls-preview\"");
    expect(html).not.toContain("data-testid=\"accelerator-operator-workspace\"");
    expect(html).not.toContain("data-testid=\"portal-controls-panel\"");
    expect(loadOperatorWorkspaceSnapshotMock).not.toHaveBeenCalled();
  });

  it("defaults unknown accelerator preview modes back to the client surface", async () => {
    const html = await renderPreviewRoute({ mode: "banana" });

    expect(html).toContain("Accelerator preview");
    expect(html).toContain("Current startup portfolio surface.");
    expect(html).toContain("data-testid=\"startup-portfolio-canvas\"");
    expect(html).not.toContain("data-testid=\"accelerator-operator-workspace\"");
    expect(loadOperatorWorkspaceSnapshotMock).not.toHaveBeenCalled();
  });

  it("throws NEXT_NOT_FOUND when the engagement cannot be loaded", async () => {
    createClientMock.mockResolvedValue(buildPreviewSupabase({ engagement: null }));
    getTenantCrudDbMock.mockReturnValue(buildPreviewSupabase({ engagement: null }));

    await expect(renderPreviewRoute()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("throws NEXT_NOT_FOUND when the founder published runtime is malformed", async () => {
    const malformedPreviewDb = buildPreviewSupabase({
      engagement: {
        published_runtime_json: { vertical: "accelerator" },
      },
    });
    createClientMock.mockResolvedValue(malformedPreviewDb);
    getTenantCrudDbMock.mockReturnValue(malformedPreviewDb);

    await expect(renderPreviewRoute()).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
