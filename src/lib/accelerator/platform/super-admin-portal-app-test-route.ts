import {
  buildTenantPortalAppNegationAudit,
  buildTenantPortalAppPackage,
  createInMemoryAcceleratorStateEngineStore,
  type PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import { publishPortalBlueprint } from "@/lib/accelerator/portal-builder";
import { defineTenantPortalApp } from "@/lib/accelerator/app-runtime";
import {
  buildAcceleratorPortalAppProvisioningTemporalPlan,
  type AcceleratorPortalAppProvisioningTemporalInput,
} from "@/lib/accelerator/orchestration/temporal/contracts";
import { createAcceleratorPortalAppTemporalActivities } from "@/lib/accelerator/orchestration/temporal/portal-app-activities";
import { buildPortalAppDurableOutputsResult } from "@/lib/accelerator/orchestration/temporal/portal-app-workflow-model";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";

export type SuperAdminPortalAppFactoryTestRunInput = {
  generatedAt?: string | null;
  portalName?: string | null;
  selectedUserIds?: readonly string[] | null;
  solutionSlug?: string | null;
  tenantName?: string | null;
  widgetIds?: readonly PortfolioWidgetId[] | null;
};

export type SuperAdminPortalAppFactoryTestRun = Awaited<ReturnType<typeof buildSuperAdminPortalAppFactoryTestRun>>;

const DEFAULT_WIDGET_IDS: readonly PortfolioWidgetId[] = [
  "announcements_feed",
  "tasks_list",
  "media_kit",
];

export async function buildSuperAdminPortalAppFactoryTestRun(
  input: SuperAdminPortalAppFactoryTestRunInput = {},
) {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const tenantName = normalizeName(input.tenantName) ?? "Portal App Factory Test Tenant";
  const tenantSlug = `${slugify(tenantName)}-${hashAcceleratorPrimitiveValue({ generatedAt, tenantName }).slice(0, 6)}`;
  const tenantId = `tenant_${hashAcceleratorPrimitiveValue({ tenantSlug }).slice(0, 18)}`;
  const portalSlug = `${slugify(normalizeName(input.portalName) ?? "member-app")}-${tenantSlug.slice(-6)}`;
  const portalId = `portal_${hashAcceleratorPrimitiveValue({ portalSlug, tenantId }).slice(0, 18)}`;
  const solutionSlug = slugify(input.solutionSlug ?? `${tenantSlug}-member-app`);
  const solutionId = `solution_${hashAcceleratorPrimitiveValue({ solutionSlug, tenantId }).slice(0, 18)}`;
  const selectedUserIds = normalizeUserIds(input.selectedUserIds);
  const definition = defineTenantPortalApp({
    tenantId,
    solutionId,
    solutionSlug,
    portalId,
    portalKind: "member_portal",
    objectClass: "member",
    widgetIds: input.widgetIds?.length ? input.widgetIds : DEFAULT_WIDGET_IDS,
    sourceKinds: ["manual"],
    generatedAt,
  });
  const published = publishPortalBlueprint({
    blueprint: definition.blueprint,
    sourceMappings: definition.sourceMappings,
    functionBindings: definition.functionBindings,
    publishedAt: generatedAt,
  });
  const accessPolicy = buildSelectedUserAccessPolicy({ selectedUserIds });
  const temporalInput: AcceleratorPortalAppProvisioningTemporalInput = {
    tenantId,
    tenantSlug,
    portalId,
    solutionId,
    solutionSlug,
    blueprint: published.blueprint,
    blueprintRelease: published.release,
    sourceMappings: definition.sourceMappings,
    functionBindings: definition.functionBindings,
    connectorBindings: definition.connectorBindings,
    accessPolicy,
    instantiatedAt: generatedAt,
    actorId: "dev-super-admin",
    inputHash: published.release.blueprintHash,
  };
  const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
  const activities = createAcceleratorPortalAppTemporalActivities({
    db: null,
    localHarness: true,
    stateEngineStore,
    now: () => generatedAt,
  });
  const appRuntime = await activities.instantiate_portal_app_runtime(temporalInput);
  const hierarchy = await activities.materialize_portal_app_hierarchy(appRuntime);
  const appPackage = await activities.build_portal_app_package(appRuntime);
  const archivePromotion = await activities.promote_portal_app_archive_to_object_store(appRuntime, appPackage);
  const archiveVerification = await activities.verify_portal_app_archive_from_object_store(appRuntime, appPackage, archivePromotion);
  const artifact = await activities.persist_portal_app_artifact(appRuntime, appPackage, archivePromotion);
  const memberAccess = await activities.activate_portal_member_access(appRuntime);
  const memberSetup = await activities.queue_portal_member_setup(appRuntime, memberAccess.memberAccessPlan);
  const sharedWidgetSync = await activities.queue_shared_widget_sync(appRuntime);
  const durableOutputs = buildPortalAppDurableOutputsResult({
    archiveVerification,
    artifact,
    memberAccess,
    memberSetup,
    sharedWidgetSync,
  });
  const negationAudit = await activities.validate_portal_app_negation_audit(appPackage, durableOutputs);
  const scope = { tenantId, portalId, releaseId: published.release.releaseId };

  return {
    schema: "accelerator.super_admin_portal_app_factory_test_run",
    version: 1,
    mode: "local_harness",
    runtimeMode: "local_harness",
    productionReady: false,
    productionReadinessLabel: "Local harness dry run; no production tenant or durable DB claim",
    generatedAt,
    tenant: {
      tenantId,
      tenantName,
      tenantSlug,
      createTenantEndpoint: "/api/admin/accelerator/tenants",
    },
    navigation: {
      superAdminUrl: `/admin/accelerator/solutions?tenantSlug=${tenantSlug}`,
      solutionDesignUrl: `/admin/accelerator/solutions/${solutionSlug}?tenantSlug=${tenantSlug}`,
      jsonTestRoute: "/api/dev/accelerator/superadmin-app-factory",
    },
    requestedFlow: [
      "go_to_superadmin_solutions_page",
      "create_demo_tenant_local_harness",
      "build_portal_design",
      "generate_local_harness_app_preview",
    ],
    solutionDesign: {
      solutionId,
      solutionSlug,
      portalId,
      portalSlug,
      selectedWidgetIds: definition.selectedWidgetIds,
      sourceMappingIds: definition.sourceMappings.map((mapping) => mapping.mappingId),
      functionBindingIds: definition.functionBindings.map((binding) => binding.bindingId),
      registryAudit: definition.registryAudit,
    },
    temporalPlan: buildAcceleratorPortalAppProvisioningTemporalPlan(temporalInput),
    generatedApp: {
      portalApp: appRuntime.portalApp,
      hierarchy,
      appPackage,
      archivePromotion,
      negationAudit: buildTenantPortalAppNegationAudit(buildTenantPortalAppPackage({
        portalApp: appRuntime.portalApp,
        portalInstance: appRuntime.portalInstance,
        releaseGraph: appRuntime.releaseGraph,
      })),
      localHarnessOutputs: {
        schema: "accelerator.super_admin_portal_app_factory_local_harness_outputs",
        version: 1,
        runtimeMode: "local_harness",
        productionReady: false,
        activityOutputs: durableOutputs,
        persistedCounts: durableOutputs.persistedCounts,
      },
      activityNegationAudit: negationAudit,
    },
    localHarnessPersistenceProof: {
      runtimeMode: "local_harness",
      productionReady: false,
      appArtifacts: await stateEngineStore.listPortalAppArtifacts(scope),
      memberAccessJobs: await stateEngineStore.listPortalMemberAccessJobs(scope),
      sharedWidgetSyncJobs: await stateEngineStore.listSharedWidgetSyncJobs(scope),
    },
  } as const;
}

function buildSelectedUserAccessPolicy(args: {
  selectedUserIds: readonly string[];
}): PortalInstanceAccessPolicy {
  return {
    schema: "accelerator.portal_instance_access_policy",
    version: 1,
    mode: "selected_users",
    loginSurface: "member_portal",
    allowTenantAdmins: true,
    selectedUserIds: args.selectedUserIds,
    requiredRelationship: { relation: "can_read", objectType: "portal_object" },
    createdFrom: "operator_selection",
  };
}

function normalizeName(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeUserIds(value?: readonly string[] | null) {
  const input = value?.length ? value : ["member-1"];
  return [...new Set(input.map((item) => item.trim()).filter(Boolean))];
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64)
    || "portal-app";
}
