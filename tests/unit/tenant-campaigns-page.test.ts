import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";

const {
  loadAcceleratorCampaignStudioSeedMock,
  loadAcceleratorQuestionnaireWorkspaceMock,
  loadAcceleratorQuestionnaireTemplateBySlugMock,
  buildFounderQuestionnaireDefinitionFromTemplateMock,
  requirePageAcceleratorWorkspaceContextMock,
  simplifiedCampaignAdminPageMock,
} = vi.hoisted(() => ({
  loadAcceleratorCampaignStudioSeedMock: vi.fn(),
  loadAcceleratorQuestionnaireWorkspaceMock: vi.fn(),
  loadAcceleratorQuestionnaireTemplateBySlugMock: vi.fn(),
  buildFounderQuestionnaireDefinitionFromTemplateMock: vi.fn(),
  requirePageAcceleratorWorkspaceContextMock: vi.fn(),
  simplifiedCampaignAdminPageMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/components/dashboard/accelerator/campaigns/SimplifiedCampaignAdminPage", () => ({
  SimplifiedCampaignAdminPage: (props: unknown) => {
    simplifiedCampaignAdminPageMock(props);
    return null;
  },
}));

vi.mock("@/lib/accelerator/campaign-studio", () => ({
  loadAcceleratorCampaignStudioSeed: loadAcceleratorCampaignStudioSeedMock,
}));

vi.mock("@/lib/accelerator/questionnaire-workspace", () => ({
  loadAcceleratorQuestionnaireWorkspace: loadAcceleratorQuestionnaireWorkspaceMock,
}));

vi.mock("@/lib/accelerator/workspace-context", () => ({
  requirePageAcceleratorWorkspaceContext: requirePageAcceleratorWorkspaceContextMock,
}));

vi.mock("@/lib/accelerator/questionnaire-templates", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/questionnaire-templates")>("@/lib/accelerator/questionnaire-templates");

  return {
    ...actual,
    loadAcceleratorQuestionnaireTemplateBySlug: loadAcceleratorQuestionnaireTemplateBySlugMock,
    buildFounderQuestionnaireDefinitionFromTemplate: buildFounderQuestionnaireDefinitionFromTemplateMock,
  };
});

import TenantCampaignsPage from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/campaigns/page";
import { TenantCampaignsPageContent } from "@/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/campaigns";

describe("tenant campaigns page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      db: {},
      productConfig: {
        brandName: "BFN Incubator",
        enabledPages: ["directory", "campaigns", "questionnaires", "settings"],
      },
      tenant: {
        id: "tenant-1",
        name: "BFN Incubator",
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
      uiConfig: {
        workspaceLabel: "BFN Incubator",
      },
      workspacePaths: {
        directory: "/bfn-uoft/directory",
        requests: "/bfn-uoft/dashboard/requests",
      },
    });
    loadAcceleratorCampaignStudioSeedMock.mockResolvedValue({
      tenantId: "tenant-1",
      tenantName: "BFN Incubator",
      portalOptions: [],
      presets: [],
    });
    loadAcceleratorQuestionnaireWorkspaceMock.mockResolvedValue({
      templates: [],
    });
    loadAcceleratorQuestionnaireTemplateBySlugMock.mockResolvedValue({
      id: "questionnaire-template-1",
      questionnaireSlug: "weekly-pulse-all-cohorts",
      title: "Weekly pulse · all cohorts",
    });
    buildFounderQuestionnaireDefinitionFromTemplateMock.mockReturnValue({
      id: "questionnaire-template-1",
      title: "Weekly pulse · all cohorts",
      description: "Three quick questions",
      questions: [
        {
          id: "momentum",
          label: "Momentum",
          helpText: null,
          type: "text",
          required: true,
          options: [],
          saveTarget: {
            kind: "mapped_field",
            draftKey: "supportQuestions",
          },
        },
      ],
    });
  });

  it("wraps campaign loading in the shared suspense boundary", () => {
    const page = TenantCampaignsPage({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({}),
    });

    expect(page.type).toBe(TenantDashboardSuspenseBoundary);
  });

  it("preloads questionnaire automation drafts from search params", async () => {
    const page = await TenantCampaignsPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({
        open: "1",
        questionnaire: "weekly-pulse-all-cohorts",
        automation: "weekly",
      }),
    });
    renderToStaticMarkup(page);

    expect(loadAcceleratorQuestionnaireTemplateBySlugMock).toHaveBeenCalledWith({
      db: {},
      tenantId: "tenant-1",
      questionnaireSlug: "weekly-pulse-all-cohorts",
    });
    expect(requirePageAcceleratorWorkspaceContextMock).toHaveBeenCalledWith({
      access: "campaign",
      acceleratorWorkspace: undefined,
      nextPath: "/bfn-uoft/dashboard/campaigns",
      tenantSlug: "bfn-uoft",
    });
    const pageProps = simplifiedCampaignAdminPageMock.mock.calls[0]?.[0] as {
      directoryHref: string;
      initialStatePromise: Promise<{
        initialDraft: {
          automationPreset: string;
          openWorkflow: boolean;
          purpose: string;
          questionnaire: { id: string; title: string };
          questionnaireTemplateId: string;
          questionnaireTemplateSlug: string;
          questionnaireTemplateTitle: string;
          targetPortalIds: string[];
          templateKey: string;
        } | null;
        seed: {
          presets: Array<{
            automationPreset?: string | null;
            deliveryChannel?: string | null;
            questionnaireTemplateSlug?: string | null;
            source?: string | null;
            templateKey?: string | null;
          }>;
        };
      }>;
      transport: {
        campaignBasePath: string;
        templateBasePath: string;
        tenantSlug: string;
      };
    };
    const initialState = await pageProps.initialStatePromise;

    expect(pageProps.directoryHref).toBe("/bfn-uoft/directory");
    expect(pageProps.transport).toEqual({
      campaignBasePath: "/api/accelerator/founder-campaigns",
      templateBasePath: "/api/accelerator/founder-campaign-templates",
      tenantSlug: "bfn-uoft",
    });
    expect(initialState.seed).toEqual(expect.objectContaining({
      presets: expect.arrayContaining([
        expect.objectContaining({
          templateKey: "questionnaire:weekly-pulse-all-cohorts",
          source: "questionnaire_automation",
          deliveryChannel: "portal",
          questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
          automationPreset: "weekly",
        }),
      ]),
    }));
    expect(initialState.initialDraft).toEqual(expect.objectContaining({
      openWorkflow: true,
      purpose: "update_request",
      templateKey: "questionnaire:weekly-pulse-all-cohorts",
      targetPortalIds: [],
      questionnaire: expect.objectContaining({
        id: "questionnaire-template-1",
        title: "Weekly pulse · all cohorts",
      }),
      questionnaireTemplateId: "questionnaire-template-1",
      questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
      questionnaireTemplateTitle: "Weekly pulse · all cohorts",
      automationPreset: "weekly",
    }));
  });

  it("returns not found when campaigns are disabled for the tenant", async () => {
    requirePageAcceleratorWorkspaceContextMock.mockResolvedValue({
      db: {},
      productConfig: {
        brandName: "BFN Incubator",
        enabledPages: ["directory", "questionnaires", "settings"],
      },
      tenant: {
        id: "tenant-1",
        name: "BFN Incubator",
        slug: "bfn-uoft",
      },
      tenantRole: "admin",
      uiConfig: {
        workspaceLabel: "BFN Incubator",
      },
      workspacePaths: {
        directory: "/bfn-uoft/directory",
        requests: "/bfn-uoft/dashboard/requests",
      },
    });

    await expect(TenantCampaignsPageContent({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
      searchParams: Promise.resolve({}),
    })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(loadAcceleratorCampaignStudioSeedMock).not.toHaveBeenCalled();
  });
});
