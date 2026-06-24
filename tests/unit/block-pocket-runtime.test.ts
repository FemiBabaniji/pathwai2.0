import { describe, expect, it } from "vitest";
import {
  auditAcceleratorBlockPocketRuntime,
  buildAcceleratorBlockPocketRuntimeIndex,
  clearAcceleratorBlockPocketRuntimeCache,
  routeAcceleratorBlockPockets,
} from "@/lib/accelerator/block-pocket-runtime";
import { buildBlockPocketMcpRouteResponse } from "@/lib/accelerator/block-pocket-mcp-primitives";
import { createPolicyScopedBlockPocketMcpPortalLoader } from "@/lib/accelerator/block-pocket-mcp-primitives";
import { createDurableBlockPocketMcpPortalLoader } from "@/lib/accelerator/block-pocket-mcp-durable-loader";
import { createSupabaseAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine/supabase-store";
import {
  createDurableBlockPocketMcpScopeAuthorizer,
  signBlockPocketMcpScopeAuthorization,
} from "@/lib/accelerator/block-pocket-mcp-scope-authorization";
import {
  buildAcceleratorMcpTransportStrategy,
  buildAcceleratorPrimitiveMcpListChangedNotification,
  createPrimitiveDbContext,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";
import { evaluateAcceleratorPrimitivePolicy } from "@/lib/accelerator/primitives/policy";
import { ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS } from "@/lib/accelerator/block-pocket-security";
import { notifyAcceleratorPrimitiveProcessCacheInvalidation } from "@/lib/accelerator/primitives";
import {
  createAcceleratorBlockPocketSourceContext,
  createAcceleratorBlockPocketTestDataPack,
} from "./accelerator-block-pocket-fixture";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";
import { createSupabaseMock } from "../helpers/supabase";

const TEST_MCP_SCOPE_AUTH_SECRET = "test-mcp-scope-auth-secret-0000000000000000";

function buildMcpScopeAuthorization(
  scope: { tenantId: string; portalId: string; releaseId: string },
  overrides: { expiresAt?: string; issuedAt?: string } = {},
) {
  const issuedAt = overrides.issuedAt ?? new Date().toISOString();
  const expiresAt = overrides.expiresAt ?? new Date(Date.parse(issuedAt) + 60_000).toISOString();
  return signBlockPocketMcpScopeAuthorization({
    actorId: "mcp-authorized",
    expiresAt,
    issuedAt,
    scope,
    secret: TEST_MCP_SCOPE_AUTH_SECRET,
    subjectUserId: "member-1",
  });
}

function authorizeMcpScope() {
  return {
    authorizePortalScope: async ({ authorization }: { authorization: { actorId: string; subjectUserId: string } }) => ({
      actorId: authorization.actorId,
      subjectUserId: authorization.subjectUserId,
    }),
  };
}

describe("accelerator block pocket runtime", () => {
  it("caches sealed indexes by deterministic input hash", () => {
    clearAcceleratorBlockPocketRuntimeCache();
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = createAcceleratorBlockPocketSourceContext();
    const first = buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext });
    const second = buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext });

    expect(first.cacheStatus).toBe("miss");
    expect(second.cacheStatus).toBe("hit");
    expect(second.cacheKey).toBe(first.cacheKey);
    expect(auditAcceleratorBlockPocketRuntime({ dataPack, sourceContext, useCache: false }).validHierarchy).toBe(true);
  });

  it("evicts MCP block-pocket cache when primitive cache tags invalidate", () => {
    clearAcceleratorBlockPocketRuntimeCache();
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = createAcceleratorBlockPocketSourceContext();

    expect(buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext }).cacheStatus).toBe("miss");
    expect(buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext }).cacheStatus).toBe("hit");

    notifyAcceleratorPrimitiveProcessCacheInvalidation(["accelerator-block-pocket-index:tenant-1:portal-1"]);

    expect(buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext }).cacheStatus).toBe("miss");
  });

  it("redacts secrets and caps source chunk content before routing", () => {
    clearAcceleratorBlockPocketRuntimeCache();
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = createAcceleratorBlockPocketSourceContext();
    sourceContext.chunks?.push({
      title: "secret chunk",
      kind: "text",
      href: "/secret.txt",
      contextId: "context-secret",
      chunkId: "secret",
      chunkIndex: 8,
      uploadedAt: "2026-05-13T10:00:00.000Z",
      content: `api_key=sk-12345678901234567890 ${"x".repeat(ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS.maxChunkContentChars + 500)}`,
      metadata: { secret: "bearer abcdefghijklmnop" },
    });

    const route = routeAcceleratorBlockPockets({ dataPack, sourceContext, query: "secret latest", useCache: false });
    const rendered = JSON.stringify(route);

    expect(rendered).not.toContain("sk-12345678901234567890");
    expect(rendered).not.toContain("abcdefghijklmnop");
    expect(rendered).toContain("[redacted]");
    expect(route.cache.status).toBe("bypass");
  });

  it("rejects payloads that exceed the runtime security envelope", () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = {
      summaryText: "x".repeat(ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS.maxPayloadChars + 1),
      sourcesUsed: [],
      chunks: [],
    };

    expect(() => buildAcceleratorBlockPocketRuntimeIndex({ dataPack, sourceContext })).toThrow(/payload limit/);
  });

  it("requires server-side portal loading for production MCP calls", async () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = createAcceleratorBlockPocketSourceContext();

    await expect(buildBlockPocketMcpRouteResponse({
      dataPack,
      query: "latest deck",
    }, {
      allowInlineDataPack: false,
    })).rejects.toThrow("server-side portal context loading");

    const scope = {
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
    };
    const route = await buildBlockPocketMcpRouteResponse({
      scope,
      authorization: buildMcpScopeAuthorization(scope),
      query: "latest deck",
      maxPockets: 2,
    }, {
      ...authorizeMcpScope(),
      allowInlineDataPack: false,
      loadPortalContext: async (scope) => {
        expect(scope).toEqual({ tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" });
        return { dataPack, sourceContext };
      },
    });

    expect(route.query).toBe("latest deck");
    expect(route.count).toBeGreaterThan(0);
    expect(route.retrievalPlan).toMatchObject({
      intent: "mcp_context",
      scope: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        actorClass: "mcp",
        surface: "mcp",
      },
      outputs: {
        blockPockets: true,
        documentChunks: true,
        citations: true,
      },
    });
  });

  it("rejects caller-supplied source context for production MCP scoped calls", async () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();

    await expect(buildBlockPocketMcpRouteResponse({
      scope: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        releaseId: "release-1",
      },
      sourceContext: createAcceleratorBlockPocketSourceContext(),
    }, {
      allowInlineDataPack: false,
      loadPortalContext: async () => ({ dataPack }),
    })).rejects.toThrow("server-side source context loading");
  });

  it("rejects scoped MCP calls before privileged loading when caller authorization is missing", async () => {
    const scope = {
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
    };
    let loaded = false;

    await expect(buildBlockPocketMcpRouteResponse({
      scope,
      query: "latest deck",
    }, {
      allowInlineDataPack: false,
      loadPortalContext: async () => {
        loaded = true;
        return {
          dataPack: createAcceleratorBlockPocketTestDataPack(),
          sourceContext: createAcceleratorBlockPocketSourceContext(),
        };
      },
    })).rejects.toThrow("caller authorization before portal context loading");
    expect(loaded).toBe(false);
  });

  it("authorizes durable MCP scope loading through signed subject and portal relationship policy", async () => {
    const db = createSupabaseMock((query) => {
      const portalId = query.filters.find((filter) => filter.column === "portal_id")?.value;
      if (query.table === "accelerator_portal_instances") {
        return {
          data: {
            runtime_state: "published",
            access_policy_json: {
              allowTenantAdmins: false,
              requiredRelationship: { relation: "can_read", objectType: "portal_object" },
            },
          },
        };
      }
      if (query.table === "tenant_members") return { data: null };
      if (query.table === "tenant_relationship_tuples") {
        return portalId === "portal-1"
          ? { data: [{ relation: "can_read", expires_at: null }] }
          : { data: [] };
      }
      return { data: null };
    });
    const scope = { tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" };
    const authorizer = createDurableBlockPocketMcpScopeAuthorizer(db as never, TEST_MCP_SCOPE_AUTH_SECRET);

    await expect(authorizer({
      authorization: buildMcpScopeAuthorization(scope),
      scope,
    })).resolves.toEqual({ actorId: "mcp-authorized", subjectUserId: "member-1" });

    const wrongPortalScope = { ...scope, portalId: "portal-2" };
    await expect(authorizer({
      authorization: buildMcpScopeAuthorization(scope),
      scope: wrongPortalScope,
    })).rejects.toThrow("signature is invalid");
    await expect(authorizer({
      authorization: buildMcpScopeAuthorization(wrongPortalScope),
      scope: wrongPortalScope,
    })).rejects.toThrow("denied by portal access policy");

    await expect(authorizer({
      authorization: buildMcpScopeAuthorization(scope, {
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      }),
      scope,
    })).rejects.toThrow("maximum allowed TTL");

    const futureIssuedAt = new Date(Date.now() + 2 * 60 * 1000).toISOString();
    await expect(authorizer({
      authorization: buildMcpScopeAuthorization(scope, {
        issuedAt: futureIssuedAt,
        expiresAt: new Date(Date.parse(futureIssuedAt) + 60_000).toISOString(),
      }),
      scope,
    })).rejects.toThrow("issue time is invalid");
  });

  it("rejects inline data packs for scoped MCP calls even when local inline mode is enabled", async () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const sourceContext = createAcceleratorBlockPocketSourceContext();

    await expect(buildBlockPocketMcpRouteResponse({
      dataPack,
      scope: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        releaseId: "release-1",
      },
      query: "latest deck",
    }, {
      allowInlineDataPack: true,
      loadPortalContext: async () => ({ dataPack, sourceContext }),
    })).rejects.toThrow("server-side data pack loading");
  });

  it("requires server-loaded source context for scoped MCP calls", async () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const scope = {
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
    };

    await expect(buildBlockPocketMcpRouteResponse({
      scope,
      authorization: buildMcpScopeAuthorization(scope),
      query: "latest deck",
    }, {
      ...authorizeMcpScope(),
      allowInlineDataPack: false,
      loadPortalContext: async () => ({ dataPack }),
    })).rejects.toThrow("server-side source context loading");
  });

  it("loads production MCP portal context through primitive DB policy context", async () => {
    const dataPack = createAcceleratorBlockPocketTestDataPack();
    const actor = { actorId: "mcp-1", actorClass: "mcp" as const, tenantId: "tenant-1", portalId: "portal-1" };
    const scope = { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "mcp" as const };
    const policy = evaluateAcceleratorPrimitivePolicy({
      actor,
      scope,
      contract: getAcceleratorPrimitiveContract("accelerator.route.mcp_context"),
    });
    const context = createPrimitiveDbContext({
      actor,
      scope,
      serviceRoleClient: { from: () => ({}) } as never,
      routeFamily: "mcp",
      policy,
    });
    const loadPortalContext = createPolicyScopedBlockPocketMcpPortalLoader(context, (_db, loadedScope) => {
      expect(loadedScope).toEqual({ tenantId: "tenant-1", portalId: "portal-1", releaseId: "release-1" });
      return { dataPack };
    });

    await expect(buildBlockPocketMcpRouteResponse({
      scope: { tenantId: "tenant-1", portalId: "portal-2", releaseId: "release-1" },
      authorization: buildMcpScopeAuthorization({ tenantId: "tenant-1", portalId: "portal-2", releaseId: "release-1" }),
      query: "deck",
    }, {
      ...authorizeMcpScope(),
      allowInlineDataPack: false,
      loadPortalContext,
    })).rejects.toThrow("scope does not match");
  });

  it("loads release-scoped production MCP portal context from durable state-engine rows", async () => {
    const harness = createStatefulSupabaseStateEngineDb();
    const store = createSupabaseAcceleratorStateEngineStore(harness.db as never);
    const tenantId = "tenant-real";
    const portalId = "portal-real";
    const releaseId = "release-real";
    await store.recordPortalInstance({
      schema: "accelerator.portal_instance",
      version: 1,
      portalInstanceId: "portal_instance_real",
      tenantId,
      portalId,
      solutionId: "solution-real",
      solutionSlug: "client-portal",
      blueprintId: "blueprint-real",
      blueprintReleaseId: releaseId,
      runtimeState: "published",
      accessPolicy: {
        schema: "accelerator.portal_instance_access_policy",
        version: 1,
        mode: "selected_users",
        loginSurface: "member_portal",
        allowTenantAdmins: false,
        selectedUserIds: ["member-1"],
        requiredRelationship: { relation: "can_read", objectType: "portal_object" },
        createdFrom: "operator_selection",
      },
      selectedUserCount: 1,
      appRuntime: null,
      instantiatedBy: "operator-1",
      instantiatedAt: "2026-05-18T10:00:00.000Z",
    });
    await store.recordReleaseGraph({
      schema: "accelerator.release_graph",
      version: 1,
      releaseGraphId: "release_graph_real",
      tenantId,
      portalId,
      releaseId,
      nodes: [],
      boundAt: "2026-05-18T10:00:00.000Z",
    });
    await store.recordSourceEvent({
      schema: "accelerator.source_event",
      version: 1,
      sourceEventId: "source_event_real",
      sourceKind: "portal_form",
      sourceConnectorId: "source_connector.portal_form",
      sourceConnectorVersion: "2026-05-16.1",
      tenantId,
      portalId,
      externalId: "form-1",
      occurredAt: "2026-05-18T10:05:00.000Z",
      acceptedAt: "2026-05-18T10:05:02.000Z",
      payloadHash: "a".repeat(64),
      idempotencyKey: "portal-form-real",
	      rawPayloadRef: null,
	      normalizedPayload: {
	        companyName: "Northstar Health",
	        oneLiner: "Clinical operations software with real source rows.",
	        email: "founder.private@example.com",
	        phone: "+1-555-0100",
	      },
	    });
    await store.recordSourceEvent({
      schema: "accelerator.source_event",
      version: 1,
      sourceEventId: "source_event_stale",
      sourceKind: "portal_form",
      sourceConnectorId: "source_connector.portal_form",
      sourceConnectorVersion: "2026-05-16.1",
      tenantId,
      portalId,
      externalId: "form-stale",
      occurredAt: "2026-05-17T10:05:00.000Z",
      acceptedAt: "2026-05-17T10:05:02.000Z",
      payloadHash: "b".repeat(64),
      idempotencyKey: "portal-form-stale",
      rawPayloadRef: null,
      normalizedPayload: { companyName: "Stale Health" },
    });
    await store.recordPortalObject({
      schema: "accelerator.portal_object",
      versionSchema: 1,
      objectId: "client_real",
      tenantId,
      portalId,
      objectClass: "client",
      lifecycleState: "active",
	      sourceIdentities: [],
	      canonicalFields: {
	        companyName: "Northstar Health",
	        oneLiner: "Clinical operations software with real source rows.",
	        email: "founder.private@example.com",
	      },
      derivedFields: {},
      version: 1,
      headHash: "head-real",
    });
    await store.recordPortalObject({
      schema: "accelerator.portal_object",
      versionSchema: 1,
      objectId: "client_stale",
      tenantId,
      portalId,
      objectClass: "client",
      lifecycleState: "active",
      sourceIdentities: [],
      canonicalFields: { companyName: "Stale Health" },
      derivedFields: {},
      version: 1,
      headHash: "head-stale",
    });
    await store.recordPortalObjectEvent({
      objectEventId: "object_event_real",
      eventType: "patched",
      tenantId,
      portalId,
      objectId: "client_real",
      objectClass: "client",
      sourceEventId: "source_event_real",
      primitiveRunId: "primitive_run_real",
      releaseId,
      previousHeadHash: null,
      nextHeadHash: "head-real",
      occurredAt: "2026-05-18T10:06:00.000Z",
      patch: {
        canonicalFields: { companyName: "Northstar Health" },
        objectSnapshot: {
          schema: "accelerator.portal_object",
          versionSchema: 1,
          objectId: "client_real",
          tenantId,
          portalId,
          objectClass: "client",
          lifecycleState: "active",
	          sourceIdentities: [],
	          canonicalFields: {
	            companyName: "Northstar Health",
	            oneLiner: "Clinical operations software with real source rows.",
	            email: "founder.private@example.com",
	          },
          derivedFields: {},
          version: 1,
          headHash: "head-real",
        },
      },
    });
    await store.recordObjectProjection({
      schema: "accelerator.object_projection",
      version: 1,
      projectionId: "projection_real",
      channel: "object_projection.widget",
      tenantId,
      portalId,
      sourceEventId: "source_event_real",
      objectId: "client_real",
      primitiveRunId: "primitive_run_real",
      releaseId,
      status: "succeeded",
      freshnessAt: "2026-05-18T10:07:00.000Z",
      staleAt: null,
      failedAt: null,
      staleReason: null,
      outputRef: "widget:client_real",
    });
    await store.recordPortalObject({
      schema: "accelerator.portal_object",
      versionSchema: 1,
      objectId: "client_real",
      tenantId,
      portalId,
      objectClass: "client",
      lifecycleState: "archived",
      sourceIdentities: [{
        identityKind: "domain",
        sourceKind: "portal_form",
        sourceEventId: "source_event_real",
        externalId: "form-release-b",
        value: "release-b.example",
        confidence: "candidate",
      }],
      canonicalFields: {
        companyName: "Release B Health",
        oneLiner: "This later release must not leak into release-real MCP.",
      },
      derivedFields: {},
      version: 2,
      headHash: "head-release-2",
    });

	    const loaded = await createDurableBlockPocketMcpPortalLoader(harness.db as never)({ tenantId, portalId, releaseId });
	
	    expect(loaded.dataPack.fleet).toMatchObject({ id: tenantId, slug: portalId });
	    expect(loaded.dataPack.startup).toMatchObject({
	      name: "Northstar Health",
	    });
    expect(loaded.dataPack.founder.email).toBeNull();
    expect(loaded.sourceContext?.chunks?.map((chunk) => chunk.href)).toEqual(expect.arrayContaining([
      "source-event:source_event_real",
      "portal-object:client_real",
	    ]));
	    expect(loaded.sourceContext?.summaryText).not.toContain("Stale Health");
	    expect(loaded.sourceContext?.summaryText).not.toContain("Release B Health");
	    expect(loaded.sourceContext?.summaryText).not.toContain("release-b.example");
	    expect(loaded.sourceContext?.summaryText).not.toContain("head-release-2");
    const loadedSourceContextText = JSON.stringify(loaded.sourceContext);
    expect(loadedSourceContextText).not.toContain("founder.private@example.com");
    expect(loadedSourceContextText).not.toContain("+1-555-0100");
    expect(loadedSourceContextText).toContain("redactedFieldKeys");
	  });

  it("declares MCP transport and list-changed release notifications", () => {
    expect(buildAcceleratorMcpTransportStrategy()).toMatchObject({
      local: { transport: "stdio" },
      remote: { transport: "http-oauth", authRequired: true, rateLimitRequired: true },
    });
    expect(buildAcceleratorPrimitiveMcpListChangedNotification({
      reason: "primitive_release_changed",
      generatedAt: "2026-05-16T00:00:00.000Z",
    })).toMatchObject({
      method: "notifications/resources/list_changed",
      params: {
        reason: "primitive_release_changed",
        releaseId: expect.stringContaining("accelerator-release"),
      },
    });
  });
});
