import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  loadTenantPortalMock,
  listImmigrationSmartIntakesMock,
  createImmigrationSmartIntakeDraftMock,
  loadImmigrationSmartIntakeMock,
  sendImmigrationSmartIntakeMock,
  updateImmigrationSmartIntakeQuestionThreadMock,
  createImmigrationSmartIntakeCommentMock,
  commitImmigrationSmartIntakeApprovedAnswersMock,
  reshareFlaggedImmigrationSmartIntakeQuestionsMock,
  queueImmigrationSmartIntakeGenerationRunMock,
  queueImmigrationSmartIntakeRenderRunMock,
  rebaseImmigrationSmartIntakeToLatestFormVersionsMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  listImmigrationSmartIntakesMock: vi.fn(),
  createImmigrationSmartIntakeDraftMock: vi.fn(),
  loadImmigrationSmartIntakeMock: vi.fn(),
  sendImmigrationSmartIntakeMock: vi.fn(),
  updateImmigrationSmartIntakeQuestionThreadMock: vi.fn(),
  createImmigrationSmartIntakeCommentMock: vi.fn(),
  commitImmigrationSmartIntakeApprovedAnswersMock: vi.fn(),
  reshareFlaggedImmigrationSmartIntakeQuestionsMock: vi.fn(),
  queueImmigrationSmartIntakeGenerationRunMock: vi.fn(),
  queueImmigrationSmartIntakeRenderRunMock: vi.fn(),
  rebaseImmigrationSmartIntakeToLatestFormVersionsMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  loadTenantPortal: loadTenantPortalMock,
}));

vi.mock("@/lib/immigration/smart-intakes/service", () => ({
  listImmigrationSmartIntakes: listImmigrationSmartIntakesMock,
  createImmigrationSmartIntakeDraft: createImmigrationSmartIntakeDraftMock,
  loadImmigrationSmartIntake: loadImmigrationSmartIntakeMock,
  sendImmigrationSmartIntake: sendImmigrationSmartIntakeMock,
  updateImmigrationSmartIntakeQuestionThread: updateImmigrationSmartIntakeQuestionThreadMock,
  createImmigrationSmartIntakeComment: createImmigrationSmartIntakeCommentMock,
  commitImmigrationSmartIntakeApprovedAnswers: commitImmigrationSmartIntakeApprovedAnswersMock,
  reshareFlaggedImmigrationSmartIntakeQuestions: reshareFlaggedImmigrationSmartIntakeQuestionsMock,
  queueImmigrationSmartIntakeGenerationRun: queueImmigrationSmartIntakeGenerationRunMock,
  queueImmigrationSmartIntakeRenderRun: queueImmigrationSmartIntakeRenderRunMock,
  rebaseImmigrationSmartIntakeToLatestFormVersions: rebaseImmigrationSmartIntakeToLatestFormVersionsMock,
}));

describe("immigration smart-intake routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "global-bridge", name: "Global Bridge" },
        user: { id: "user-1", email: "consultant@example.com" },
      },
    });
    getTenantCrudDbMock.mockReturnValue({ ok: true });
    loadTenantPortalMock.mockResolvedValue({
      id: "portal-1",
      tenant_id: "tenant-1",
    });
  });

  it("creates a Smart Intake draft from the operator route", async () => {
    createImmigrationSmartIntakeDraftMock.mockResolvedValue({
      requestId: "request-1",
      requestGroupId: "group-1",
      compiledQuestionnaire: { id: "questionnaire-1", questions: [] },
      portalState: null,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/smart-intakes/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/smart-intakes", {
      method: "POST",
      body: JSON.stringify({
        title: "e-APR full intake",
        stageKey: "eapr_preparation",
        formTemplateVersionIds: ["version-1"],
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response?.status).toBe(201);
    expect(createImmigrationSmartIntakeDraftMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      stageKey: "eapr_preparation",
      formTemplateVersionIds: ["version-1"],
    }));
  });

  it("queues a generation run from the Smart Intake detail route", async () => {
    queueImmigrationSmartIntakeGenerationRunMock.mockResolvedValue({
      renderRunId: "render-1",
      portalState: null,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/smart-intakes/[requestId]/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/smart-intakes/request-1", {
      method: "POST",
      body: JSON.stringify({
        action: "queue_generation",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", requestId: "request-1" }),
    });

    expect(response?.status).toBe(200);
    expect(queueImmigrationSmartIntakeGenerationRunMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      requestId: "request-1",
    }));
  });

  it("keeps queue_render as a backward-compatible alias", async () => {
    queueImmigrationSmartIntakeRenderRunMock.mockResolvedValue({
      renderRunId: "render-legacy",
      portalState: null,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/smart-intakes/[requestId]/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/smart-intakes/request-1", {
      method: "POST",
      body: JSON.stringify({
        action: "queue_render",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", requestId: "request-1" }),
    });

    expect(response?.status).toBe(200);
    expect(queueImmigrationSmartIntakeRenderRunMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      requestId: "request-1",
    }));
  });

  it("rebases pinned Smart Intake form versions from the detail route", async () => {
    rebaseImmigrationSmartIntakeToLatestFormVersionsMock.mockResolvedValue({
      requestId: "request-1",
      formTemplateVersionIds: ["version-2"],
      portalState: null,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/smart-intakes/[requestId]/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/smart-intakes/request-1", {
      method: "POST",
      body: JSON.stringify({
        action: "rebase_form_versions",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", requestId: "request-1" }),
    });

    expect(response?.status).toBe(200);
    expect(rebaseImmigrationSmartIntakeToLatestFormVersionsMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      requestId: "request-1",
    }));
  });
});
