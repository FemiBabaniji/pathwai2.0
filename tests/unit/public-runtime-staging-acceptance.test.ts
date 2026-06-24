import { describe, expect, it } from "vitest";
import { buildExplicitBfnAcceleratorProductConfig } from "@/lib/accelerator/productization/bfn-tenant-config";
import { buildExplicitImmigrationWorkspaceAcceleratorProductConfig } from "@/lib/accelerator/productization/immigration-workspace-tenant-config";
import { ACCELERATOR_TENANT_PRESETS } from "@/lib/accelerator/productization/tenant-presets";
import {
  loadPortalRuntimeDescriptorForTenantId,
  resolvePortalRuntimeDescriptorFromTenant,
  type PortalRuntimeFamily,
} from "@/lib/portal/runtime-family";
import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";
import {
  buildWrongFamilyPublicPortalFailure,
  resolvePublicPortalPageFamilyRedirectPath,
} from "@/lib/public-runtime/shared/error-matrix";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
  buildPublicPortalPageUrl,
} from "@/lib/public-runtime/shared/routes";

type StagingTenantRow = {
  id: string;
  slug: string;
  name: string;
  metadata: Record<string, unknown>;
  settings: Record<string, unknown>;
};

type StagingAcceptanceScenario = {
  id: string;
  tenant: StagingTenantRow;
  portalSlug: string;
  token: string;
  invite?: string;
  tenantHostname?: string;
  currentHost?: string;
  appOrigin?: string;
  mutationSuffix: string;
  wrongPageRuntimeFamily: PortalRuntimeFamily;
  wrongPageSuffix?: string;
  wrongAccessRuntimeFamily: PortalRuntimeFamily;
  wrongMutationRuntimeFamily: PortalRuntimeFamily;
  expected: {
    runtimeFamily: PortalRuntimeFamily;
    tenantProvisioningType: string | null;
    tenantVertical: string | null;
    productPresetKey: string | null;
    publicRouteStyle: string | null;
    securityProfile: string | null;
    canonicalPageBase: string;
    canonicalApiBase: string;
    pagePath: string;
    accessPath: string;
    mutationPath: string;
    pageUrl: string;
    wrongPageRedirect: string;
    wrongAccessCanonicalApiPath: string;
    wrongMutationCanonicalApiPath: string;
  };
};

const STAGING_SCENARIOS: readonly StagingAcceptanceScenario[] = [
  {
    id: "new_hospitality_tenant",
    tenant: {
      id: "tenant-hospitality-1",
      slug: "harborview-advisory",
      name: "Harborview Advisory",
      metadata: {
        provisioningType: "hospitality",
        vertical: "hospitality",
      },
      settings: {},
    },
    portalSlug: "harborview-owner",
    token: "share-hosp-1",
    appOrigin: "https://app.coarray.test",
    mutationSuffix: "upload",
    wrongPageRuntimeFamily: "accelerator",
    wrongPageSuffix: "mentors",
    wrongAccessRuntimeFamily: "accelerator",
    wrongMutationRuntimeFamily: "accelerator",
    expected: {
      runtimeFamily: "hospitality",
      tenantProvisioningType: "hospitality",
      tenantVertical: "hospitality",
      productPresetKey: null,
      publicRouteStyle: "shared_portal",
      securityProfile: null,
      canonicalPageBase: "/portal",
      canonicalApiBase: "/api/portal",
      pagePath: "/portal/harborview-owner?token=share-hosp-1",
      accessPath: "/api/portal/harborview-owner/access?token=share-hosp-1",
      mutationPath: "/api/portal/harborview-owner/upload?token=share-hosp-1",
      pageUrl: "https://app.coarray.test/portal/harborview-owner?token=share-hosp-1",
      wrongPageRedirect: "/portal/harborview-owner/mentors?token=share-hosp-1",
      wrongAccessCanonicalApiPath: "/api/portal/harborview-owner/access?token=share-hosp-1",
      wrongMutationCanonicalApiPath: "/api/portal/harborview-owner/upload?token=share-hosp-1",
    },
  },
  {
    id: "new_accelerator_tenant",
    tenant: {
      id: "tenant-accelerator-1",
      slug: "northline-accelerator",
      name: "Northline Accelerator",
      metadata: {
        provisioningType: "accelerator",
        vertical: "accelerator",
        accelerator: {
          product: {
            presetKey: "generic_accelerator",
            overrides: {
              brandName: "Northline Accelerator",
            },
          },
        },
      },
      settings: {},
    },
    portalSlug: "atlas-health",
    token: "share-accel-1",
    invite: "invite-accel-1",
    appOrigin: "https://app.coarray.test",
    mutationSuffix: "claim",
    wrongPageRuntimeFamily: "hospitality",
    wrongPageSuffix: "mentors",
    wrongAccessRuntimeFamily: "hospitality",
    wrongMutationRuntimeFamily: "hospitality",
    expected: {
      runtimeFamily: "accelerator",
      tenantProvisioningType: "accelerator",
      tenantVertical: "accelerator",
      productPresetKey: "generic_accelerator",
      publicRouteStyle: "tenant_slug",
      securityProfile: "standard",
      canonicalPageBase: "/t/portal",
      canonicalApiBase: "/api/t/portal",
      pagePath: "/t/portal/atlas-health?token=share-accel-1&invite=invite-accel-1",
      accessPath: "/api/t/portal/atlas-health/access?token=share-accel-1&invite=invite-accel-1",
      mutationPath: "/api/t/portal/atlas-health/claim?token=share-accel-1&invite=invite-accel-1",
      pageUrl: "https://app.coarray.test/t/portal/atlas-health?token=share-accel-1&invite=invite-accel-1",
      wrongPageRedirect: "/t/portal/atlas-health/mentors?token=share-accel-1&invite=invite-accel-1",
      wrongAccessCanonicalApiPath: "/api/t/portal/atlas-health/access?token=share-accel-1&invite=invite-accel-1",
      wrongMutationCanonicalApiPath: "/api/t/portal/atlas-health/claim?token=share-accel-1&invite=invite-accel-1",
    },
  },
  {
    id: "new_immigration_workspace_tenant",
    tenant: {
      id: "tenant-immigration-1",
      slug: "pathway-legal",
      name: "Pathway Legal",
      metadata: {
        provisioningType: "immigration_workspace",
        vertical: "immigration",
        accelerator: {
          product: buildExplicitImmigrationWorkspaceAcceleratorProductConfig({
            brandName: "Pathway Legal",
          }),
        },
      },
      settings: {},
    },
    portalSlug: "case-review",
    token: "share-imm-1",
    tenantHostname: "pathway-legal.coarray.com",
    currentHost: "lvh.me:3000",
    mutationSuffix: "founder-profile/document-upload",
    wrongPageRuntimeFamily: "accelerator",
    wrongPageSuffix: "mentors",
    wrongAccessRuntimeFamily: "accelerator",
    wrongMutationRuntimeFamily: "accelerator",
    expected: {
      runtimeFamily: "immigration",
      tenantProvisioningType: "immigration_workspace",
      tenantVertical: "immigration",
      productPresetKey: "immigration_workspace_accelerator_v1",
      publicRouteStyle: "default_host",
      securityProfile: "sensitive_documents",
      canonicalPageBase: "/i/portal",
      canonicalApiBase: "/api/i/portal",
      pagePath: "/i/portal/case-review?token=share-imm-1",
      accessPath: "/api/i/portal/case-review/access?token=share-imm-1",
      mutationPath: "/api/i/portal/case-review/founder-profile/document-upload?token=share-imm-1",
      pageUrl: "http://pathway-legal.lvh.me:3000/case-review?token=share-imm-1",
      wrongPageRedirect: "/i/portal/case-review/mentors?token=share-imm-1",
      wrongAccessCanonicalApiPath: "/api/i/portal/case-review/access?token=share-imm-1",
      wrongMutationCanonicalApiPath: "/api/i/portal/case-review/founder-profile/document-upload?token=share-imm-1",
    },
  },
  {
    id: "renamed_tenant",
    tenant: {
      id: "tenant-renamed-1",
      slug: "northline-foundry",
      name: "Northline Foundry",
      metadata: {
        provisioningType: "accelerator",
        vertical: "accelerator",
        accelerator: {
          product: buildExplicitBfnAcceleratorProductConfig({
            brandName: "Northline Foundry",
          }),
        },
      },
      settings: {},
    },
    portalSlug: "signal-forge",
    token: "share-rename-1",
    tenantHostname: "northline-foundry.coarray.com",
    currentHost: "lvh.me:3000",
    mutationSuffix: "founder-profile/questionnaire",
    wrongPageRuntimeFamily: "hospitality",
    wrongAccessRuntimeFamily: "hospitality",
    wrongMutationRuntimeFamily: "hospitality",
    expected: {
      runtimeFamily: "accelerator",
      tenantProvisioningType: "accelerator",
      tenantVertical: "accelerator",
      productPresetKey: "bfn_networking",
      publicRouteStyle: "default_host",
      securityProfile: "standard",
      canonicalPageBase: "/t/portal",
      canonicalApiBase: "/api/t/portal",
      pagePath: "/t/portal/signal-forge?token=share-rename-1",
      accessPath: "/api/t/portal/signal-forge/access?token=share-rename-1",
      mutationPath: "/api/t/portal/signal-forge/founder-profile/questionnaire?token=share-rename-1",
      pageUrl: "http://northline-foundry.lvh.me:3000/signal-forge?token=share-rename-1",
      wrongPageRedirect: "/t/portal/signal-forge?token=share-rename-1",
      wrongAccessCanonicalApiPath: "/api/t/portal/signal-forge/access?token=share-rename-1",
      wrongMutationCanonicalApiPath: "/api/t/portal/signal-forge/founder-profile/questionnaire?token=share-rename-1",
    },
  },
  {
    id: "migrated_legacy_tenant",
    tenant: {
      id: "tenant-legacy-1",
      slug: "global-bridge",
      name: "Global Bridge Immigration",
      metadata: {
        vertical: "generic",
      },
      settings: {
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
            overrides: {
              brandName: "Global Bridge Immigration",
              publicRouteStyle: "default_host",
            },
          },
        },
      },
    },
    portalSlug: "residency-bridge",
    token: "share-legacy-1",
    tenantHostname: "global-bridge.coarray.com",
    currentHost: "lvh.me:3000",
    mutationSuffix: "claim",
    wrongPageRuntimeFamily: "accelerator",
    wrongAccessRuntimeFamily: "accelerator",
    wrongMutationRuntimeFamily: "accelerator",
    expected: {
      runtimeFamily: "immigration",
      tenantProvisioningType: "immigration_workspace",
      tenantVertical: "immigration",
      productPresetKey: "immigration_workspace_accelerator_v1",
      publicRouteStyle: "default_host",
      securityProfile: "sensitive_documents",
      canonicalPageBase: "/i/portal",
      canonicalApiBase: "/api/i/portal",
      pagePath: "/i/portal/residency-bridge?token=share-legacy-1",
      accessPath: "/api/i/portal/residency-bridge/access?token=share-legacy-1",
      mutationPath: "/api/i/portal/residency-bridge/claim?token=share-legacy-1",
      pageUrl: "http://global-bridge.lvh.me:3000/residency-bridge?token=share-legacy-1",
      wrongPageRedirect: "/i/portal/residency-bridge?token=share-legacy-1",
      wrongAccessCanonicalApiPath: "/api/i/portal/residency-bridge/access?token=share-legacy-1",
      wrongMutationCanonicalApiPath: "/api/i/portal/residency-bridge/claim?token=share-legacy-1",
    },
  },
] as const;

function createTenantDescriptorDb(scenarios: readonly StagingAcceptanceScenario[]) {
  const tenantsById = new Map(scenarios.map((scenario) => [scenario.tenant.id, scenario.tenant]));
  const presetRegistryRows = Object.values(ACCELERATOR_TENANT_PRESETS).map((preset) => ({
    key: preset.key,
    name: preset.name,
    enabled_pages: preset.enabledPages,
    theme_preset_key: preset.themePresetKey,
    shell_preset_key: preset.shellPresetKey,
    workspace_structure_key: preset.workspaceStructureKey,
    widget_set_key: preset.widgetSetKey,
    documents_filter_capability_preset_key: preset.documentsFilterCapabilityPresetKey,
    documents_filter_system: preset.documentsFilterSystem ?? null,
    terminology_profile_key: preset.terminologyProfileKey,
    intake_mapping_profile_key: preset.intakeMappingProfileKey,
    source_mapping_profile_key: preset.sourceMappingProfileKey,
    notification_preset_key: preset.notificationPresetKey,
    capability_preset_key: preset.capabilityPresetKey,
    security_profile: preset.securityProfile,
    directory_access_policy: preset.directoryAccessPolicy,
    description: preset.description,
    is_active: true,
  }));

  return {
    from(table: string) {
      const filters = new Map<string, unknown>();

      return {
        select() {
          return this;
        },
        eq(column: string, value: unknown) {
          filters.set(column, value);
          return this;
        },
        async order() {
          if (table !== "accelerator_tenant_preset_registry") {
            return { data: null, error: null };
          }

          const isActive = filters.get("is_active");
          const data = isActive === true
            ? presetRegistryRows
            : presetRegistryRows.filter((row) => row.is_active === isActive);

          return { data, error: null };
        },
        async maybeSingle() {
          if (table !== "tenants") {
            return { data: null, error: null };
          }

          const tenantId = filters.get("id");
          return {
            data: typeof tenantId === "string" ? tenantsById.get(tenantId) ?? null : null,
            error: null,
          };
        },
      };
    },
  };
}

function buildBoundary(scenario: StagingAcceptanceScenario): Extract<PublicPortalBoundaryResolution, { ok: true }> {
  const descriptor = resolvePortalRuntimeDescriptorFromTenant(scenario.tenant);
  return {
    ok: true,
    descriptor,
    engagementId: `engagement:${scenario.id}`,
    tenantId: scenario.tenant.id,
    canonicalPagePath: buildPublicPortalPagePath({
      runtimeFamily: descriptor.runtimeFamily,
      slug: scenario.portalSlug,
      token: scenario.token,
      invite: scenario.invite,
    }),
    canonicalApiPath: buildPublicPortalApiPath({
      runtimeFamily: descriptor.runtimeFamily,
      slug: scenario.portalSlug,
      token: scenario.token,
      invite: scenario.invite,
    }),
    metrics: {
      engagementLookupMs: 1,
      descriptorResolutionMs: 1,
      totalMs: 2,
      descriptorResolutionCount: 1,
    },
  };
}

function expectedDescriptorForScenario(scenario: StagingAcceptanceScenario) {
  return {
    runtimeFamily: scenario.expected.runtimeFamily,
    tenantProvisioningType: scenario.expected.tenantProvisioningType,
    tenantVertical: scenario.expected.tenantVertical,
    productPresetKey: scenario.expected.productPresetKey,
    publicRouteStyle: scenario.expected.publicRouteStyle,
    securityProfile: scenario.expected.securityProfile,
    canonicalPageBase: scenario.expected.canonicalPageBase,
    canonicalApiBase: scenario.expected.canonicalApiBase,
  };
}

describe("public runtime staging acceptance", () => {
  it("loads runtime descriptors for new, renamed, and migrated tenants from tenant config alone", async () => {
    const db = createTenantDescriptorDb(STAGING_SCENARIOS);
    const loadedDescriptors: Record<string, unknown> = {};
    const resolvedDescriptors: Record<string, unknown> = {};

    for (const scenario of STAGING_SCENARIOS) {
      const { data, error } = await loadPortalRuntimeDescriptorForTenantId({
        db: db as never,
        tenantId: scenario.tenant.id,
      });

      expect(error).toBeNull();
      loadedDescriptors[scenario.id] = data;
      resolvedDescriptors[scenario.id] = resolvePortalRuntimeDescriptorFromTenant(scenario.tenant);
    }

    expect(loadedDescriptors).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, expectedDescriptorForScenario(scenario)]),
      ),
    );
    expect(resolvedDescriptors).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, expectedDescriptorForScenario(scenario)]),
      ),
    );
  });

  it("emits canonical page, access, and mutation links for all staging tenants without tenant-specific branching", () => {
    const actual = Object.fromEntries(
      STAGING_SCENARIOS.map((scenario) => {
        const descriptor = resolvePortalRuntimeDescriptorFromTenant(scenario.tenant);

        return [scenario.id, {
          pagePath: buildPublicPortalPagePath({
            runtimeFamily: descriptor.runtimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
          }),
          accessPath: buildPublicPortalApiPath({
            runtimeFamily: descriptor.runtimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            suffix: "access",
          }),
          mutationPath: buildPublicPortalApiPath({
            runtimeFamily: descriptor.runtimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            suffix: scenario.mutationSuffix,
          }),
          pageUrl: buildPublicPortalPageUrl({
            runtimeFamily: descriptor.runtimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            appOrigin: scenario.appOrigin ?? null,
            tenantHostname: scenario.tenantHostname ?? null,
            currentHost: scenario.currentHost ?? null,
            publicRouteStyle: descriptor.publicRouteStyle,
          }),
        }];
      }),
    );

    expect(actual).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, {
          pagePath: scenario.expected.pagePath,
          accessPath: scenario.expected.accessPath,
          mutationPath: scenario.expected.mutationPath,
          pageUrl: scenario.expected.pageUrl,
        }]),
      ),
    );
  });

  it("redirects wrong-family page hits back to the canonical namespace for all five staging scenarios", () => {
    const redirects = Object.fromEntries(
      STAGING_SCENARIOS.map((scenario) => {
        const boundary = buildBoundary(scenario);
        return [scenario.id, resolvePublicPortalPageFamilyRedirectPath({
          boundary,
          expectedRuntimeFamily: scenario.wrongPageRuntimeFamily,
          slug: scenario.portalSlug,
          pathname: buildPublicPortalPagePath({
            runtimeFamily: scenario.wrongPageRuntimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            suffix: scenario.wrongPageSuffix,
          }),
          token: scenario.token,
          invite: scenario.invite,
        })];
      }),
    );

    expect(redirects).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, scenario.expected.wrongPageRedirect]),
      ),
    );
  });

  it("rejects wrong-family public access requests with canonical guidance for all five staging scenarios", () => {
    const failures = Object.fromEntries(
      STAGING_SCENARIOS.map((scenario) => {
        const descriptor = resolvePortalRuntimeDescriptorFromTenant(scenario.tenant);
        const failure = buildWrongFamilyPublicPortalFailure({
          expectedRuntimeFamily: scenario.wrongAccessRuntimeFamily,
          actualRuntimeFamily: descriptor.runtimeFamily,
          slug: scenario.portalSlug,
          pathname: buildPublicPortalApiPath({
            runtimeFamily: scenario.wrongAccessRuntimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            suffix: "access",
          }),
          token: scenario.token,
          invite: scenario.invite,
        });

        return [scenario.id, {
          status: failure.status,
          runtimeFamily: failure.runtimeFamily,
          canonicalPagePath: failure.canonicalPagePath,
          canonicalApiPath: failure.canonicalApiPath,
        }];
      }),
    );

    expect(failures).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, {
          status: 409,
          runtimeFamily: scenario.expected.runtimeFamily,
          canonicalPagePath: scenario.expected.pagePath,
          canonicalApiPath: scenario.expected.wrongAccessCanonicalApiPath,
        }]),
      ),
    );
  });

  it("rejects wrong-family public mutations with canonical guidance for all five staging scenarios", () => {
    const failures = Object.fromEntries(
      STAGING_SCENARIOS.map((scenario) => {
        const descriptor = resolvePortalRuntimeDescriptorFromTenant(scenario.tenant);
        const failure = buildWrongFamilyPublicPortalFailure({
          expectedRuntimeFamily: scenario.wrongMutationRuntimeFamily,
          actualRuntimeFamily: descriptor.runtimeFamily,
          slug: scenario.portalSlug,
          pathname: buildPublicPortalApiPath({
            runtimeFamily: scenario.wrongMutationRuntimeFamily,
            slug: scenario.portalSlug,
            token: scenario.token,
            invite: scenario.invite,
            suffix: scenario.mutationSuffix,
          }),
          token: scenario.token,
          invite: scenario.invite,
        });

        return [scenario.id, {
          status: failure.status,
          runtimeFamily: failure.runtimeFamily,
          canonicalPagePath: failure.canonicalPagePath,
          canonicalApiPath: failure.canonicalApiPath,
        }];
      }),
    );

    expect(failures).toEqual(
      Object.fromEntries(
        STAGING_SCENARIOS.map((scenario) => [scenario.id, {
          status: 409,
          runtimeFamily: scenario.expected.runtimeFamily,
          canonicalPagePath: scenario.expected.pagePath,
          canonicalApiPath: scenario.expected.wrongMutationCanonicalApiPath,
        }]),
      ),
    );
  });
});
