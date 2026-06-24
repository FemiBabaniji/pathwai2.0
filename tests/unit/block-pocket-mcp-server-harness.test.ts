import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { ACCELERATOR_BLOCK_POCKET_MCP_TOOLS } from "@/lib/accelerator/block-pocket-mcp-contracts";
import { signBlockPocketMcpScopeAuthorization } from "@/lib/accelerator/block-pocket-mcp-scope-authorization";
import type {
  AcceleratorOutputCitationPacket,
  AcceleratorOutputMaterializationReceipt,
} from "@/lib/accelerator/output-plane";
import {
  ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV,
  ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS,
  authorizeAcceleratorPrimitiveFunctionMcpToolCall,
  authorizeAcceleratorOutputMcpToolCall,
  createAcceleratorBlockPocketMcpServer,
  signAcceleratorOutputMcpScopeAuthorization,
  signAcceleratorPrimitiveFunctionMcpAuthorization,
  verifyAcceleratorOutputMcpRuntimeReady,
  type AcceleratorOutputMcpRuntimeOptions,
} from "../../scripts/accelerator-block-pocket-mcp-server";
import {
  createAcceleratorBlockPocketSourceContext,
  createAcceleratorBlockPocketTestDataPack,
} from "./accelerator-block-pocket-fixture";

const TEST_SUPABASE_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
};

function runUnauthenticatedMcpHarness() {
  return new Promise<string>((resolve, reject) => {
    const child = spawn("node", ["--import", "tsx", "scripts/accelerator-block-pocket-mcp-server.ts"], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        ...TEST_SUPABASE_ENV,
        [ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV]: "",
        NODE_ENV: "test",
      },
      stdio: ["pipe", "pipe", "pipe"],
    }) as ChildProcessWithoutNullStreams;
    let stderr = "";
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`Unauthenticated MCP harness timed out: ${stderr}`));
    }, 10_000);

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on("exit", (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        reject(new Error("Unauthenticated MCP server exited successfully."));
        return;
      }
      resolve(stderr);
    });
  });
}

async function runMcpHarness() {
  const secret = "output-mcp-scope-secret-for-vitest-0001";
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60_000).toISOString();
  const blockPocketScope = {
    tenantId: "tenant_mcp_output",
    portalId: "portal_mcp_output",
    releaseId: "release_mcp_output",
  };
  const blockPocketAuthorization = signBlockPocketMcpScopeAuthorization({
    actorId: "mcp-caller",
    expiresAt,
    issuedAt,
    scope: blockPocketScope,
    secret,
    subjectUserId: "user-mcp-caller",
  });
  const authorization = signAcceleratorOutputMcpScopeAuthorization({
    actorId: "mcp-caller",
    authorizationId: "output_mcp_auth_harness_1",
    dataPlaneId: "data_plane_mcp_output",
    expiresAt,
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    outputRouteId: null,
    portalId: null,
    primitiveRunId: "primitive_run_mcp_output",
    receiptId: "output_receipt_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: "read_citation_packet",
  });
  const longLivedAuthorization = signAcceleratorOutputMcpScopeAuthorization({
    actorId: "mcp-caller",
    authorizationId: "output_mcp_auth_harness_long_lived",
    dataPlaneId: "data_plane_mcp_output",
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    outputRouteId: null,
    portalId: null,
    primitiveRunId: "primitive_run_mcp_output",
    receiptId: "output_receipt_mcp_long_lived",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: "read_citation_packet",
  });
  const primitiveListAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
    actorId: "mcp-caller",
    authorizationId: "primitive_function_list_auth_harness",
    expiresAt,
    functionId: "accelerator.directory_app.generate",
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
  });
  const primitiveUnscopedListAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
    actorId: "mcp-caller",
    authorizationId: "primitive_function_unscoped_list_auth_harness",
    expiresAt,
    functionId: null,
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
  });
  const primitiveExecuteAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
    actorId: "mcp-caller",
    authorizationId: "primitive_function_execute_auth_harness",
    expiresAt,
    functionId: "accelerator.directory_app.generate",
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
  });
  const primitiveGenerateDirectoryAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
    actorId: "mcp-caller",
    authorizationId: "primitive_function_generate_directory_auth_harness",
    expiresAt,
    functionId: "accelerator.directory_app.generate",
    grantId: "grant_mcp_output_harness",
    issuedAt,
    managedObjectId: "managed_object_mcp_output",
    memberId: "member_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    runtimeScopeId: "runtime_scope_mcp_output",
    secret,
    subjectUserId: "user-mcp-caller",
    tenantId: "tenant_mcp_output",
    toolId: "claude",
    toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
  });
  const runtimeOptions = runtimeOptionsForHarness(secret, expiresAt, [outputReceipt()]);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createAcceleratorBlockPocketMcpServer(runtimeOptions);
  const client = new Client({ name: "vitest-mcp-harness", version: "0.0.0" }, { capabilities: {} });
  await server.connect(serverTransport);
  await client.connect(clientTransport);

  try {
    const [tools, resources, resourceTemplates, blockPocketRouteCall, blockPocketAuditCall, blockPocketInlineCall, validCall, invalidScopeCall, longLivedCall, primitiveListCall, primitiveUnscopedListCall, primitiveExecuteCall, primitiveGenerateDirectoryCall] = await Promise.all([
      client.listTools(),
      client.listResources(),
      client.listResourceTemplates(),
      client.callTool({
        name: ACCELERATOR_BLOCK_POCKET_MCP_TOOLS.route,
        arguments: {
          authorization: blockPocketAuthorization,
          maxPockets: 2,
          query: "latest deck",
          scope: blockPocketScope,
        },
      }),
      client.callTool({
        name: ACCELERATOR_BLOCK_POCKET_MCP_TOOLS.audit,
        arguments: {
          authorization: blockPocketAuthorization,
          scope: blockPocketScope,
        },
      }),
      client.callTool({
        name: ACCELERATOR_BLOCK_POCKET_MCP_TOOLS.route,
        arguments: {
          dataPack: createAcceleratorBlockPocketTestDataPack(),
          query: "latest deck",
        },
      }),
      client.callTool({
        name: "read_citation_packet",
        arguments: {
          authorization,
          receiptId: "output_receipt_mcp_output",
        },
      }),
      client.callTool({
        name: "read_citation_packet",
        arguments: {
          authorization: { ...authorization, runtimeScopeId: "runtime_scope_other" },
          receiptId: "output_receipt_mcp_output",
        },
      }),
      client.callTool({
        name: "read_citation_packet",
        arguments: {
          authorization: longLivedAuthorization,
          receiptId: "output_receipt_mcp_long_lived",
        },
      }),
      client.callTool({
        name: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
        arguments: {
          authorization: primitiveListAuthorization,
          functionId: "accelerator.directory_app.generate",
          tenantSlug: "tenant_mcp_output",
        },
      }),
      client.callTool({
        name: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
        arguments: {
          authorization: primitiveUnscopedListAuthorization,
          tenantSlug: "tenant_mcp_output",
        },
      }),
      client.callTool({
        name: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
        arguments: {
          appSlug: "directory",
          authorization: primitiveExecuteAuthorization,
          functionId: "accelerator.directory_app.generate",
          idempotencyKey: "primitive_function_execute_harness",
          tenantSlug: "tenant_mcp_output",
        },
      }),
      client.callTool({
        name: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
        arguments: {
          appSlug: "directory",
          authorization: primitiveGenerateDirectoryAuthorization,
          idempotencyKey: "primitive_function_generate_directory_harness",
          tenantSlug: "tenant_mcp_output",
        },
      }),
    ]);
    return { blockPocketAuditCall, blockPocketInlineCall, blockPocketRouteCall, invalidScopeCall, longLivedCall, primitiveExecuteCall, primitiveGenerateDirectoryCall, primitiveListCall, primitiveUnscopedListCall, resourceTemplates, resources, tools, validCall };
  } finally {
    await client.close();
    await server.close();
  }
}

function runtimeOptionsForHarness(
  secret: string,
  expiresAt: string,
  receipts: readonly AcceleratorOutputMaterializationReceipt[],
): AcceleratorOutputMcpRuntimeOptions {
  return {
    blockPocketRuntime: {
      allowInlineDataPack: false,
      authorizePortalScope: async ({ authorization, scope }) => {
        expect(scope).toEqual({
          tenantId: "tenant_mcp_output",
          portalId: "portal_mcp_output",
          releaseId: "release_mcp_output",
        });
        expect(authorization.audience).toBe("accelerator-block-pocket-context");
        expect(authorization.signature).toEqual(expect.any(String));
        return {
          actorId: authorization.actorId,
          subjectUserId: authorization.subjectUserId,
        };
      },
      loadPortalContext: async (scope) => {
        expect(scope).toEqual({
          tenantId: "tenant_mcp_output",
          portalId: "portal_mcp_output",
          releaseId: "release_mcp_output",
        });
        return {
          dataPack: createAcceleratorBlockPocketTestDataPack(),
          sourceContext: createAcceleratorBlockPocketSourceContext(),
        };
      },
      store: primitiveRunStoreForHarness(),
    },
    capabilityGrantStore: {
      readCapabilityGrant: ({ grantId, tenantId }) => grantId === "grant_mcp_output_harness" && tenantId === "tenant_mcp_output"
        ? {
          actorId: "mcp-caller",
          capabilityScopes: [
            "directory.app.generate",
            "output.citation.read",
            "primitive.function.read",
            "primitive.function.execute",
          ],
          expiresAt,
          grantId,
          resourceFilters: {
            dataPlaneId: "data_plane_mcp_output",
            functionId: "accelerator.directory_app.generate",
            managedObjectId: "managed_object_mcp_output",
            memberId: "member_mcp_output",
            primitiveRunId: "primitive_run_mcp_output",
            runtimeScopeId: "runtime_scope_mcp_output",
            tenantId,
          },
          revokedAt: null,
          tenantId,
          toolId: "claude",
        }
        : null,
    },
    outputStore: {
      listOutputMaterializationReceipts: async (scope) => receipts.filter((receipt) => (
        receipt.tenantId === scope.tenantId
        && receipt.dataPlaneId === scope.dataPlaneId
        && receipt.runtimeScopeId === scope.runtimeScopeId
      )),
      readOutputRoute: async () => null,
    },
    primitiveFunctionStore: {
      executePrimitiveFunction: async (args) => ({
        artifact: {
          dataSource: {
            managedObjectRowsRead: 1,
            table: "accelerator_managed_objects",
            tenantIdentifiers: [args.tenantId],
          },
          function: {
            functionId: args.functionId,
            runtimeAdapter: "accelerator.directory_app.generator.v1",
          },
          generatedAt: "2026-05-21T00:00:00.000Z",
          operatorRoutePath: `/${args.tenantSlug ?? args.tenantId}/operator`,
          pages: [{ path: `/${args.tenantSlug ?? args.tenantId}/directory`, title: "Harness directory" }],
          primitiveScope: {
            managedObjectId: args.managedObjectId ?? null,
            memberId: args.memberId ?? null,
            primitiveRunId: args.primitiveRunId ?? null,
            requestedSurface: args.toolName ? "mcp" : "server",
            toolName: args.toolName ?? null,
          },
          profiles: [],
          routePath: `/${args.tenantSlug ?? args.tenantId}/directory`,
          schema: "accelerator.directory_app.artifact",
          tenant: {
            tenantId: args.tenantId,
            tenantName: "Harness Tenant",
            tenantSlug: args.tenantSlug ?? args.tenantId,
          },
          version: 1,
        },
        artifactId: "directory_app_artifact_harness",
        bindingId: "primitive_fn_binding_harness",
        functionId: args.functionId,
        invocationId: "primitive_fn_invocation_harness",
        managedObjectId: args.managedObjectId ?? null,
        memberId: args.memberId ?? null,
        mcpDelivery: {
          invokedToolName: args.toolName ?? null,
          outputRef: "accelerator_directory_app_artifact://directory_app_artifact_harness",
          scope: {
            managedObjectId: args.managedObjectId ?? null,
            memberId: args.memberId ?? null,
            primitiveRunId: args.primitiveRunId ?? null,
            requestedSurface: args.toolName ? "mcp" : "server",
            toolName: args.toolName ?? null,
          },
          schema: "accelerator.primitive_function.mcp_delivery",
          structuredResult: "accelerator.primitive_function.execution_result",
          temporalWorkflowId: "temporal_workflow_harness",
          toolName: args.toolName ?? "execute_primitive_function",
          version: 1,
        },
        operatorRoutePath: `/${args.tenantSlug ?? args.tenantId}/operator`,
        outputRef: "accelerator_directory_app_artifact://directory_app_artifact_harness",
        primitiveRunId: args.primitiveRunId ?? null,
        profileCount: 0,
        routePath: `/${args.tenantSlug ?? args.tenantId}/directory`,
        scope: {
          managedObjectId: args.managedObjectId ?? null,
          memberId: args.memberId ?? null,
          primitiveRunId: args.primitiveRunId ?? null,
          requestedSurface: args.toolName ? "mcp" : "server",
          toolName: args.toolName ?? null,
        },
        schema: "accelerator.primitive_function.execution_result",
        status: "succeeded",
        tenantId: args.tenantId,
        tenantSlug: args.tenantSlug ?? args.tenantId,
        temporalWorkflowId: "temporal_workflow_harness",
        version: 1,
      }),
      listPrimitiveFunctions: async (args) => ({
        functions: [{
          functionId: args.functionId ?? "all-functions",
          runtimeAdapter: "accelerator.directory_app.generator.v1",
          status: "active",
        }],
        schema: "accelerator.primitive_function.catalog",
        tenantId: args.tenantId,
        tenantSlug: args.tenantSlug ?? args.tenantId,
        version: 1,
      }),
    },
    runtimeReadinessProbe: async () => undefined,
    launchScope: {
      managedObjectId: "managed_object_mcp_output",
      memberId: "member_mcp_output",
      primitiveRunId: "primitive_run_mcp_output",
      tenantId: "tenant_mcp_output",
    },
    scopeAuthSecret: secret,
  };
}

function primitiveRunStoreForHarness() {
  return {
    readIdempotentRun: async () => null,
    recordRun: async () => undefined,
    rememberIdempotency: async () => undefined,
  };
}

function outputReceipt(): AcceleratorOutputMaterializationReceipt {
  return {
    schema: "accelerator.output_materialization_receipt",
    version: 1,
    citationPacket: citationPacket(),
    dataPlaneId: "data_plane_mcp_output",
    materializationStatus: "materialized",
    materializedAt: "2026-05-20T00:04:01.000Z",
    objectId: "object_mcp_output",
    outputRef: "report_artifact://output_route_report/ref",
    outputRouteId: "output_route_mcp_report",
    policyDecisionId: "policy_decision_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    projectionId: "projection_mcp_output",
    projectionTargetId: "projection_target_report",
    receiptHash: "receipt_hash_mcp_output",
    receiptId: "output_receipt_mcp_output",
    requiredCitationPolicy: "strict",
    requiredPolicyClass: "accelerator.output.report_artifact.materialize",
    runtimeScopeId: "runtime_scope_mcp_output",
    sourceEventId: "source_event_mcp_output",
    targetKind: "report_artifact",
    targetSystemId: null,
    tenantId: "tenant_mcp_output",
  };
}

function citationPacket(): AcceleratorOutputCitationPacket {
  return {
    schema: "accelerator.output_citation_packet",
    version: 1,
    externalObjectId: "rec_mcp_output",
    externalSystemId: "external_system_airtable_founders",
    freshnessStatus: "fresh",
    objectId: "object_mcp_output",
    policyDecisionId: "policy_decision_mcp_output",
    primitiveRunId: "primitive_run_mcp_output",
    projectionId: "projection_mcp_output",
    redactionState: "hash_ref_only",
    releaseId: "release_mcp_output",
    sourceEventId: "source_event_mcp_output",
  };
}

function toolStructuredResult(structuredContent: unknown) {
  expect(structuredContent).toMatchObject({ result: expect.anything() });
  return structuredContent as { result: unknown };
}

function toolErrorText(content: unknown) {
  expect(Array.isArray(content)).toBe(true);
  const [firstContent] = content as Array<{ text?: unknown; type?: unknown }>;
  expect(firstContent?.type).toBe("text");
  expect(firstContent.text).toEqual(expect.any(String));
  return firstContent.text as string;
}

describe("accelerator output bus MCP server harness", () => {
  it("binds signed MCP auth to a durable tenant and runtime-scope grant", async () => {
    const secret = "output-mcp-scope-secret-for-vitest-0001";
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    const authorization = signAcceleratorOutputMcpScopeAuthorization({
      actorId: "mcp-caller",
      authorizationId: "output_mcp_auth_grant_test",
      dataPlaneId: "data_plane_mcp_output",
      expiresAt,
      grantId: "grant_mcp_output_harness",
      issuedAt,
      managedObjectId: "managed_object_mcp_output",
      memberId: "member_mcp_output",
      outputRouteId: null,
      portalId: null,
      primitiveRunId: "primitive_run_mcp_output",
      receiptId: "output_receipt_mcp_output",
      runtimeScopeId: "runtime_scope_mcp_output",
      secret,
      subjectUserId: "user-mcp-caller",
      tenantId: "tenant_mcp_output",
      toolId: "claude",
      toolName: "read_citation_packet",
    });
    const runtimeOptions = {
      capabilityGrantStore: {
        readCapabilityGrant: () => ({
          actorId: "mcp-caller",
          capabilityScopes: ["output.citation.read"],
          expiresAt,
          grantId: "grant_mcp_output_harness",
          resourceFilters: {
            dataPlaneId: "data_plane_mcp_output",
            functionId: "accelerator.directory_app.generate",
            managedObjectId: "managed_object_mcp_output",
            memberId: "member_mcp_output",
            primitiveRunId: "primitive_run_mcp_output",
            runtimeScopeId: "runtime_scope_mcp_output",
            tenantId: "tenant_mcp_output",
          },
          revokedAt: null,
          tenantId: "tenant_mcp_output",
          toolId: "claude",
        }),
      },
      outputStore: {
        listOutputMaterializationReceipts: async () => [],
        readOutputRoute: async () => null,
      },
      primitiveFunctionStore: {
        executePrimitiveFunction: async () => {
          throw new Error("not used");
        },
        listPrimitiveFunctions: async () => [],
      },
      blockPocketRuntime: {
        allowInlineDataPack: false,
        authorizePortalScope: async ({ authorization }) => ({
          actorId: authorization.actorId,
          subjectUserId: authorization.subjectUserId,
        }),
        loadPortalContext: async () => ({
          dataPack: createAcceleratorBlockPocketTestDataPack(),
          sourceContext: createAcceleratorBlockPocketSourceContext(),
        }),
        store: primitiveRunStoreForHarness(),
      },
      launchScope: {
        managedObjectId: "managed_object_mcp_output",
        memberId: "member_mcp_output",
        primitiveRunId: "primitive_run_mcp_output",
        tenantId: "tenant_mcp_output",
      },
      scopeAuthSecret: secret,
    };

    await expect(verifyAcceleratorOutputMcpRuntimeReady(runtimeOptions)).rejects.toThrow(/readiness probe/);
    await expect(verifyAcceleratorOutputMcpRuntimeReady({
      ...runtimeOptions,
      runtimeReadinessProbe: async () => undefined,
    })).resolves.toBeUndefined();
    await expect(authorizeAcceleratorOutputMcpToolCall({
      authorization,
      outputRouteId: null,
      receiptId: "output_receipt_mcp_output",
      runtimeOptions,
      toolName: "read_citation_packet",
    })).resolves.toMatchObject({ grantId: "grant_mcp_output_harness" });
    await expect(authorizeAcceleratorOutputMcpToolCall({
      authorization: { ...authorization, runtimeScopeId: "runtime_scope_other" },
      outputRouteId: null,
      receiptId: "output_receipt_mcp_output",
      runtimeOptions,
      toolName: "read_citation_packet",
    })).rejects.toThrow(/signature is invalid/);

    const primitiveMissingMemberAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
      actorId: "mcp-caller",
      authorizationId: "primitive_function_generate_without_member",
      expiresAt,
      functionId: "accelerator.directory_app.generate",
      grantId: "grant_mcp_output_harness",
      issuedAt,
      runtimeScopeId: "runtime_scope_mcp_output",
      secret,
      subjectUserId: "user-mcp-caller",
      tenantId: "tenant_mcp_output",
      toolId: "claude",
      toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    });
    await expect(authorizeAcceleratorPrimitiveFunctionMcpToolCall({
      authorization: primitiveMissingMemberAuthorization,
      functionId: "accelerator.directory_app.generate",
      runtimeOptions: {
        ...runtimeOptions,
        capabilityGrantStore: {
          readCapabilityGrant: () => ({
            actorId: "mcp-caller",
            capabilityScopes: ["primitive.function.execute", "directory.app.generate"],
            expiresAt,
            grantId: "grant_mcp_output_harness",
            resourceFilters: {
              functionId: "accelerator.directory_app.generate",
              managedObjectId: "managed_object_mcp_output",
              memberId: "member_mcp_output",
              runtimeScopeId: "runtime_scope_mcp_output",
              tenantId: "tenant_mcp_output",
            },
            revokedAt: null,
            tenantId: "tenant_mcp_output",
            toolId: "claude",
          }),
        },
        launchScope: {
          tenantId: "tenant_mcp_output",
        },
      },
      toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    })).rejects.toThrow(/member-scoped/);

    const primitiveGenerateDirectoryAuthorization = signAcceleratorPrimitiveFunctionMcpAuthorization({
      actorId: "mcp-caller",
      authorizationId: "primitive_function_generate_with_member",
      expiresAt,
      functionId: "accelerator.directory_app.generate",
      grantId: "grant_mcp_output_harness",
      issuedAt,
      managedObjectId: "managed_object_mcp_output",
      memberId: "member_mcp_output",
      primitiveRunId: "primitive_run_mcp_output",
      runtimeScopeId: "runtime_scope_mcp_output",
      secret,
      subjectUserId: "user-mcp-caller",
      tenantId: "tenant_mcp_output",
      toolId: "claude",
      toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    });
    const functionScopedGrant = {
      actorId: "mcp-caller",
      expiresAt,
      grantId: "grant_mcp_output_harness",
      resourceFilters: {
        functionId: "accelerator.directory_app.generate",
        managedObjectId: "managed_object_mcp_output",
        memberId: "member_mcp_output",
        primitiveRunId: "primitive_run_mcp_output",
        runtimeScopeId: "runtime_scope_mcp_output",
        tenantId: "tenant_mcp_output",
      },
      revokedAt: null,
      tenantId: "tenant_mcp_output",
      toolId: "claude",
    };
    await expect(authorizeAcceleratorPrimitiveFunctionMcpToolCall({
      authorization: primitiveGenerateDirectoryAuthorization,
      functionId: "accelerator.directory_app.generate",
      runtimeOptions: {
        ...runtimeOptions,
        capabilityGrantStore: {
          readCapabilityGrant: () => ({
            ...functionScopedGrant,
            capabilityScopes: ["primitive.function.execute", "directory.app.generate"],
            resourceFilters: {
              ...functionScopedGrant.resourceFilters,
              functionId: null,
            },
          }),
        },
      },
      toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    })).rejects.toThrow(/scoped to this primitive function/);
    await expect(authorizeAcceleratorPrimitiveFunctionMcpToolCall({
      authorization: primitiveGenerateDirectoryAuthorization,
      functionId: "accelerator.directory_app.generate",
      runtimeOptions: {
        ...runtimeOptions,
        capabilityGrantStore: {
          readCapabilityGrant: () => ({
            ...functionScopedGrant,
            capabilityScopes: ["primitive.function.execute"],
          }),
        },
      },
      toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    })).rejects.toThrow(/directory\.app\.generate/);
  });

  it("refuses to start without MCP scope authentication", async () => {
    const stderr = await runUnauthenticatedMcpHarness();

    expect(stderr).toContain(`${ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV} must be configured`);
  });

  it("starts and exposes governed output bus, durable block-pocket, and primitive function tools", async () => {
    const result = await runMcpHarness();

    expect(result.tools.tools.map((tool) => tool.name)).toEqual([
      "accelerator.block_pockets.route",
      "accelerator.block_pockets.audit",
      "propose_output_materialization",
      "inspect_output_receipt",
      "inspect_projection_freshness",
      "read_citation_packet",
      "list_primitive_functions",
      "execute_primitive_function",
      "generate_directory_app",
      "materialize_member_objects",
    ]);
    const generateDirectoryToolSchema = JSON.stringify(result.tools.tools.find((tool) => (
      tool.name === ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp
    ))?.outputSchema);
    expect(generateDirectoryToolSchema).toContain("managedObjectId");
    expect(generateDirectoryToolSchema).toContain("operatorRoutePath");
    expect(generateDirectoryToolSchema).toContain("scope");
    const materializeMemberObjectsToolSchema = JSON.stringify(result.tools.tools.find((tool) => (
      tool.name === ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects
    ))?.outputSchema);
    expect(materializeMemberObjectsToolSchema).toContain("managedObjectIds");
    expect(materializeMemberObjectsToolSchema).toContain("scope");
    expect(result.tools.tools.map((tool) => tool.name)).not.toEqual(expect.arrayContaining([
      "create_solution_from_blueprint",
      "publish_portal_dashboard_release",
      "capture_source_event",
      "request_missing_context",
      "request_document_upload",
      "apply_reviewed_object_update",
      "inspect_solution_freshness",
      "route_external_ai_context",
    ]));
    expect(result.resources.resources.map((resource) => resource.uri)).toEqual([
      "accelerator://output-bus/schema",
      "accelerator://block-pockets/schema",
    ]);
    const resourceTemplates = result.resourceTemplates.resourceTemplates.map((resource) => resource.uriTemplate);
    expect(resourceTemplates).toEqual([]);
    expect(toolStructuredResult(result.validCall.structuredContent).result).toMatchObject({
      redactionState: "hash_ref_only",
      sourceEventId: "source_event_mcp_output",
    });
    expect(toolStructuredResult(result.blockPocketRouteCall.structuredContent).result).toMatchObject({
      count: expect.any(Number),
      query: "latest deck",
      schema: expect.any(String),
    });
    expect(toolStructuredResult(result.blockPocketAuditCall.structuredContent).result).toMatchObject({
      issueCount: 0,
      validHierarchy: true,
    });
    expect(result.blockPocketInlineCall.isError).toBe(true);
    expect(toolErrorText(result.blockPocketInlineCall.content)).toMatch(/server-side portal context loading/);
    expect(result.invalidScopeCall.isError).toBe(true);
    expect(toolErrorText(result.invalidScopeCall.content)).toMatch(/signature is invalid/);
    expect(result.longLivedCall.isError).toBe(true);
    expect(toolErrorText(result.longLivedCall.content)).toMatch(/maximum allowed TTL/);
    expect(toolStructuredResult(result.primitiveListCall.structuredContent).result).toMatchObject({
      schema: "accelerator.primitive_function.catalog",
      tenantId: "tenant_mcp_output",
    });
    expect(toolStructuredResult(result.primitiveListCall.structuredContent).result).toMatchObject({
      functions: [{
        functionId: "accelerator.directory_app.generate",
      }],
    });
    expect(result.primitiveUnscopedListCall.isError).toBe(true);
    expect(toolErrorText(result.primitiveUnscopedListCall.content)).toMatch(/scoped to a function/);
    expect(toolStructuredResult(result.primitiveExecuteCall.structuredContent).result).toMatchObject({
      artifactId: "directory_app_artifact_harness",
      functionId: "accelerator.directory_app.generate",
      outputRef: "accelerator_directory_app_artifact://directory_app_artifact_harness",
      schema: "accelerator.primitive_function.execution_result",
      temporalWorkflowId: "temporal_workflow_harness",
    });
    expect(toolStructuredResult(result.primitiveGenerateDirectoryCall.structuredContent).result).toMatchObject({
      functionId: "accelerator.directory_app.generate",
      managedObjectId: "managed_object_mcp_output",
      mcpDelivery: {
        scope: {
          managedObjectId: "managed_object_mcp_output",
          memberId: "member_mcp_output",
          primitiveRunId: "primitive_run_mcp_output",
        },
        temporalWorkflowId: "temporal_workflow_harness",
        toolName: "generate_directory_app",
      },
      memberId: "member_mcp_output",
      operatorRoutePath: "/tenant_mcp_output/operator",
      routePath: "/tenant_mcp_output/directory",
      scope: {
        requestedSurface: "mcp",
        toolName: "generate_directory_app",
      },
    });
  });
});
