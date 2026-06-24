// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildCreatePortalRequestBody,
  buildPublishIntentRequestBody,
  SolutionReleaseReviewWorkspace,
} from "@/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace";
import {
  bindClientPortalSolutionDraftToPortal,
  buildClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
  updateClientPortalSolutionDraftFromEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import { buildPortalSourceMapping, type PortalSourceFieldMapping } from "@/lib/accelerator/portal-builder";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import {
  buildAvailableWidgetRows,
  buildSolutionsWorkspaceBackendState,
} from "@/lib/accelerator/workspace-pages/solutions-shared";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

const TENANT_ID = "tenant-bfn";
const TENANT_SLUG = "bfn-uoft";
const PORTAL_ID = "portal_live";
const SOLUTION_SLUG = "client-portal";
const VENTURE_SUMMARY_FIELDS = [
  { sourceField: "startup_name", objectField: "startup.name", required: true, identity: true },
  { sourceField: "startup_one_liner", objectField: "startup.oneLiner", required: true, identity: false },
] as const satisfies readonly PortalSourceFieldMapping[];

describe("release publish flow", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("posts the real publish request and renders Temporal provisioning outputs", async () => {
    const data = buildReleaseWorkspaceData();
    const intent = buildPublishIntent(data.solution);
    const payload = buildProvisioningPayload(data.solution);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ publishIntent: intent }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => payload,
      });
    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(SolutionReleaseReviewWorkspace, { data }));
    });

    const prepareButton = [...container.querySelectorAll("button")]
      .find((node) => node.textContent?.includes("Prepare signed intent"));
    const publishButton = [...container.querySelectorAll("button")]
      .find((node) => node.textContent?.includes("Publish release v1"));
    expect(prepareButton).toBeTruthy();
    expect(publishButton).toBeTruthy();
    expect(prepareButton?.hasAttribute("disabled")).toBe(true);
    expect(publishButton?.hasAttribute("disabled")).toBe(true);
    const checkbox = container.querySelector("input[type='checkbox']");
    expect(checkbox).toBeTruthy();

    await act(async () => {
      checkbox?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });
    expect(prepareButton?.hasAttribute("disabled")).toBe(false);

    await act(async () => {
      prepareButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(container.textContent ?? "").toContain("Signed production publish intent prepared");
    expect(container.textContent ?? "").toContain("portal_blueprint_release_fixture");
    expect(container.textContent ?? "").toContain("release_scoped_preflight");
    expect(container.textContent ?? "").toContain("Manual portfolio intake");
    const confirmationInput = container.querySelector(`input[placeholder='${intent.confirmation.requiredPhrase}']`);
    expect(confirmationInput).toBeTruthy();

    await act(async () => {
      if (confirmationInput instanceof HTMLInputElement) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        setter?.call(confirmationInput, intent.confirmation.requiredPhrase);
      }
      confirmationInput?.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });
    expect(publishButton?.hasAttribute("disabled")).toBe(false);

    await act(async () => {
      publishButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/admin/accelerator/solutions/client-portal/publish-intent",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/admin/accelerator/solutions/client-portal/publish",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const requestBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(requestBody).toMatchObject({
      accessMode: "community_self_serve",
      communitySelfServeConfirmed: true,
      confirmationPhrase: intent.confirmation.requiredPhrase,
      publishIntent: { intentId: "publish_intent_test" },
      portalId: PORTAL_ID,
      tenantSlug: TENANT_SLUG,
    });
    expect(requestBody.selectedUserIds).toBeUndefined();

    const text = container.textContent ?? "";
    expect(text).toContain("Temporal provisioning completed");
    expect(text).toContain("App URL");
    expect(text).toContain("http://lvh.me:3000/app/portal/portal_live?releaseId=release_live");
    expect(text).toContain("Tenant portal");
    expect(text).toContain("BFN member portal");
    expect(text).toContain("Package artifact");
    expect(text).toContain("accelerator/packages/release_live.zip");
    expect(text).toContain("Artifact URI");
    expect(text).toContain("s3://portal-artifacts/release_live.zip");
    expect(text).toContain("Member access");
    expect(text).toContain("ready");
    expect(text).toContain("Member access jobs");
    expect(text).toContain("community self-serve");
    expect(text).toContain("Sync status");
    expect(text).toContain("queued");
    expect(text).toContain("Widget sync jobs");
    expect(text).toContain("Open app");

    await act(async () => root.unmount());
  });

  it("builds a publish intent request that creates a fresh portal when release is not yet bound", () => {
    const draft = buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      generatedAt: "2026-05-16T13:20:00.000Z",
      selectedWidgetIds: ["venture_summary"],
      solutionSlug: SOLUTION_SLUG,
      sourceKinds: ["manual"],
      tenantId: TENANT_ID,
      title: "Fresh Super Admin portal",
    });
    expect(buildPublishIntentRequestBody({
      communitySelfServeConfirmed: true,
      solution: serializeClientPortalSolutionDraftForEditor(draft),
      tenantSlug: TENANT_SLUG,
    })).toMatchObject({
      createPortal: true,
      expectedUpdatedAt: draft.updatedAt,
      portalCreateIdempotencyKey: draft.solutionDesignSessionId,
      portalName: "Fresh Super Admin portal",
      tenantSlug: TENANT_SLUG,
    });
  });

  it("refuses to build a community self-serve publish body without operator confirmation", () => {
    const draft = buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      generatedAt: "2026-05-16T13:20:00.000Z",
      selectedWidgetIds: ["venture_summary"],
      solutionSlug: SOLUTION_SLUG,
      sourceKinds: ["manual"],
      tenantId: TENANT_ID,
    });

    expect(() => buildPublishIntentRequestBody({
      solution: serializeClientPortalSolutionDraftForEditor(draft),
      tenantSlug: TENANT_SLUG,
    })).toThrow("Confirm community self-serve access");
  });

  it("builds a stable portal create request for an unbound release", () => {
    const draft = buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      generatedAt: "2026-05-16T13:20:00.000Z",
      selectedWidgetIds: ["venture_summary"],
      solutionSlug: SOLUTION_SLUG,
      sourceKinds: ["manual"],
      tenantId: TENANT_ID,
      title: "Fresh portal",
    });

    expect(buildCreatePortalRequestBody({
      solution: serializeClientPortalSolutionDraftForEditor(draft),
      tenantSlug: TENANT_SLUG,
    })).toMatchObject({
      expectedUpdatedAt: draft.updatedAt,
      portalCreateIdempotencyKey: draft.solutionDesignSessionId,
      portalName: "Fresh portal",
      tenantSlug: TENANT_SLUG,
    });
  });
});

function buildReleaseWorkspaceData() {
  const draft = updateClientPortalSolutionDraftFromEditor({
    actorUserId: "operator@example.com",
    draft: buildClientPortalSolutionDraft({
      actorUserId: "operator@example.com",
      generatedAt: "2026-05-16T13:20:00.000Z",
      selectedWidgetIds: ["venture_summary"],
      solutionSlug: SOLUTION_SLUG,
      sourceKinds: ["manual"],
      tenantId: TENANT_ID,
    }),
    update: {
      sourceMappings: [buildPortalSourceMapping({
        fieldMappings: VENTURE_SUMMARY_FIELDS,
        objectClass: "client",
        sourceKind: "manual",
        tenantId: TENANT_ID,
      })],
      updatedAt: "2026-05-16T13:20:30.000Z",
    },
  });
  const sourceMappingId = draft.sourceMappings[0]?.mappingId;
  if (!sourceMappingId) throw new Error("Expected source mapping.");
  const bound = bindClientPortalSolutionDraftToPortal({
    boundAt: "2026-05-16T13:21:00.000Z",
    connectorBindings: [{
      bindingId: "connector_manual_ready",
      connectionState: "connected",
      displayName: "Manual portfolio intake",
      metadata: {
        configuredBy: "operator@example.com",
        sourceMappingId,
        sourceRef: "manual://portfolio-intake",
      },
      primitiveRoute: "accelerator.source.capture",
      sourceKind: "manual",
    }],
    draft,
    portalId: PORTAL_ID,
  });
  const solution = serializeClientPortalSolutionDraftForEditor(bound);
  const availableWidgets = buildAvailableWidgetRows();
  const builder = buildSolutionPortalBlockDesignerState({
    solution,
    tenantName: "BFN UofT",
    widgets: availableWidgets,
  });

  return {
    availableWidgets,
    backend: buildSolutionsWorkspaceBackendState({ configured: true }),
    builder,
    designHref: `/admin/accelerator/solutions/${SOLUTION_SLUG}?tenantSlug=${TENANT_SLUG}`,
    error: null,
    generatedAt: "2026-05-16T13:22:00.000Z",
    solution,
    solutionsHref: `/admin/accelerator/solutions?tenantSlug=${TENANT_SLUG}`,
    stage: "release" as const,
    stageHrefs: {
      contracts: `/admin/accelerator/solutions/${SOLUTION_SLUG}?tenantSlug=${TENANT_SLUG}&stage=contracts`,
      design: `/admin/accelerator/solutions/${SOLUTION_SLUG}?tenantSlug=${TENANT_SLUG}`,
      release: `/admin/accelerator/solutions/${SOLUTION_SLUG}?tenantSlug=${TENANT_SLUG}&stage=release`,
    },
    tenantName: "BFN UofT",
    tenantSlug: TENANT_SLUG,
  };
}

function buildProvisioningPayload(solution: ReturnType<typeof buildReleaseWorkspaceData>["solution"]) {
  return {
    solution: {
      ...solution,
      status: "published",
    },
    generatedAppHref: "/app/portal/portal_live?releaseId=release_live",
    generatedAppUrl: "http://lvh.me:3000/app/portal/portal_live?releaseId=release_live",
    tenantPortal: {
      name: "BFN member portal",
      phase: "active",
      portalId: PORTAL_ID,
      slug: "bfn-member-portal",
      url: "http://lvh.me:3000/t/bfn-member-portal",
    },
    portalInstance: {
      blueprintReleaseId: "release_live",
      portalId: PORTAL_ID,
      portalInstanceId: "portal_instance_live",
      runtimeState: "instantiated",
      selectedUserCount: 0,
    },
    portalApp: {
      appId: "portal_app_live",
      blueprintReleaseId: "release_live",
      ingestionPrimitive: "accelerator.source.capture",
      selectedUserCount: 0,
      setupPrimitive: "accelerator.portal.instantiate_solution",
    },
    temporal: {
      runId: "temporal-run-1",
      taskQueue: "accelerator-primitives",
      workflowId: "accelerator.workflow.portal_app_provisioning:portal_live:release_live",
      workflowType: "accelerator.workflow.portal_app_provisioning",
    },
    dataSources: [{
      connectionState: "connected",
      displayName: "Manual portfolio intake",
      mappingId: "mapping_live",
      sourceKind: "manual",
      widgetRequirementCount: 1,
    }],
    packageArtifact: {
      archiveByteLength: 4096,
      archiveMediaType: "application/zip",
      archiveSha256: "sha256-release-live",
      artifactId: "artifact_live",
      objectStoreKey: "accelerator/packages/release_live.zip",
      objectStoreUri: "s3://portal-artifacts/release_live.zip",
      storageProvider: "s3",
      storageStatus: "stored",
    },
    memberAccess: {
      failedCount: 0,
      invitationCount: 0,
      jobResults: [],
      membershipCount: 0,
      mode: "activated",
      productionReady: true,
      relationshipTupleCount: 0,
      skippedCount: 0,
    },
    sharedWidgetSync: {
      jobs: { count: 1 },
      persistedCounts: {
        artifacts: 1,
        memberAccessJobs: 3,
        sharedWidgetSyncJobs: 1,
      },
      result: {
        queuedAt: "2026-05-16T13:21:00.000Z",
        queuedWidgetCount: 1,
      },
      status: "queued",
    },
    negationAudit: {
      blockingWeaknesses: [],
      productionReady: true,
    },
  };
}

function buildPublishIntent(solution: ReturnType<typeof buildReleaseWorkspaceData>["solution"]) {
  const evidence = {
    tenant: { tenantId: TENANT_ID, tenantSlug: TENANT_SLUG, tenantName: "BFN UofT" },
    operator: {
      platformAdminUserId: "operator@example.com",
      email: "operator@example.com",
      provider: "email",
      sessionFingerprint: "sha256:session-fingerprint",
      writeUserId: "operator@example.com",
    },
    solution: {
      solutionId: solution.solutionId,
      solutionSlug: solution.solutionSlug,
      title: solution.title,
      currentStatus: solution.status,
      expectedUpdatedAt: solution.updatedAt,
    },
    portal: { portalId: PORTAL_ID, name: "BFN member portal", slug: "bfn-member-portal" },
    release: {
      releaseId: "portal_blueprint_release_fixture",
      publishedAt: "2026-05-16T13:22:30.000Z",
      expectedDraftStatus: "published" as const,
      expectedRuntimeState: "published" as const,
      generatedAppUrl: "http://localhost/app/portal/portal_live?releaseId=portal_blueprint_release_fixture",
      generatedAppUrlScope: "release_scoped_preflight" as const,
      releaseInputHash: "release-input-hash",
      releaseProvenanceHash: "release-provenance-hash",
      blueprintHash: "blueprint-hash",
    },
    access: {
      mode: "tenant_members",
      selectedUserCount: 0,
      selectedUserIdsHash: null,
      communitySelfServeConfirmed: true,
      accessPolicyHash: "access-policy-hash",
    },
    connectorReadiness: {
      bindingCount: 1,
      connectorBindingHash: "connector-binding-hash",
      bindings: [{
        bindingId: "connector_manual_ready",
        sourceKind: "manual",
        displayName: "Manual portfolio intake",
        connectionState: "connected",
        primitiveRoute: "accelerator.source.capture",
      }],
    },
  };
  return {
    schema: "accelerator.super_admin.client_portal_publish_intent" as const,
    version: 1 as const,
    intentId: "publish_intent_test",
    createdAt: "2026-05-16T13:22:30.000Z",
    expiresAt: "2026-05-16T13:32:30.000Z",
    evidenceHash: "intent-hash",
    evidence,
    confirmation: { requiredPhrase: `PUBLISH ${TENANT_SLUG}/${SOLUTION_SLUG} TO ${evidence.release.generatedAppUrl} RELEASE ${evidence.release.releaseId} AT ${evidence.release.publishedAt} EVIDENCE ${hashAcceleratorPrimitiveValue(evidence)}` },
    signature: "signed",
  };
}
