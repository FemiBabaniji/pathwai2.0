import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS,
  ACCELERATOR_BUSINESS_FUNCTION_PRIMITIVE_ALIASES,
  ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS,
  ACCELERATOR_CORE_PRIMITIVE_CONTRACTS,
  ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS,
  ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS,
  ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS,
  buildAcceleratorPrimitiveContractManifest,
  listAcceleratorPrimitiveContracts,
  listAcceleratorPrimitiveContractAliases,
  listAcceleratorWidgetPrimitiveContracts,
  resolveAcceleratorPrimitiveContractAlias,
} from "@/lib/accelerator/packet/primitive-contracts";
import {
  getAcceleratorPrimitiveZodSchema,
  parseAcceleratorPrimitiveSchema,
} from "@/lib/accelerator/primitives";

describe("accelerator primitive contracts", () => {
  it("exposes backend-first core primitives for ingestion, indexing, vectors, and MCP", () => {
    const ids = ACCELERATOR_CORE_PRIMITIVE_CONTRACTS.map((contract) => contract.primitiveId);

    expect(ids).toEqual(expect.arrayContaining([
      "accelerator.ingest.document",
      "accelerator.ingest.document_upload",
      "accelerator.ingest.document_form_prefill",
      "accelerator.ingest.document_delete",
      "accelerator.index.document_context",
      "accelerator.query.document_context_search",
      "accelerator.query.document_context_reuse",
      "accelerator.query.portfolio_render_model",
      "accelerator.ingest.questionnaire_response",
      "accelerator.ingest.context_submission",
      "accelerator.mutate.profile",
      "accelerator.index.block_pockets",
      "accelerator.index.vector_context",
      "accelerator.route.mcp_context",
    ]));
    expect(ACCELERATOR_CORE_PRIMITIVE_CONTRACTS.every((contract) => contract.security.tenantScoped)).toBe(true);
    expect(ACCELERATOR_CORE_PRIMITIVE_CONTRACTS.every((contract) => contract.cacheTags.length > 0)).toBe(true);
  });

  it("derives reusable widget projection primitives from the widget system", () => {
    const widgetContracts = listAcceleratorWidgetPrimitiveContracts();
    const documents = widgetContracts.find((contract) => contract.primitiveId === "accelerator.query.widget.documents");

    expect(widgetContracts.length).toBeGreaterThan(0);
    expect(documents?.kind).toBe("query");
    expect(documents?.surfaces).toEqual(expect.arrayContaining(["portal", "operator"]));
    expect(documents?.reads.some((path) => path.includes("documents") || path.includes("ledger"))).toBe(true);
    expect(documents?.cacheTags).toEqual(expect.arrayContaining([
      "accelerator-widget-projection:{tenantId}:{portalId}",
      "accelerator-block-pocket-index:{tenantId}:{portalId}",
    ]));
  });

  it("combines core and widget primitives without requiring interface render state", () => {
    const contracts = listAcceleratorPrimitiveContracts();

    expect(contracts.length).toBeGreaterThan(ACCELERATOR_CORE_PRIMITIVE_CONTRACTS.length);
    expect(contracts.every((contract) => contract.primitiveId.startsWith("accelerator."))).toBe(true);
    expect(contracts.flatMap((contract) => contract.surfaces)).toEqual(expect.arrayContaining(["mcp", "ai", "portal"]));
    expect(contracts.every((contract) => contract.lifecycle.releaseCompatibility.requiresKnownRelease)).toBe(true);
  });

  it("builds a versioned manifest for MCP, workers, and AI context consumers", () => {
    const manifest = buildAcceleratorPrimitiveContractManifest({ generatedAt: "2026-05-16T00:00:00.000Z" });

    expect(manifest.schema).toBe("accelerator.primitive_contract_manifest");
    expect(manifest.generatedAt).toBe("2026-05-16T00:00:00.000Z");
    expect(manifest.counts.total).toBe(manifest.contracts.length);
    expect(manifest.counts.aliases).toBe(manifest.aliases.length);
    expect(manifest.contracts.some((contract) => contract.surfaces.includes("vector"))).toBe(true);
  });

  it("promotes control-plane behavior into first-class primitive contracts", () => {
    const contracts = listAcceleratorPrimitiveContracts()
      .filter((contract) => ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS.includes(contract.primitiveId as never));
    const byId = new Map(contracts.map((contract) => [contract.primitiveId, contract]));

    expect([...byId.keys()]).toEqual(expect.arrayContaining([...ACCELERATOR_CONTROL_PLANE_PRIMITIVE_IDS]));
    expect(byId.get("accelerator.release.bind_graph")).toMatchObject({
      kind: "mutate",
      policyBinding: expect.objectContaining({ permissionClass: "accelerator.release_graph.write" }),
    });
    expect(byId.get("accelerator.snapshot.read_runtime")?.policyBinding.mutationPolicy).toBe("none");
    expect(byId.get("accelerator.lineage.read_timeline")?.policyBinding.mutationPolicy).toBe("none");
    expect(byId.get("accelerator.request.capture_response")).toMatchObject({
      kind: "ingest",
      security: expect.objectContaining({ exposesRawContent: true }),
    });
    expect(contracts.every((contract) => contract.resourceBindings.length > 0)).toBe(true);
    expect(contracts.flatMap((contract) => contract.resourceBindings.map((binding) => binding.resourceId)))
      .toEqual(expect.arrayContaining([
        "resource.release_graph_store",
        "resource.projection_outbox_store",
        "resource.runtime_snapshot_store",
        "resource.lineage_timeline_store",
        "resource.request_store",
        "resource.delivery_adapter",
      ]));
  });

  it("registers managed-object runtime primitives and explicit BFN business-function aliases", () => {
    const byId = new Map(listAcceleratorPrimitiveContracts().map((contract) => [contract.primitiveId, contract]));
    const aliases = listAcceleratorPrimitiveContractAliases();

    expect([...byId.keys()]).toEqual(expect.arrayContaining([...ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS]));
    expect(byId.get("accelerator.questionnaire.dispatch.profile_refresh")).toMatchObject({
      kind: "mutate",
      policyBinding: expect.objectContaining({ permissionClass: "accelerator.questionnaire.dispatch" }),
      resourceBindings: expect.arrayContaining([
        expect.objectContaining({ resourceId: "resource.request_store" }),
        expect.objectContaining({ resourceId: "resource.delivery_adapter" }),
      ]),
    });
    expect(byId.get("accelerator.tool.output.attach")?.resourceBindings.map((binding) => binding.resourceId))
      .toEqual(expect.arrayContaining([
        "resource.primitive_run_store",
        "resource.review_queue_store",
        "resource.output_receipt_store",
      ]));
    expect(aliases).toEqual(ACCELERATOR_BUSINESS_FUNCTION_PRIMITIVE_ALIASES);
    expect(aliases.map((alias) => alias.aliasId)).toEqual(expect.arrayContaining([
      "function.bfn.compute_profile_completeness",
      "function.bfn.summarize_founder_profile",
      "function.bfn.prepare_sponsor_profile",
    ]));
    expect(aliases.every((alias) => alias.canonicalPrimitiveId === "accelerator.function.execute")).toBe(true);
    expect(resolveAcceleratorPrimitiveContractAlias("function.bfn.prepare_sponsor_profile")).toMatchObject({
      aliasKind: "business_function",
      requiredPolicyGates: expect.arrayContaining(["operator_approved_output"]),
    });
  });

  it("promotes external authority, review, and automation rule boundaries into primitive contracts", () => {
    const byId = new Map(listAcceleratorPrimitiveContracts().map((contract) => [contract.primitiveId, contract]));
    const expectedIds = [
      ...ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS,
      ...ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS,
      ...ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS,
    ];

    expect([...byId.keys()]).toEqual(expect.arrayContaining(expectedIds));
    expect(byId.get("accelerator.external.detect_conflict")).toMatchObject({
      kind: "query",
      policyBinding: expect.objectContaining({ mutationPolicy: "none" }),
    });
    expect(byId.get("accelerator.external.bind_object")?.resourceBindings.map((binding) => binding.resourceId))
      .toContain("resource.external_authority_store");
    expect(byId.get("accelerator.review.decide")?.resourceBindings.map((binding) => binding.resourceId))
      .toContain("resource.review_queue_store");
    expect(byId.get("accelerator.truth.promote")).toMatchObject({
      kind: "mutate",
      policyBinding: expect.objectContaining({ permissionClass: "accelerator.truth.promote" }),
    });
    expect(byId.get("accelerator.automation.evaluate_trigger")).toMatchObject({
      kind: "query",
      policyBinding: expect.objectContaining({ mutationPolicy: "none" }),
    });
    expect(byId.get("accelerator.automation.record_execution")?.resourceBindings.map((binding) => binding.resourceId))
      .toEqual(expect.arrayContaining([
        "resource.automation_execution_store",
        "resource.primitive_run_store",
      ]));
  });

  it("backs new platform primitive contracts with concrete zod schemas", () => {
    expect(getAcceleratorPrimitiveZodSchema("accelerator.external.bind_object.input")?.parser.safeParse({}).success)
      .toBe(false);
    expect(parseAcceleratorPrimitiveSchema("accelerator.external.bind_object.input", {
      tenantId: "tenant-1",
      portalId: "portal-1",
      dataPlaneId: "data-plane-1",
      runtimeScopeId: "scope-1",
      sourceEventId: "source-event-1",
      objectId: "managed-object-1",
      objectClass: "member_profile",
      externalSystemId: "airtable-main",
      externalObjectId: "rec_123",
      authorityRuleSetId: "authority_rules_v1",
    })).toMatchObject({ externalObjectId: "rec_123" });
    expect(getAcceleratorPrimitiveZodSchema("accelerator.review.decide.input")?.parser.safeParse({
      tenantId: "tenant-1",
      reviewItemId: "review-1",
      decision: "maybe",
      reviewerId: "operator-1",
    }).success).toBe(false);
    expect(parseAcceleratorPrimitiveSchema("accelerator.ingest.document_form_prefill.input", {
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      requestId: "request-1",
      fileName: "vendor-invoice.pdf",
      uploadedVia: "operator",
      extractionPolicy: {
        mode: "extract_and_prefill",
        fieldPaths: ["invoice.total_amount"],
      },
    })).toMatchObject({
      requestId: "request-1",
      uploadedVia: "operator",
      extractionPolicy: {
        mode: "extract_and_prefill",
        fieldPaths: ["invoice.total_amount"],
      },
    });
    expect(parseAcceleratorPrimitiveSchema("accelerator.automation.rule_bind.input", {
      tenantId: "tenant-1",
      trigger: "review.decided",
      action: { actionType: "primitive", primitiveId: "accelerator.truth.promote", payload: {} },
    })).toMatchObject({ trigger: "review.decided" });
  });
});
