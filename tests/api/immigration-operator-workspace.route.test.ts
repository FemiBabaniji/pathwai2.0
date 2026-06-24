import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  loadTenantPortalMock,
  createImmigrationOperatorWorkspaceIntakeMock,
  previewImmigrationOperatorWorkspaceIntakeMock,
  createImmigrationOperatorWorkspaceRequestMock,
  createImmigrationOperatorWorkspaceNoteMock,
  uploadImmigrationOperatorWorkspaceDocumentMock,
  reviewImmigrationOperatorWorkspaceDocumentMock,
  listImmigrationCaseBlueprintsMock,
  listImmigrationMatterFormGenerationReadinessMock,
  loadImmigrationMatterFormGenerationDetailMock,
  connectImmigrationMatterGeneratedPdfToExtensionServerMock,
  loadImmigrationMatterGeneratedPreviewArtifactMock,
  queueImmigrationMatterFormGenerationRunMock,
  requestImmigrationMatterFormMissingAnswersMock,
  saveImmigrationMatterFormOperatorAnswersMock,
  reprocessImmigrationOperatorWorkspaceDocumentsMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  createImmigrationOperatorWorkspaceIntakeMock: vi.fn(),
  previewImmigrationOperatorWorkspaceIntakeMock: vi.fn(),
  createImmigrationOperatorWorkspaceRequestMock: vi.fn(),
  createImmigrationOperatorWorkspaceNoteMock: vi.fn(),
  uploadImmigrationOperatorWorkspaceDocumentMock: vi.fn(),
  reviewImmigrationOperatorWorkspaceDocumentMock: vi.fn(),
  listImmigrationCaseBlueprintsMock: vi.fn(),
  listImmigrationMatterFormGenerationReadinessMock: vi.fn(),
  loadImmigrationMatterFormGenerationDetailMock: vi.fn(),
  connectImmigrationMatterGeneratedPdfToExtensionServerMock: vi.fn(),
  loadImmigrationMatterGeneratedPreviewArtifactMock: vi.fn(),
  queueImmigrationMatterFormGenerationRunMock: vi.fn(),
  requestImmigrationMatterFormMissingAnswersMock: vi.fn(),
  saveImmigrationMatterFormOperatorAnswersMock: vi.fn(),
  reprocessImmigrationOperatorWorkspaceDocumentsMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  loadTenantPortal: loadTenantPortalMock,
}));

vi.mock("@/lib/immigration/workspace/write-service", () => ({
  createImmigrationOperatorWorkspaceIntake: createImmigrationOperatorWorkspaceIntakeMock,
  previewImmigrationOperatorWorkspaceIntake: previewImmigrationOperatorWorkspaceIntakeMock,
  createImmigrationOperatorWorkspaceRequest: createImmigrationOperatorWorkspaceRequestMock,
  createImmigrationOperatorWorkspaceNote: createImmigrationOperatorWorkspaceNoteMock,
  uploadImmigrationOperatorWorkspaceDocument: uploadImmigrationOperatorWorkspaceDocumentMock,
  reviewImmigrationOperatorWorkspaceDocument: reviewImmigrationOperatorWorkspaceDocumentMock,
  reprocessImmigrationOperatorWorkspaceDocuments: reprocessImmigrationOperatorWorkspaceDocumentsMock,
}));

vi.mock("@/lib/immigration/workspace/instantiation-contract", () => ({
  listImmigrationCaseBlueprints: listImmigrationCaseBlueprintsMock,
}));

vi.mock("@/lib/immigration/smart-intakes/service", () => ({
  listImmigrationMatterFormGenerationReadiness: listImmigrationMatterFormGenerationReadinessMock,
  loadImmigrationMatterFormGenerationDetail: loadImmigrationMatterFormGenerationDetailMock,
  connectImmigrationMatterGeneratedPdfToExtensionServer: connectImmigrationMatterGeneratedPdfToExtensionServerMock,
  loadImmigrationMatterGeneratedPreviewArtifact: loadImmigrationMatterGeneratedPreviewArtifactMock,
  queueImmigrationMatterFormGenerationRun: queueImmigrationMatterFormGenerationRunMock,
  requestImmigrationMatterFormMissingAnswers: requestImmigrationMatterFormMissingAnswersMock,
  saveImmigrationMatterFormOperatorAnswers: saveImmigrationMatterFormOperatorAnswersMock,
}));

describe("immigration operator workspace routes", () => {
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

  it("creates a new immigration client intake portal from the operator intake payload", async () => {
    createImmigrationOperatorWorkspaceIntakeMock.mockResolvedValue({
      ok: true,
      result: {
        portalId: "portal-2",
        portalSlug: "priya-singh-immigration-workspace",
        matterId: "matter-2",
        operatorWorkspaceHref: "/dashboard/portal-preview/portal-2",
        publicPortalPath: "/i/portal/priya-singh-immigration-workspace",
        portalState: null,
        instantiation: null,
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/intake/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/intake", {
      method: "POST",
      body: JSON.stringify({
        blueprintId: "blueprint-1",
        clientName: "Priya Singh",
        matterType: "Permanent residence case",
        pathway: "Express Entry",
        currentStageKey: "eligibility_assessment",
        principalApplicant: {
          displayName: "Priya Singh",
          email: "priya@example.com",
        },
        familyMembers: [
          {
            roleKey: "spouse",
            displayName: "Arjun Singh",
            accompanying: true,
          },
        ],
        starterSetup: {
          launchQuestionnaire: true,
          requestPrincipalPassport: true,
          offerBookingCall: true,
          booking: {
            provider: "calendly",
            embedUrl: "https://calendly.com/global-bridge/review",
          },
        },
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      portalId: "portal-2",
      operatorWorkspaceHref: "/dashboard/portal-preview/portal-2",
    });
    expect(createImmigrationOperatorWorkspaceIntakeMock).toHaveBeenCalledWith(expect.objectContaining({
      context: expect.objectContaining({
        tenant: expect.objectContaining({ id: "tenant-1" }),
        user: expect.objectContaining({ id: "user-1" }),
      }),
      input: expect.objectContaining({
        clientName: "Priya Singh",
        blueprintId: "blueprint-1",
        principalApplicant: expect.objectContaining({
          displayName: "Priya Singh",
          email: "priya@example.com",
        }),
        familyMembers: [
          expect.objectContaining({
            roleKey: "spouse",
            displayName: "Arjun Singh",
          }),
        ],
      }),
    }));
  });

  it("previews a resolved immigration case constitution from the intake payload", async () => {
    previewImmigrationOperatorWorkspaceIntakeMock.mockResolvedValue({
      ok: true,
      result: {
        blueprint: "Express Entry PR",
        preview: {
          contract: {
            blueprintId: "blueprint-1",
            blueprintSlug: "express-entry-pr",
            blueprintTitle: "Express Entry PR",
            blueprintVersion: 1,
          },
          summary: {
            declaredFacts: [{ label: "Blueprint", value: "Express Entry PR" }],
            obligationGroups: [],
            widgets: [],
          },
        },
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/intake/preview/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/intake/preview", {
      method: "POST",
      body: JSON.stringify({
        blueprintId: "blueprint-1",
        clientName: "Priya Singh",
        principalApplicant: {
          displayName: "Priya Singh",
          email: "priya@example.com",
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      blueprint: "Express Entry PR",
      preview: {
        summary: {
          declaredFacts: [{ label: "Blueprint", value: "Express Entry PR" }],
        },
      },
    });
    expect(previewImmigrationOperatorWorkspaceIntakeMock).toHaveBeenCalledWith(expect.objectContaining({
      input: expect.objectContaining({
        blueprintId: "blueprint-1",
        clientName: "Priya Singh",
      }),
    }));
  });

  it("lists available immigration case blueprints for the operator intake", async () => {
    listImmigrationCaseBlueprintsMock.mockResolvedValue([
      {
        id: "blueprint-1",
        slug: "express-entry-pr",
        title: "Express Entry PR",
      },
    ]);

    const { GET } = await import("@/app/api/immigration/operator-workspace/blueprints/route");
    const response = await GET(new NextRequest("http://localhost/api/immigration/operator-workspace/blueprints"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      blueprints: [
        {
          id: "blueprint-1",
          slug: "express-entry-pr",
          title: "Express Entry PR",
        },
      ],
    });
    expect(listImmigrationCaseBlueprintsMock).toHaveBeenCalledWith({
      db: { ok: true },
      tenantId: "tenant-1",
    });
  });

  it("creates an immigration operator workspace request from the case builder payload", async () => {
    createImmigrationOperatorWorkspaceRequestMock.mockResolvedValue({
      ok: true,
      result: {
        requestId: "request-1",
        requestGroupId: "group-1",
        portalState: null,
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/requests/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/requests", {
      method: "POST",
      body: JSON.stringify({
        surfaceType: "form",
        stageKey: "eligibility_assessment",
        title: "Complete your intake questionnaire",
        description: "Share the missing pathway details.",
        requestGroupTitle: "Assessment and intake",
        questionnaireTemplate: {
          title: "Immigration intake questionnaire",
          questions: [
            {
              id: "question-1",
              label: "Current status",
              type: "single_select",
              required: true,
              options: [
                { id: "worker", label: "Worker" },
              ],
            },
          ],
        },
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      requestId: "request-1",
      requestGroupId: "group-1",
    });
    expect(createImmigrationOperatorWorkspaceRequestMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      input: expect.objectContaining({
        surfaceType: "form",
        stageKey: "eligibility_assessment",
        title: "Complete your intake questionnaire",
      }),
    }));
  });

  it("creates a consultant note from the operator workspace composer", async () => {
    createImmigrationOperatorWorkspaceNoteMock.mockResolvedValue({
      ok: true,
      result: {
        noteId: "note-1",
        portalState: null,
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/notes/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/notes", {
      method: "POST",
      body: JSON.stringify({
        body: "We are waiting on the final proof-of-funds package.",
        pinned: true,
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      noteId: "note-1",
    });
    expect(createImmigrationOperatorWorkspaceNoteMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      body: "We are waiting on the final proof-of-funds package.",
      pinned: true,
    }));
  });

  it("uploads a consultant-led document into the operator workspace", async () => {
    uploadImmigrationOperatorWorkspaceDocumentMock.mockResolvedValue({
      ok: true,
      result: {
        documentId: "document-1",
        requestId: "request-2",
        document: null,
        portalState: null,
      },
    });

    const formData = new FormData();
    formData.set("requestId", "request-2");
    formData.set("personId", "person-1");
    formData.set("stageKey", "profile_preparation");
    formData.set("label", "Passport bio page");
    formData.set("classification", "passport");
    formData.set("file", new File(["passport"], "passport.pdf", { type: "application/pdf" }));

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/documents/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/documents", {
      method: "POST",
      body: formData,
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      documentId: "document-1",
      requestId: "request-2",
    });
    expect(uploadImmigrationOperatorWorkspaceDocumentMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      requestId: "request-2",
      personId: "person-1",
      stageKey: "profile_preparation",
      label: "Passport bio page",
      classification: "passport",
      file: expect.any(File),
    }));
  });

  it("uploads a consultant resume as a supporting document into the operator workspace", async () => {
    uploadImmigrationOperatorWorkspaceDocumentMock.mockResolvedValue({
      ok: true,
      result: {
        documentId: "document-2",
        requestId: null,
        document: null,
        portalState: null,
      },
    });

    const formData = new FormData();
    formData.set("personId", "person-2");
    formData.set("stageKey", "profile_preparation");
    formData.set("label", "Amara Okafor resume");
    formData.set("classification", "supporting_document");
    formData.set("file", new File(["resume"], "amara-okafor-resume.pdf", { type: "application/pdf" }));

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/documents/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/documents", {
      method: "POST",
      body: formData,
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      documentId: "document-2",
      requestId: null,
    });
    expect(uploadImmigrationOperatorWorkspaceDocumentMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      requestId: null,
      personId: "person-2",
      stageKey: "profile_preparation",
      label: "Amara Okafor resume",
      classification: "supporting_document",
      file: expect.any(File),
    }));
  });

  it("reviews a consultant-led document from the operator workspace", async () => {
    reviewImmigrationOperatorWorkspaceDocumentMock.mockResolvedValue({
      ok: true,
      result: {
        document: null,
        canonicalAnswerCount: 3,
        portalState: null,
      },
    });

    const { PATCH } = await import("@/app/api/immigration/operator-workspace/[portalId]/documents/[documentId]/route");
    const response = await PATCH(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/documents/document-1", {
      method: "PATCH",
      body: JSON.stringify({
        action: "approve",
        note: "Passport fields matched the uploaded PDF.",
        editedCanonicalAnswers: [
          {
            canonicalPath: "client.passport_number",
            value: "M8765432",
          },
        ],
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", documentId: "document-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      canonicalAnswerCount: 3,
    });
    expect(reviewImmigrationOperatorWorkspaceDocumentMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      documentId: "document-1",
      action: "approve",
      note: "Passport fields matched the uploaded PDF.",
      editedCanonicalAnswers: [
        {
          canonicalPath: "client.passport_number",
          value: "M8765432",
        },
      ],
    }));
  });

  it("lists matter-bank form readiness from the operator workspace", async () => {
    listImmigrationMatterFormGenerationReadinessMock.mockResolvedValue([
      {
        formTemplateId: "form-1",
        formTemplateVersionId: "version-1",
        officialFormCode: "IMM 0008",
        title: "Generic Application Form",
      },
    ]);

    const { GET } = await import("@/app/api/immigration/operator-workspace/[portalId]/form-generation/route");
    const response = await GET(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation"), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      forms: [
        expect.objectContaining({
          formTemplateVersionId: "version-1",
          officialFormCode: "IMM 0008",
        }),
      ],
    });
    expect(listImmigrationMatterFormGenerationReadinessMock).toHaveBeenCalledWith({
      db: { ok: true },
      portalId: "portal-1",
      tenantId: "tenant-1",
    });
  });

  it("queues a matter-bank PDF generation run from the form-generation route", async () => {
    queueImmigrationMatterFormGenerationRunMock.mockResolvedValue({
      renderRunId: "render-1",
      portalState: null,
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/form-generation/[formTemplateVersionId]/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation/version-1", {
      method: "POST",
      body: JSON.stringify({
        action: "generate",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", formTemplateVersionId: "version-1" }),
    });

    expect(response.status).toBe(200);
    expect(queueImmigrationMatterFormGenerationRunMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      formTemplateVersionId: "version-1",
    }));
  });

  it("saves operator answers and reprocesses documents from the matter-bank form route", async () => {
    saveImmigrationMatterFormOperatorAnswersMock.mockResolvedValue({
      detail: null,
      portalState: null,
    });
    loadImmigrationMatterFormGenerationDetailMock.mockResolvedValue({
      allFields: [
        { canonicalPath: "client.passport_number" },
      ],
    });
    reprocessImmigrationOperatorWorkspaceDocumentsMock.mockResolvedValue({
      ok: true,
      result: {
        documentCount: 1,
        portalState: null,
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/form-generation/[formTemplateVersionId]/route");

    const saveResponse = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation/version-1", {
      method: "POST",
      body: JSON.stringify({
        action: "save_operator_answers",
        answers: [
          {
            canonicalPath: "client.passport_number",
            questionId: "question-1",
            value: "M8765432",
          },
        ],
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", formTemplateVersionId: "version-1" }),
    });

    expect(saveResponse.status).toBe(200);
    expect(saveImmigrationMatterFormOperatorAnswersMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      formTemplateVersionId: "version-1",
      answers: [
        {
          canonicalPath: "client.passport_number",
          questionId: "question-1",
          value: "M8765432",
        },
      ],
    }));

    const processResponse = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation/version-1", {
      method: "POST",
      body: JSON.stringify({
        action: "process_documents",
      }),
    }), {
      params: Promise.resolve({ portalId: "portal-1", formTemplateVersionId: "version-1" }),
    });

    expect(processResponse.status).toBe(200);
    expect(reprocessImmigrationOperatorWorkspaceDocumentsMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      canonicalPaths: ["client.passport_number"],
    }));
  });

  it("connects a generated PDF to the browser extension server feed", async () => {
    connectImmigrationMatterGeneratedPdfToExtensionServerMock.mockResolvedValue({
      outputId: "output-1",
      renderRunId: "run-1",
      fileName: "imm5562e-filled.pdf",
      extensionConnection: {
        target: "browser_extension",
        connectedAt: "2026-05-08T20:30:00.000Z",
        connectedByUserId: "user-1",
        connectedByLabel: "consultant@example.com",
      },
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/form-generation/[formTemplateVersionId]/artifacts/[outputId]/connect/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation/version-1/artifacts/output-1/connect", {
      method: "POST",
    }), {
      params: Promise.resolve({
        portalId: "portal-1",
        formTemplateVersionId: "version-1",
        outputId: "output-1",
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      outputId: "output-1",
      fileName: "imm5562e-filled.pdf",
      extensionConnection: {
        target: "browser_extension",
      },
    });
    expect(connectImmigrationMatterGeneratedPdfToExtensionServerMock).toHaveBeenCalledWith({
      db: { ok: true },
      portalId: "portal-1",
      tenantId: "tenant-1",
      formTemplateVersionId: "version-1",
      outputId: "output-1",
      actorUserId: "user-1",
      actorLabel: "consultant@example.com",
    });
  });

  it("serves generated preview PDFs inline from the operator workspace route", async () => {
    loadImmigrationMatterGeneratedPreviewArtifactMock.mockResolvedValue({
      outputId: "preview-output-1",
      renderRunId: "run-1",
      storagePath: "engagements/portal-1/smart-intakes/render-runs/run-1/pdf_preview-imm5562e-preview.pdf",
      fileName: "imm5562e-preview.pdf",
      contentType: "application/pdf",
      bytes: new Uint8Array([37, 80, 68, 70]),
    });

    const { GET } = await import("@/app/api/immigration/operator-workspace/[portalId]/form-generation/[formTemplateVersionId]/artifacts/[outputId]/preview/route");
    const response = await GET(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/form-generation/version-1/artifacts/preview-output-1/preview"), {
      params: Promise.resolve({
        portalId: "portal-1",
        formTemplateVersionId: "version-1",
        outputId: "preview-output-1",
      }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toBe('inline; filename="imm5562e-preview.pdf"');
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(loadImmigrationMatterGeneratedPreviewArtifactMock).toHaveBeenCalledWith({
      db: { ok: true },
      portalId: "portal-1",
      tenantId: "tenant-1",
      formTemplateVersionId: "version-1",
      outputId: "preview-output-1",
    });
  });
});
