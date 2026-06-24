import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  buildDefaultAcceleratorQuestionnaireTemplatesMock,
  buildIntakePageCopyOverrideFromTemplateMock,
  getDemoAdminClientMock,
  headersMock,
  listRequiredFounderIntakeFieldKeysForTemplateMock,
  loadAcceleratorQuestionnaireTemplatesMock,
  loadAcceleratorTenantProductConfigMock,
  mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock,
  redirectMock,
  resolveAcceleratorIntakeMappingProfileFromConfigMock,
  resolveTenantBySlugMock,
  selectLivePublicIntakeQuestionnaireTemplateMock,
} = vi.hoisted(() => ({
  buildDefaultAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  buildIntakePageCopyOverrideFromTemplateMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  headersMock: vi.fn(),
  listRequiredFounderIntakeFieldKeysForTemplateMock: vi.fn(),
  loadAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  resolveAcceleratorIntakeMappingProfileFromConfigMock: vi.fn(),
  resolveTenantBySlugMock: vi.fn(),
  selectLivePublicIntakeQuestionnaireTemplateMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/app/intake/founder/page", () => ({
  FounderIntakePageContent: (props: {
    tenantSlug: string;
    brandName: string;
    productLabel: string | null;
    requiredFieldKeys: string[] | null;
  }) => createElement(
    "div",
    null,
    `founder-intake:${props.tenantSlug}:${props.brandName}:${props.productLabel ?? "none"}:${props.requiredFieldKeys?.join(",") ?? "none"}`,
  ),
}));

vi.mock("@/lib/accelerator/productization", () => ({
  resolveAcceleratorIntakeMappingProfileFromConfig: resolveAcceleratorIntakeMappingProfileFromConfigMock,
}));

vi.mock("@/lib/accelerator/productization/tenant-product-config-load", () => ({
  loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
}));

vi.mock("@/lib/accelerator/questionnaire-templates", () => ({
  buildDefaultAcceleratorQuestionnaireTemplates: buildDefaultAcceleratorQuestionnaireTemplatesMock,
  buildIntakePageCopyOverrideFromTemplate: buildIntakePageCopyOverrideFromTemplateMock,
  listRequiredFounderIntakeFieldKeysForTemplate: listRequiredFounderIntakeFieldKeysForTemplateMock,
  loadAcceleratorQuestionnaireTemplates: loadAcceleratorQuestionnaireTemplatesMock,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults: mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock,
  selectLivePublicIntakeQuestionnaireTemplate: selectLivePublicIntakeQuestionnaireTemplateMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantBySlug: resolveTenantBySlugMock,
}));

function buildBfnTenant() {
  return {
    id: "tenant-bfn",
    slug: "bfn-uoft",
    name: "BFN Incubator UofT",
    ownerUserId: null,
    status: "active",
    hostname: "bfn-uoft.coarray.com",
    domainKind: "subdomain",
    isPrimary: true,
  };
}

function buildBfnProductConfig() {
  return {
    brandName: "BFN Incubator UofT",
    publicRouteStyle: "default_host",
    preset: {
      name: "BFN networking intake",
    },
    terminologyProfileKey: null,
  };
}

describe("tenant founder intake page", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    headersMock.mockResolvedValue({
      get: vi.fn((name: string) => (name === "host" ? "bfn-uoft.lvh.me:3000" : null)),
    });
    getDemoAdminClientMock.mockReturnValue({ from: vi.fn() });
    resolveTenantBySlugMock.mockResolvedValue(buildBfnTenant());
    loadAcceleratorTenantProductConfigMock.mockResolvedValue(buildBfnProductConfig());
    resolveAcceleratorIntakeMappingProfileFromConfigMock.mockReturnValue({
      intakePageCopy: null,
      requiredFields: ["startupName"],
    });
    buildDefaultAcceleratorQuestionnaireTemplatesMock.mockReturnValue(["default-template"]);
    loadAcceleratorQuestionnaireTemplatesMock.mockResolvedValue(["persisted-template"]);
    mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock.mockReturnValue(["merged-template"]);
    selectLivePublicIntakeQuestionnaireTemplateMock.mockReturnValue({
      id: "template-1",
      questionnaireSlug: "cohort-8-intake",
      title: "Cohort 8 intake",
    });
    buildIntakePageCopyOverrideFromTemplateMock.mockReturnValue(null);
    listRequiredFounderIntakeFieldKeysForTemplateMock.mockReturnValue(["companyWebsite"]);
  });

  it("redirects BFN slug intake traffic to the tenant-bound host", async () => {
    headersMock.mockResolvedValue({
      get: vi.fn((name: string) => (name === "host" ? "lvh.me:3000" : null)),
    });

    const { default: TenantFounderIntakePage } = await import("@/app/[tenantSlug]/founder-intake/page");

    await expect(TenantFounderIntakePage({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    })).rejects.toThrow("NEXT_REDIRECT:http://bfn-uoft.lvh.me:3000/founder-intake");
    expect(redirectMock).toHaveBeenCalledWith("http://bfn-uoft.lvh.me:3000/founder-intake");
  });

  it("renders the BFN tenant-bound intake form on the canonical host", async () => {
    const { default: TenantFounderIntakePage } = await import("@/app/[tenantSlug]/founder-intake/page");
    const page = await TenantFounderIntakePage({
      params: Promise.resolve({ tenantSlug: "bfn-uoft" }),
    });

    const html = renderToStaticMarkup(page);

    expect(html).toContain("founder-intake:bfn-uoft:BFN Incubator UofT:Cohort 8 intake:startupName,companyWebsite");
    expect(buildDefaultAcceleratorQuestionnaireTemplatesMock).toHaveBeenCalledWith({
      tenantSlug: "bfn-uoft",
    });
  });
});
