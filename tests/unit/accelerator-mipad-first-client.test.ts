import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AcceleratorMipadWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorMipadWorkspacePageView";
import {
  MIPAD_DASHBOARD_BLOCKS,
  MIPAD_PRIMITIVE_CONTRACTS,
  MIPAD_RELEASE_ID,
  MIPAD_SOLUTION_TYPE,
  assertMipadEndToEndFlowStructurallyReady,
  assertMipadExternalConnectorsReady,
  assertMipadPortalManageable,
  buildMipadEndToEndFlow,
  buildMipadOperatorTenantSecurityContext,
  buildMipadMcpResourcePayload,
  buildMipadPortalManagementState,
  evaluateMipadAccess,
  listMipadMcpResourceDefinitions,
} from "@/lib/accelerator/mipad";
import { buildAcceleratorMipadWorkspacePageData } from "@/lib/accelerator/workspace-pages/mipad-data";
import { ACCELERATOR_PORTAL_OBJECT_CLASSES } from "@/lib/accelerator/object-system";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

describe("accelerator MIPAD first-client flow", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("creates a structurally ready honoree portfolio fixture flow through objects, primitives, projections, and MCP", () => {
    const flow = assertMipadEndToEndFlowStructurallyReady(buildMipadEndToEndFlow({
      generatedAt: "2026-05-16T12:10:00.000Z",
    }));
    const management = assertMipadPortalManageable(buildMipadPortalManagementState(flow));
    const honoree = flow.honorees[0];
    const operatorSecurityContext = buildMipadOperatorTenantSecurityContext({
      userId: "operator-1",
      email: "operator@mipad.test",
      role: "admin",
      mfaSatisfied: true,
    });
    const readinessResource = buildMipadMcpResourcePayload({
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/${honoree.fixture.honoreeId}/readiness`,
      flow,
      securityContext: operatorSecurityContext,
    });

    expect(ACCELERATOR_PORTAL_OBJECT_CLASSES).toEqual(expect.arrayContaining([
      "honoree_member",
      "event",
      "speaker_profile",
      "nomination",
      "document_asset",
      "sponsor_client",
    ]));
    expect(flow.portal).toMatchObject({
      solutionType: MIPAD_SOLUTION_TYPE,
      portalMode: "portfolio_space",
      primaryObjectClass: "honoree_member",
      status: "published",
      workspacePath: "/mipad/dashboard/solutions/mipad-honoree-portfolio",
    });
    expect(assertMipadExternalConnectorsReady(flow.connectorBindings)).toHaveLength(6);
    expect(MIPAD_DASHBOARD_BLOCKS.every((block) => block.ownsCanonicalData === false)).toBe(true);
    expect(MIPAD_PRIMITIVE_CONTRACTS.map((contract) => contract.functionId)).toEqual([
      "mipad.source.capture",
      "mipad.source.normalize_honoree",
      "mipad.object.resolve_honoree_identity",
      "mipad.object.patch_profile",
      "mipad.document.classify_asset",
      "mipad.readiness.compute_honoree",
      "mipad.nudge.plan_missing_context",
      "mipad.speaker.compute_readiness",
      "mipad.context.refresh_ai_projection",
    ]);
    expect(flow.honorees.every((entry) => entry.sourceEvent.tenantId === flow.portal.tenantId)).toBe(true);
    expect(flow.honorees.every((entry) => entry.object.objectClass === "honoree_member")).toBe(true);
    expect(flow.honorees.every((entry) => entry.primitiveRuns.every((run) => (
      run.status === "succeeded"
      && run.idempotencyKey.length > 20
      && run.cacheTags.length > 0
      && run.policyDecision.allowed
    )))).toBe(true);
    expect(flow.honorees.every((entry) => entry.projections.some((projection) => projection.channel === "object_projection.block_pocket"))).toBe(true);
    expect(flow.honorees.every((entry) => entry.projections.every((projection) => projection.releaseId === MIPAD_RELEASE_ID))).toBe(true);
    expect(readinessResource).toMatchObject({
      schema: "accelerator.tenant_portal.fixture_mcp_resource",
      kind: "readiness",
      tenantId: flow.portal.tenantId,
      tenantSlug: flow.portal.tenantSlug,
      portalId: flow.portal.portalId,
      releaseId: flow.release.releaseId,
      contextSource: "fixture_flow",
      serverLoadedContextOnly: false,
      productionReady: false,
      readinessMode: "fixture_context_only",
      access: { tenantScoped: true, permissionClass: "accelerator.object_projection.read", policyDecision: "allow" },
    });
    expect(JSON.stringify(readinessResource)).toContain("sourceEventId");
    expect(JSON.stringify(readinessResource)).toContain("primitiveRunId");
    expect(management.actions).toEqual(expect.arrayContaining([
      "configure_external_sources",
      "rollback_release",
      "replay_source_event",
      "rerun_primitive",
      "inspect_mcp_context",
    ]));
    expect(management.accessMatrix.memberEntry.every((decision) => decision.allowed)).toBe(true);
    expect(management.accessMatrix.tenantOperator.every((decision) => decision.allowed)).toBe(true);
    expect(management.accessMatrix.superTenant.every((decision) => decision.allowed)).toBe(true);
    const localFixtureResources = listMipadMcpResourceDefinitions({ includeLocalFixtureResources: true });
    expect(localFixtureResources.map((resource) => resource.uriTemplate)).toEqual(expect.arrayContaining([
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/solution/honoree-portfolio",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/timeline",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/readiness",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/honorees/{honoreeId}/documents",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/events/recognition-week-2026",
      "mcp://accelerator/tenants/{tenantId}/portals/{portalId}/speaker-bureau/{honoreeId}",
    ]));
    expect(localFixtureResources.some((resource) => resource.name.includes("mipad"))).toBe(false);
    expect(listMipadMcpResourceDefinitions()).toEqual([]);
    expect(() => buildMipadMcpResourcePayload({
      contextSource: "durable_server_loader",
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/${honoree.fixture.honoreeId}/readiness`,
      flow,
      securityContext: operatorSecurityContext,
    })).toThrow("durable MCP resource loader");
  });

  it("provisions the MIPAD tenant, portal, connectors, source events, objects, runs, and projections in the database", async () => {
    const supabase = createMipadProvisionDb();
    getDemoAdminClientMock.mockReturnValue(supabase);
    const { provisionMipadTenantDatabaseFlow } = await import("@/lib/accelerator/mipad/database");
    const result = await provisionMipadTenantDatabaseFlow({
      createdBy: "00000000-0000-4000-8000-000000000001",
      generatedAt: "2026-05-16T12:10:00.000Z",
    });

    expect(result.tenant.id).toBe("22222222-2222-4222-8222-222222222222");
    expect(result.portal.id).toBe("33333333-3333-4333-8333-333333333333");
    expect(result.flow.portal.tenantId).toBe(result.tenant.id);
    expect(result.flow.portal.portalId).toBe(result.portal.id);
    expect(result.persisted).toMatchObject({
      connectorBindings: 6,
      sourceEvents: 3,
      portalObjects: 3,
      primitiveRuns: 27,
      objectProjections: 33,
      projectionStatuses: 33,
    });
    expect(findQuery(supabase.queries, "tenants", "insert", (query) => {
      const values = query.values as { slug?: string; settings?: Record<string, unknown>; metadata?: { mipad?: { firstClient?: boolean } } };
      return values.slug === "mipad"
        && values.metadata?.mipad?.firstClient === true
        && JSON.stringify(values.settings).includes(MIPAD_SOLUTION_TYPE);
    })).toBeTruthy();
    expect(findQuery(supabase.queries, "engagements", "insert", (query) => {
      const values = query.values as { tenant_id?: string; portal_state?: { primaryObjectClass?: string } };
      return values.tenant_id === result.tenant.id && values.portal_state?.primaryObjectClass === "honoree_member";
    })).toBeTruthy();
    expect(findQuery(supabase.queries, "accelerator_solution_releases", "upsert", (query) => {
      const values = query.values as { tenant_id?: string; portal_id?: string; release_json?: { releaseId?: string } };
      return values.tenant_id === result.tenant.id
        && values.portal_id === result.portal.id
        && values.release_json?.releaseId === MIPAD_RELEASE_ID;
    })).toBeTruthy();
    expect(findQuery(supabase.queries, "accelerator_source_events", "upsert", (query) => (
      Array.isArray(query.values)
      && query.values.length === 3
      && query.values.every((row: { tenant_id?: string; portal_id?: string }) => (
        row.tenant_id === result.tenant.id && row.portal_id === result.portal.id
      ))
    ))).toBeTruthy();
    expect(findQuery(supabase.queries, "accelerator_portal_objects", "upsert", (query) => (
      Array.isArray(query.values)
      && query.values.every((row: { object_class?: string }) => row.object_class === "honoree_member")
    ))).toBeTruthy();
    const succeededPrimitiveWrites = supabase.queries.filter((query) => {
      const values = query.values as { metadata?: { logicalRunId?: string; logicalFunctionId?: string }; status?: string } | undefined;
      return query.table === "accelerator_primitive_runs"
        && query.action === "upsert"
        && values?.status === "succeeded"
        && Boolean(values.metadata?.logicalRunId)
        && Boolean(values.metadata?.logicalFunctionId);
    });
    expect(succeededPrimitiveWrites).toHaveLength(27);
    expect(findQuery(supabase.queries, "accelerator_object_projections", "upsert", (query) => (
      Array.isArray(query.values)
      && query.values.length === 33
      && query.values.every((row: { release_id?: string }) => row.release_id === MIPAD_RELEASE_ID)
    ))).toBeTruthy();
    expect(findQuery(supabase.queries, "accelerator_projection_statuses", "upsert")).toBeTruthy();
  });

  it("keeps MIPAD portal UI decoupled from data and orchestration logic", () => {
    const mipadLibFiles = listSourceFiles("src/lib/accelerator/mipad");
    const forbiddenDataImports = mipadLibFiles.filter((file) => {
      const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      return contents.includes("from \"react\"")
        || contents.includes("from 'react'")
        || contents.includes("react-dom")
        || contents.includes("@/components/")
        || contents.includes(".tsx");
    });
    const customMipadUiFiles = [
      ...listSourceFiles("src/components"),
      ...listSourceFiles("src/app"),
    ].filter((file) => {
      const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      return /mipad|MIPAD|mipad_honoree|honoree_portfolio/.test(contents);
    });
    const uiFilesWithDataLogic = customMipadUiFiles.filter((file) => {
      const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      return contents.includes("@/lib/accelerator/mipad")
        || contents.includes("buildMipadEndToEndFlow")
        || contents.includes("buildMipadMcpResourcePayload");
    });

    expect(mipadLibFiles.every((file) => file.endsWith(".ts"))).toBe(true);
    expect(forbiddenDataImports).toEqual([]);
    expect(uiFilesWithDataLogic).toEqual([]);
    expect(customMipadUiFiles).toEqual(expect.arrayContaining([
      "src/components/dashboard/accelerator/portal-builder/PortalWidgetLibraryRail.tsx",
      "src/components/dashboard/accelerator/workspace-pages/AcceleratorMipadWorkspacePageView.tsx",
      "src/app/[tenantSlug]/dashboard/(accelerator-workspace)/_page-content/mipad-solution.tsx",
    ]));
  });

  it("renders the actual Accelerator workspace flow that matches the MIPAD solution runtime", () => {
    const data = buildAcceleratorMipadWorkspacePageData({
      actorId: "operator@mipad.test",
      generatedAt: "2026-05-16T12:10:00.000Z",
      tenantId: "22222222-2222-4222-8222-222222222222",
      tenantName: "MIPAD",
      tenantSlug: "mipad",
      solutionSlug: "mipad-honoree-portfolio",
    });
    const html = renderToStaticMarkup(createElement(AcceleratorMipadWorkspacePageView, { data }));

    expect(data.workspacePath).toBe("/mipad/dashboard/solutions/mipad-honoree-portfolio");
    expect(data.productionReady).toBe(false);
    expect(data.contextSource).toBe("fixture_flow");
    expect(JSON.stringify(data)).toContain("accelerator://tenants/22222222-2222-4222-8222-222222222222/portals");
    expect(JSON.stringify(data)).not.toContain("mipad://");
    expect(data.temporal.workflowType).toBe("accelerator.workflow.document_ingestion");
    expect(data.connectors.every((connector) => connector.readiness.productionConnected)).toBe(true);
    expect(data.gateAudits.every((gate) => gate.status === "blocked")).toBe(true);
    expect(data.gateAudits.find((gate) => gate.gateId === "gate-5-mcp")?.status).toBe("blocked");
    expect(html).toContain("MIPAD Honoree Portfolio Workspace");
    expect(html).toContain("Fixture preview");
    expect(html).toContain("Operator opens Accelerator workspace");
    expect(html).toContain("New solution");
    expect(html).toContain("PortalObjects");
    expect(html).toContain("accelerator.workflow.document_ingestion");
    expect(html).toContain("MCP hierarchy");
  });

  it("separates member entry, tenant operator, and super-tenant access semantics", () => {
    const resource = {
      tenantId: "tenant-mipad",
      portalId: "portal-mipad",
      honoreeId: "honoree_mipad_001",
    };
    const member = {
      actorKind: "member_entry" as const,
      tenantId: "tenant-mipad",
      portalId: "portal-mipad",
      honoreeId: "honoree_mipad_001",
      authLevel: "authenticated_member" as const,
    };
    const operator = {
      actorKind: "tenant_operator" as const,
      tenantId: "tenant-mipad",
      userId: "operator-1",
      tenantRole: "admin" as const,
    };
    const superTenant = {
      actorKind: "super_tenant" as const,
      userId: "platform-1",
      platformRole: "super_admin" as const,
    };

    expect(evaluateMipadAccess({
      actor: member,
      surface: "member_portal_app",
      action: "submit_profile_update",
      resource,
    })).toMatchObject({ allowed: true, redactionMode: "member_safe" });
    expect(evaluateMipadAccess({
      actor: member,
      surface: "operator_workspace",
      action: "configure_external_sources",
      resource,
    })).toMatchObject({ allowed: false, reason: "Member entry cannot use operator or super-tenant surfaces." });
    expect(evaluateMipadAccess({
      actor: { ...member, honoreeId: "honoree_mipad_002" },
      surface: "member_portal_app",
      action: "read_own_profile",
      resource,
    })).toMatchObject({ allowed: false, reason: "Member entry cannot access another honoree object." });
    expect(evaluateMipadAccess({
      actor: operator,
      surface: "operator_workspace",
      action: "publish_release",
      resource,
    })).toMatchObject({ allowed: true, redactionMode: "operator_full" });
    expect(evaluateMipadAccess({
      actor: { ...operator, tenantRole: "viewer" },
      surface: "operator_workspace",
      action: "rollback_release",
      resource,
    })).toMatchObject({ allowed: false, reason: "Tenant viewer role cannot perform operator write actions." });
    expect(evaluateMipadAccess({
      actor: operator,
      surface: "member_portal_app",
      action: "enter_portal",
      resource,
    })).toMatchObject({ allowed: false, reason: "Tenant operators must use the operator workspace or MCP operator surface." });
    expect(evaluateMipadAccess({
      actor: superTenant,
      surface: "database_provisioning",
      action: "provision_tenant",
      resource,
    })).toMatchObject({ allowed: true, redactionMode: "super_tenant_audit" });
    expect(evaluateMipadAccess({
      actor: superTenant,
      surface: "super_tenant_console",
      action: "configure_external_sources",
      resource,
    })).toMatchObject({ allowed: false, reason: "Super-tenant tenant-data-plane actions require a break-glass reason." });
    expect(evaluateMipadAccess({
      actor: { ...superTenant, breakGlassReason: "customer support ticket 42" },
      surface: "super_tenant_console",
      action: "configure_external_sources",
      resource,
    })).toMatchObject({ allowed: true, redactionMode: "super_tenant_audit" });
  });
});

function createMipadProvisionDb() {
  return createSupabaseMock((state) => {
    if (state.table === "tenants" && state.action === "select") return { data: null };
    if (state.table === "tenant_domains" && state.action === "select") return { data: [] };
    if (state.table === "tenants" && state.action === "insert") {
      return { data: { id: "22222222-2222-4222-8222-222222222222", name: "MIPAD", slug: "mipad", status: "active" } };
    }
    if (state.table === "tenant_domains" && state.action === "insert") {
      return { data: [{ tenant_id: "22222222-2222-4222-8222-222222222222", hostname: "mipad.coarray.com", is_primary: true }] };
    }
    if (state.table === "fleets" && state.action === "select") return { data: { id: "44444444-4444-4444-8444-444444444444" } };
    if (state.table === "fleets" && state.action === "insert") return { data: null };
    if (state.table === "portal_templates" && state.action === "select") return { data: null };
    if (state.table === "portal_templates" && state.action === "insert") return { data: { id: "template-1" } };
    if (state.table === "portal_template_versions" && state.action === "select") return { data: { version: 0 } };
    if (state.table === "portal_template_versions" && state.action === "insert") return { data: { id: "template-version-1" } };
    if (state.table === "portal_templates" && state.action === "update") return { data: { id: "template-1" } };
    if (state.table === "engagements" && state.action === "insert") {
      return {
        data: {
          id: "33333333-3333-4333-8333-333333333333",
          tenant_id: "22222222-2222-4222-8222-222222222222",
          slug: "mipad-honoree-portfolio",
          name: "MIPAD Honoree Portfolio",
        },
      };
    }
    if (state.action === "upsert") return { data: null };
    return { data: null };
  });
}

function listSourceFiles(root: string): string[] {
  const absoluteRoot = path.join(process.cwd(), root);
  if (!fs.existsSync(absoluteRoot)) return [];
  return fs.readdirSync(absoluteRoot, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.join(root, entry.name);
    if (entry.isDirectory()) return listSourceFiles(relativePath);
    return /\.(ts|tsx)$/.test(entry.name) ? [relativePath] : [];
  });
}
