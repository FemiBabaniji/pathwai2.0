import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireTenantSlugRequestRoleMock,
  getTenantCrudDbMock,
  loadSmartIntakeBankWorkspaceMock,
  createImmigrationBankQuestionDraftMock,
  importCanonicalImmigrationBankForTenantMock,
  loadSmartIntakeBankQuestionDetailMock,
  publishImmigrationBankQuestionVersionMock,
  reviewImmigrationProfileUpdateProposalMock,
} = vi.hoisted(() => ({
  requireTenantSlugRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadSmartIntakeBankWorkspaceMock: vi.fn(),
  createImmigrationBankQuestionDraftMock: vi.fn(),
  importCanonicalImmigrationBankForTenantMock: vi.fn(),
  loadSmartIntakeBankQuestionDetailMock: vi.fn(),
  publishImmigrationBankQuestionVersionMock: vi.fn(),
  reviewImmigrationProfileUpdateProposalMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantSlugRequestRole: requireTenantSlugRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/immigration/smart-intakes/bank-service", () => ({
  loadSmartIntakeBankWorkspace: loadSmartIntakeBankWorkspaceMock,
  createImmigrationBankQuestionDraft: createImmigrationBankQuestionDraftMock,
  loadSmartIntakeBankQuestionDetail: loadSmartIntakeBankQuestionDetailMock,
  publishImmigrationBankQuestionVersion: publishImmigrationBankQuestionVersionMock,
  reviewImmigrationProfileUpdateProposal: reviewImmigrationProfileUpdateProposalMock,
  updateImmigrationBankQuestionDraft: vi.fn(),
  archiveImmigrationBankQuestionVersion: vi.fn(),
  upsertImmigrationBankFormRequirement: vi.fn(),
  upsertImmigrationBankFormFieldMapping: vi.fn(),
  createImmigrationProfileUpdateProposal: vi.fn(),
}));

vi.mock("@/lib/immigration/smart-intakes/canonical-bank-import", () => ({
  importCanonicalImmigrationBankForTenant: importCanonicalImmigrationBankForTenantMock,
}));

describe("accelerator smart-intake bank routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantSlugRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN UofT" },
        user: { id: "user-1", email: "editor@example.com" },
      },
    });
    getTenantCrudDbMock.mockReturnValue({ ok: true });
  });

  it("loads the SQL-backed question bank workspace", async () => {
    loadSmartIntakeBankWorkspaceMock.mockResolvedValue({
      bankVersionLabel: "sql:2026-05-07.v1",
      forms: [],
      questions: [],
    });

    const { GET } = await import("@/app/api/accelerator/smart-intakes/bank/route");
    const response = await GET(new NextRequest("http://localhost/api/accelerator/smart-intakes/bank?tenantSlug=bfn-uoft"));

    expect(response.status).toBe(200);
    expect(loadSmartIntakeBankWorkspaceMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
    });
  });

  it("creates a bank question draft", async () => {
    createImmigrationBankQuestionDraftMock.mockResolvedValue({
      id: "question-1",
    });

    const { POST } = await import("@/app/api/accelerator/smart-intakes/bank/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/smart-intakes/bank", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        action: "create_question_draft",
        canonicalIdentifier: "client.full_name",
        prompt: "What is your full legal name as it appears on your passport?",
      }),
    }));

    expect(response.status).toBe(201);
    expect(createImmigrationBankQuestionDraftMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      actorUserId: "user-1",
      canonicalIdentifier: "client.full_name",
    }));
  });

  it("imports the canonical immigration bank into SQL", async () => {
    importCanonicalImmigrationBankForTenantMock.mockResolvedValue({
      formCount: 27,
      questionCount: 172,
      documentVersionLabel: "canonical-bank-12345678",
    });

    const { POST } = await import("@/app/api/accelerator/smart-intakes/bank/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/smart-intakes/bank", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        action: "import_canonical_bank",
      }),
    }));

    expect(response.status).toBe(201);
    expect(importCanonicalImmigrationBankForTenantMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      actorUserId: "user-1",
    });
  });

  it("loads question detail from the bank detail route", async () => {
    loadSmartIntakeBankQuestionDetailMock.mockResolvedValue({
      id: "question-1",
      canonicalIdentifier: "client.full_name",
    });

    const { GET } = await import("@/app/api/accelerator/smart-intakes/bank/[questionId]/route");
    const response = await GET(
      new NextRequest("http://localhost/api/accelerator/smart-intakes/bank/question-1?tenantSlug=bfn-uoft"),
      { params: Promise.resolve({ questionId: "question-1" }) },
    );

    expect(response.status).toBe(200);
    expect(loadSmartIntakeBankQuestionDetailMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      questionId: "question-1",
    });
  });

  it("publishes a question version through the detail route", async () => {
    publishImmigrationBankQuestionVersionMock.mockResolvedValue({
      id: "version-2",
      status: "published",
    });

    const { PATCH } = await import("@/app/api/accelerator/smart-intakes/bank/[questionId]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/accelerator/smart-intakes/bank/question-1", {
        method: "PATCH",
        body: JSON.stringify({
          tenantSlug: "bfn-uoft",
          action: "publish",
          versionId: "version-2",
        }),
      }),
      { params: Promise.resolve({ questionId: "question-1" }) },
    );

    expect(response.status).toBe(200);
    expect(publishImmigrationBankQuestionVersionMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      actorUserId: "user-1",
      versionId: "version-2",
    });
  });

  it("reviews profile update proposals", async () => {
    reviewImmigrationProfileUpdateProposalMock.mockResolvedValue({
      id: "proposal-1",
      proposalStatus: "committed",
    });

    const { PATCH } = await import("@/app/api/accelerator/smart-intakes/bank/proposals/[proposalId]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/accelerator/smart-intakes/bank/proposals/proposal-1", {
        method: "PATCH",
        body: JSON.stringify({
          tenantSlug: "bfn-uoft",
          decision: "approve",
        }),
      }),
      { params: Promise.resolve({ proposalId: "proposal-1" }) },
    );

    expect(response.status).toBe(200);
    expect(reviewImmigrationProfileUpdateProposalMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
      actorUserId: "user-1",
      proposalId: "proposal-1",
      decision: "approve",
    });
  });
});
