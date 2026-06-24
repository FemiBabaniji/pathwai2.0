import { describe, expect, it } from "vitest";
import {
  bindClientPortalSolutionDraftToPortal,
  buildClientPortalSolutionDraft,
  buildOperatorSolutionStateEngineContext,
  readSolutionSourceIntakePlanFromMetadata,
  saveClientPortalSolutionDraft,
  updateClientPortalSolutionDraftFromEditor,
  validateClientPortalSolutionDraft,
} from "@/lib/accelerator/solutions";
import { publishClientPortalSolutionDraftForLocalHarnessOnly } from "@/lib/accelerator/solutions/client-portal/publisher-local";
import { buildPortalSourceMapping, type PortalSourceFieldMapping } from "@/lib/accelerator/portal-builder";
import { createInMemoryAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import type { TenantMembershipContext } from "@/lib/tenant/auth";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const PORTAL_ID = "33333333-3333-4333-8333-333333333333";
const VENTURE_SUMMARY_SOURCE_FIELDS = [
  { sourceField: "startup_name", objectField: "startup.name", required: true, identity: true },
  { sourceField: "startup_one_liner", objectField: "startup.oneLiner", required: true, identity: false },
] as const satisfies readonly PortalSourceFieldMapping[];

describe("client portal solution service", () => {
  it("builds a real client-portal draft without member-portal data assumptions", () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: USER_ID,
      title: "Investor readiness room",
      solutionSlug: "investor-readiness-room",
      sourceKinds: ["manual", "airtable"],
      selectedWidgetIds: ["venture_summary", "documents", "latest_activity"],
      generatedAt: "2026-05-16T12:00:00.000Z",
    });

    expect(draft.solutionType).toBe("client_portal");
    expect(draft.objectClass).toBe("client");
    expect(draft.blueprint.portalKind).toBe("client_portal");
    expect(draft.blueprint.objectClass).toBe("client");
    expect(draft.blueprint.blockInstances.map((instance) => instance.widgetId)).toEqual([
      "venture_summary",
      "documents",
      "latest_activity",
    ]);
    expect(draft.sourceMappings.map((mapping) => mapping.objectClass)).toEqual(["client", "client"]);
    expect(draft.validation.ok).toBe(true);
    expect(draft.validation.routePlan.instantiate.primitiveId).toBe("accelerator.portal.instantiate_solution");
    expect(draft.validation.routePlan.liveReadsDraft).toBe(false);
    expect(draft.metricContracts.every((contract) => contract.requiredForPublish)).toBe(true);
    expect(draft.metricContracts.every((contract) => contract.activityName === "write_metric_snapshot")).toBe(true);
    expect(draft.metricContracts.map((contract) => contract.metricKey)).toEqual([
      "source_freshness",
      "projection_freshness",
      "document_coverage",
      "request_completion",
      "citation_accuracy",
      "operator_replay_rate",
    ]);
    expect(draft.metadata.solution_metric_contracts).toEqual(draft.metricContracts);
  });

  it("uses template object-class inputs to build instantiation-ready member portals", () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: USER_ID,
      title: "Honoree member portal",
      solutionSlug: "honoree-member-portal",
      solutionType: "member_portal",
      objectClass: "honoree_member",
      sourceKinds: ["manual", "csv", "portal_upload"],
      selectedWidgetIds: ["founder_snapshot", "metric_strip", "documents", "latest_activity"],
      metadata: { portalTemplateKey: "accelerator.honoree_member_portfolio" },
      generatedAt: "2026-05-16T12:02:00.000Z",
    });

    expect(draft.solutionType).toBe("member_portal");
    expect(draft.objectClass).toBe("honoree_member");
    expect(draft.blueprint).toMatchObject({
      blueprintId: "member_portal.honoree-member-portal",
      portalKind: "member_portal",
      objectClass: "honoree_member",
    });
    expect(draft.blueprint.blockInstances.map((instance) => instance.dataBinding?.objectClass)).toEqual([
      "honoree_member",
      "honoree_member",
      "honoree_member",
      "honoree_member",
    ]);
    expect(draft.sourceMappings.map((mapping) => mapping.objectClass)).toEqual([
      "honoree_member",
      "honoree_member",
      "honoree_member",
    ]);
    expect(draft.validation.ok).toBe(true);
    expect(draft.validation.routePlan.instantiate.primitiveId).toBe("accelerator.portal.instantiate_solution");
  });

  it("persists draft configuration to the solution design-session table", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_solution_design_sessions" && state.action === "upsert") {
        return { data: state.values };
      }
      return { data: null };
    });
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: USER_ID,
      solutionSlug: "client-portal",
      generatedAt: "2026-05-16T12:05:00.000Z",
    });

    await saveClientPortalSolutionDraft({
      db: db as never,
      draft,
      actorUserId: USER_ID,
    });

    const query = findQuery(db.queries, "accelerator_solution_design_sessions", "upsert");
    expect(query?.values).toMatchObject({
      tenant_id: TENANT_ID,
      solution_slug: "client-portal",
      solution_type: "client_portal",
      object_class: "client",
      status: "draft",
    });
    expect((query?.values as Record<string, unknown>).blueprint_json).toMatchObject({
      portalKind: "client_portal",
      objectClass: "client",
    });
    expect((query?.values as Record<string, unknown>).metadata_json).toMatchObject({
      solution_metric_contracts: expect.any(Array),
    });
    const contractQuery = findQuery(db.queries, "solution_metric_contracts", "upsert");
    expect(contractQuery?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({
        activity_name: "write_metric_snapshot",
        primitive: "accelerator.solution.define_metrics",
        writes_to: "solution_metric_contracts",
      }),
    ]));
  });

  it("supports explicit blank solution drafts without substituting default widgets", () => {
    const draft = buildClientPortalSolutionDraft({
      tenantId: TENANT_ID,
      actorUserId: USER_ID,
      solutionSlug: "blank-client-portal",
      selectedWidgetIds: [],
      sourceKinds: ["manual"],
      generatedAt: "2026-05-16T12:07:00.000Z",
    });

    expect(draft.blueprint.blockInstances).toEqual([]);
    expect(draft.functionBindings).toEqual([]);
    expect(draft.validation.ok).toBe(false);
    expect(draft.validation.checks.find((check) => check.id === "blueprint.blocks")?.status).toBe("fail");
  });

  it("blocks publish validation when source intake loses question contract ownership", () => {
    const draft = buildPublishReadyDraft("2026-05-16T12:08:00.000Z");
    const bound = bindClientPortalSolutionDraftToPortal({
      draft,
      portalId: PORTAL_ID,
      connectorBindings: [connectedManualBinding(firstSourceMappingId(draft))],
      boundAt: "2026-05-16T12:09:00.000Z",
    });
    const plan = readSolutionSourceIntakePlanFromMetadata(bound.metadata);
    if (!plan) throw new Error("Expected source intake plan");
    const brokenPlan = {
      ...plan,
      contracts: plan.contracts.map((contract) => ({
        ...contract,
        fieldBindings: contract.fieldBindings.map((field) => ({ ...field, questionContractHash: "missing" })),
      })),
    };
    const validation = validateClientPortalSolutionDraft({
      ...bound,
      metadata: { ...bound.metadata, solution_source_intake_plan: brokenPlan },
    }, { requirePortalBinding: true });

    expect(validation.ok).toBe(false);
    expect(validation.checks.find((check) => check.id === "source.bindings.live")?.summary)
      .toContain("lack question contract ownership");
  });

  it("publishes and instantiates through the root primitive after binding a portal id", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const draft = buildPublishReadyDraft("2026-05-16T12:10:00.000Z");
    const context = buildOperatorSolutionStateEngineContext({
      authContext: buildAuthContext(),
      portalId: PORTAL_ID,
      now: "2026-05-16T12:10:00.000Z",
    });

    const result = await publishClientPortalSolutionDraftForLocalHarnessOnly({
      draft,
      portalId: PORTAL_ID,
      context,
      store,
      connectorBindings: [connectedManualBinding(firstSourceMappingId(draft))],
      publishedAt: "2026-05-16T12:11:00.000Z",
      actorUserId: USER_ID,
    });
    const validation = validateClientPortalSolutionDraft(result.draft, { requirePortalBinding: true });
    const transitions = await store.listRuntimeTransitions({
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: result.published.release.releaseId,
    });

    expect(result.portalInstance.runtimeState).toBe("instantiated");
    expect(result.portalApp.schema).toBe("accelerator.tenant_portal_app_runtime");
    expect(result.portalApp.login.surface).toBe("member_portal");
    expect(result.portalApp.hierarchy.blockCount).toBe(result.published.blueprint.blockInstances.length);
    expect(result.primitiveRunId).toHaveLength(36);
    expect(result.draft.status).toBe("published");
    expect(result.draft.sourceMappings.every((mapping) => mapping.portalId === PORTAL_ID)).toBe(true);
    expect(result.published.blueprint.blockInstances.map((instance) => instance.style)).toEqual(
      draft.blueprint.blockInstances.map((instance) => instance.style),
    );
    expect(result.portalInstance.blueprintId).toBe(result.published.blueprint.blueprintId);
    expect(result.draft.metricContracts.every((contract) => contract.recordState === "persisted")).toBe(true);
    expect(validation.ok).toBe(true);
    expect(transitions.map((transition) => transition.transitionType)).toEqual(["portal.instantiated"]);
    expect(transitions[0]?.metadata.primitiveId).toBe("accelerator.portal.instantiate_solution");
  });
});

function buildPublishReadyDraft(generatedAt: string) {
  const draft = buildClientPortalSolutionDraft({
    tenantId: TENANT_ID,
    actorUserId: USER_ID,
    solutionSlug: "client-portal",
    sourceKinds: ["manual"],
    selectedWidgetIds: ["venture_summary"],
    generatedAt,
  });
  return updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: USER_ID,
    update: {
      sourceMappings: [buildPortalSourceMapping({
        tenantId: TENANT_ID,
        sourceKind: "manual",
        objectClass: "client",
        fieldMappings: VENTURE_SUMMARY_SOURCE_FIELDS,
      })],
      updatedAt: generatedAt,
    },
  });
}

function firstSourceMappingId(draft: ReturnType<typeof buildClientPortalSolutionDraft>) {
  const sourceMappingId = draft.sourceMappings[0]?.mappingId;
  if (!sourceMappingId) throw new Error("Expected publish-ready draft to include a source mapping.");
  return sourceMappingId;
}

function connectedManualBinding(sourceMappingId: string) {
  return {
    bindingId: "connector_binding_manual_clients",
    sourceKind: "manual" as const,
    displayName: "Manual client intake",
    connectionState: "connected" as const,
    primitiveRoute: "accelerator.source.capture" as const,
    metadata: {
      configuredBy: USER_ID,
      sourceRef: "manual://clients",
      sourceMappingId,
    },
  };
}

function buildAuthContext(): TenantMembershipContext {
  return {
    user: {
      id: USER_ID,
      email: "operator@example.com",
    },
    supabase: {},
    tenant: {
      id: TENANT_ID,
      slug: "bfn-uoft",
      name: "BFN UofT",
      ownerUserId: USER_ID,
      status: "active",
      hostname: "bfn-uoft.lvh.me",
      domainKind: "subdomain",
      isPrimary: true,
    },
    tenantRole: "admin",
    isPlatformAdmin: false,
  } as TenantMembershipContext;
}
