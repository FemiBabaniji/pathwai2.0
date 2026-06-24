import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  assertClientPortalDraftReadyForPublish,
  bindClientPortalSolutionDraftToPortal,
  buildClientPortalSolutionDraft,
  loadClientPortalSolutionDraft,
  updateClientPortalSolutionDraftFromEditor,
} from "@/lib/accelerator/solutions";
import { buildPortalSourceMapping, type PortalSourceFieldMapping } from "@/lib/accelerator/portal-builder";
import { resolveClientPortalPublishConnectorBindings } from "@/lib/accelerator/solutions/client-portal/connectors";
import { toSolutionDesignRow } from "@/lib/accelerator/solutions/client-portal/row-codec";
import { createSupabaseMock } from "../helpers/supabase";

const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const PORTAL_ID = "33333333-3333-4333-8333-333333333333";
const VENTURE_SUMMARY_FIELDS = [
  { sourceField: "startup_name", objectField: "startup.name", required: true, identity: true },
  { sourceField: "startup_one_liner", objectField: "startup.oneLiner", required: true, identity: false },
] as const satisfies readonly PortalSourceFieldMapping[];

describe("client portal publish guards", () => {
  it("rejects connector bindings that only match by source kind", () => {
    const draft = buildPublishReadyDraft();

    expect(() => assertClientPortalDraftReadyForPublish({
      draft,
      connectorBindings: [{
        bindingId: "connector_binding_manual_clients",
        sourceKind: "manual",
        displayName: "Manual client intake",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          configuredBy: USER_ID,
          sourceRef: "manual://clients",
        },
      }],
    })).toThrow("manual has no connector binding");
  });

  it("remaps provided connector bindings to the portal-bound source mapping ids", () => {
    const draft = buildPublishReadyDraft();
    const originalMappingId = firstSourceMappingId(draft);
    const bound = bindClientPortalSolutionDraftToPortal({
      draft,
      portalId: PORTAL_ID,
      connectorBindings: [{
        bindingId: "connector_binding_manual_clients",
        sourceKind: "manual",
        displayName: "Manual client intake",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
        metadata: {
          configuredBy: USER_ID,
          sourceMappingId: originalMappingId,
          sourceRef: "manual://clients",
        },
      }],
      boundAt: "2026-05-16T12:30:00.000Z",
    });

    expect(bound.sourceMappings[0]?.mappingId).not.toBe(originalMappingId);
    expect(bound.connectorBindings[0]?.metadata?.sourceMappingId).toBe(bound.sourceMappings[0]?.mappingId);
    expect(bound.validation.ok).toBe(true);
  });

  it("fails closed when persisted solution status is unknown", async () => {
    const draft = buildPublishReadyDraft();
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_solution_design_sessions" && state.action === "select") {
        return { data: { ...toSolutionDesignRow(draft), status: "migrating" } };
      }
      return { data: null };
    });

    await expect(loadClientPortalSolutionDraft({
      db: db as never,
      tenantId: TENANT_ID,
      solutionSlug: draft.solutionSlug,
    })).rejects.toThrow("Unknown client portal solution status: migrating");
  });

  it("rejects request-attested connector readiness that is not saved on the draft", async () => {
    const draft = buildPublishReadyDraft();
    const db = createSupabaseMock(() => ({ data: [], error: null }));

    await expect(resolveClientPortalPublishConnectorBindings({
      db: db as never,
      draft,
      portalId: PORTAL_ID,
      requestConnectorBindings: [connectedManualBinding(firstSourceMappingId(draft))],
    })).rejects.toThrow("request-provided connector readiness is not trusted");
  });

  it("uses durable connector rows over request state for publish readiness", async () => {
    const draft = withConnectorBinding(buildPublishReadyDraft());
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_solution_connector_bindings" && state.action === "select") {
        return { data: [{
          binding_id: "connector_binding_manual_clients",
          tenant_id: TENANT_ID,
          portal_id: PORTAL_ID,
          solution_id: draft.solutionId,
          source_kind: "manual",
          display_name: "Manual client intake",
          connection_state: "needs_credentials",
          primitive_route: "accelerator.source.capture",
          credentials_ref: null,
          health_json: {
            configuredBy: USER_ID,
            sourceMappingId: firstSourceMappingId(draft),
            sourceRef: "manual://clients",
          },
          readiness_json: { productionConnected: false },
        }] };
      }
      return { data: [], error: null };
    });

    await expect(resolveClientPortalPublishConnectorBindings({
      db: db as never,
      draft,
      portalId: PORTAL_ID,
      requestConnectorBindings: draft.connectorBindings,
    })).rejects.toThrow("durable connector readiness is not production connected");
  });

  it("requires durable readiness rows for external connector sources", async () => {
    const draft = withConnectorBinding(buildPublishReadyDraft("airtable"));
    const db = createSupabaseMock(() => ({ data: [], error: null }));

    await expect(resolveClientPortalPublishConnectorBindings({
      db: db as never,
      draft,
      portalId: PORTAL_ID,
      requestConnectorBindings: draft.connectorBindings,
    })).rejects.toThrow("requires durable connector readiness for external sources: airtable");
  });

  it("rejects durable external connector rows without explicit positive readiness", async () => {
    const draft = withConnectorBinding(buildPublishReadyDraft("airtable"));
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_solution_connector_bindings" && state.action === "select") {
        return { data: [durableAirtableRow(draft, { readiness_json: {} })] };
      }
      return { data: [], error: null };
    });

    await expect(resolveClientPortalPublishConnectorBindings({
      db: db as never,
      draft,
      portalId: PORTAL_ID,
      requestConnectorBindings: draft.connectorBindings,
    })).rejects.toThrow("airtable durable connector readiness is not production connected");
  });

  it("accepts durable tenant-owned external connector readiness with credentials", async () => {
    const draft = withConnectorBinding(buildPublishReadyDraft("airtable"));
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_solution_connector_bindings" && state.action === "select") {
        return { data: [durableAirtableRow(draft)] };
      }
      return { data: [], error: null };
    });

    await expect(resolveClientPortalPublishConnectorBindings({
      db: db as never,
      draft,
      portalId: PORTAL_ID,
      requestConnectorBindings: draft.connectorBindings,
    })).resolves.toMatchObject([{
      sourceKind: "airtable",
      connectionState: "connected",
      metadata: {
        credentialsRef: "vault://airtable/client-base",
        sourceMappingId: firstSourceMappingId(draft),
      },
    }]);
  });

  it("locks durable connector readiness writes behind service-role RLS", () => {
    const migrationSql = [
      "supabase/migrations/179_accelerator_mipad_object_system.sql",
      "supabase/migrations/196_accelerator_connector_readiness_rls.sql",
    ].map((file) => readFileSync(file, "utf8")).join("\n");
    const writePolicies = migrationSql.match(/CREATE POLICY accelerator_solution_connector_bindings_write_access[\s\S]*?;/g) ?? [];

    expect(writePolicies.length).toBeGreaterThan(0);
    expect(writePolicies.every((policy) => (
      policy.includes("USING (false)")
      && policy.includes("WITH CHECK (false)")
      && !policy.includes("user_has_tenant_role")
    ))).toBe(true);
  });
});

function buildPublishReadyDraft(sourceKind: "manual" | "airtable" = "manual") {
  const draft = buildClientPortalSolutionDraft({
    tenantId: TENANT_ID,
    actorUserId: USER_ID,
    solutionSlug: "client-portal",
    sourceKinds: [sourceKind],
    selectedWidgetIds: ["venture_summary"],
    generatedAt: "2026-05-16T12:25:00.000Z",
  });
  return updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: USER_ID,
    update: {
      sourceMappings: [buildPortalSourceMapping({
        tenantId: TENANT_ID,
        sourceKind,
        objectClass: "client",
        fieldMappings: VENTURE_SUMMARY_FIELDS,
      })],
      updatedAt: "2026-05-16T12:26:00.000Z",
    },
  });
}

function withConnectorBinding(draft: ReturnType<typeof buildClientPortalSolutionDraft>) {
  return updateClientPortalSolutionDraftFromEditor({
    draft,
    actorUserId: USER_ID,
    update: {
      connectorBindings: [draft.sourceMappings[0]?.sourceKind === "airtable"
        ? connectedAirtableBinding(firstSourceMappingId(draft))
        : connectedManualBinding(firstSourceMappingId(draft))],
      updatedAt: "2026-05-16T12:27:00.000Z",
    },
  });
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
      sourceMappingId,
      sourceRef: "manual://clients",
    },
  };
}

function connectedAirtableBinding(sourceMappingId: string) {
  return {
    bindingId: "connector_binding_airtable_clients",
    sourceKind: "airtable" as const,
    displayName: "Clients Airtable",
    connectionState: "connected" as const,
    primitiveRoute: "accelerator.source.capture" as const,
    metadata: {
      configuredBy: USER_ID,
      credentialsRef: "vault://airtable/client-base",
      sourceMappingId,
    },
  };
}

function durableAirtableRow(
  draft: ReturnType<typeof buildClientPortalSolutionDraft>,
  overrides: Record<string, unknown> = {},
) {
  return {
    binding_id: "connector_binding_airtable_clients",
    tenant_id: TENANT_ID,
    portal_id: PORTAL_ID,
    solution_id: draft.solutionId,
    source_kind: "airtable",
    display_name: "Clients Airtable",
    connection_state: "connected",
    primitive_route: "accelerator.source.capture",
    credentials_ref: "vault://airtable/client-base",
    health_json: {
      configuredBy: USER_ID,
      sourceMappingId: firstSourceMappingId(draft),
      status: "healthy",
    },
    readiness_json: {
      productionConnected: true,
      checkedAt: "2026-05-16T12:28:00.000Z",
    },
    ...overrides,
  };
}

function firstSourceMappingId(draft: ReturnType<typeof buildClientPortalSolutionDraft>) {
  const sourceMappingId = draft.sourceMappings[0]?.mappingId;
  if (!sourceMappingId) throw new Error("Expected publish-ready draft to include a source mapping.");
  return sourceMappingId;
}
