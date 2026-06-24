// @vitest-environment jsdom

import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuestionnaireComposerPanel } from "@/components/accelerator/shell/editorial-control/questionnaire/QuestionnaireComposerPanel";

const { uploadContextDocumentMock, useFounderPortalEditingMock } = vi.hoisted(() => ({
  uploadContextDocumentMock: vi.fn(),
  useFounderPortalEditingMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

function buildQuestionnaire() {
  return {
    id: "questionnaire-1",
    title: "Founder support intake",
    description: "Share an update, upload evidence, and tell the team what you need.",
    portalOnly: true,
    questions: [{
      id: "momentum",
      label: "What changed this week?",
      helpText: null,
      type: "text" as const,
      required: true,
      options: [],
      saveTarget: {
        kind: "custom_questionnaire_field" as const,
        fieldKey: "momentum",
      },
    }],
    sections: [{
      id: "section-1",
      title: "Weekly pulse",
      description: "Everything stays in this one questionnaire flow.",
      blocks: [
        {
          id: "momentum",
          kind: "question" as const,
          field: {
            id: "momentum",
            label: "What changed this week?",
            helpText: null,
            type: "text" as const,
            required: true,
            options: [],
            saveTarget: {
              kind: "custom_questionnaire_field" as const,
              fieldKey: "momentum",
            },
          },
        },
        {
          id: "pitch_deck",
          kind: "upload" as const,
          label: "Upload your latest deck",
          helpText: "PDF or image only.",
          required: false,
          acceptedFileTypes: ["pdf", "png"],
          maxFiles: 1,
        },
        {
          id: "support_request",
          kind: "request" as const,
          title: "Need help from the team",
          description: "Ask for a specific intro or operator follow-up.",
          requestPurpose: "founder_help_request" as const,
          required: true,
          fields: [{
            id: "detail",
            label: "What help do you need?",
            helpText: null,
            type: "text" as const,
            required: true,
            options: [],
            validation: null,
          }],
        },
      ],
    }],
  };
}

describe("QuestionnaireComposerPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadContextDocumentMock.mockResolvedValue({
      fileRef: "https://files.example.com/deck.pdf",
      fileName: "deck.pdf",
      thumbnailUrl: "https://files.example.com/deck.thumb.png",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      thumbnailStoragePath: "engagements/portal-1/documents/deck.thumb.png",
      contentType: "application/pdf",
      documentClassification: "pitch_deck",
      documentClassificationLabel: "Pitch deck",
      savedBucket: "documents",
      savedToDocuments: true,
    });
    useFounderPortalEditingMock.mockReturnValue({
      aiPending: false,
      statusMessage: null,
      uploadProgress: null,
      uploadContextDocument: uploadContextDocumentMock,
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders question, upload, and request blocks in one questionnaire flow and updates answers inline", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const onUpdateQuestionnaireAnswer = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(QuestionnaireComposerPanel, {
        aiPending: false,
        canSubmitQuestionnaire: false,
        founderLabel: "Naomi",
        onBackToInbox: vi.fn(),
        onBackToRequestsAfterReceipt: vi.fn(),
        onOpenSubmissionLog: vi.fn(),
        onSubmit: vi.fn(),
        onUpdateQuestionnaireAnswer,
        questionnaireAnswers: {},
        questionnaireReceipt: null,
        questionnaireSaveState: "saved",
        selectedQuestionnaire: buildQuestionnaire(),
        selectedQuestionnaireAnsweredCount: 0,
        selectedQuestionnaireProgressPercent: 0,
        selectedQuestionnaireRequiredRemaining: 2,
        selectedQuestionnaireTotalCount: 3,
        selectedRequest: {
          id: "request-1",
          title: "Founder support intake",
          dueAt: "2026-05-20T12:00:00.000Z",
        },
      } as never));
    });

    expect(container.textContent).toContain("Weekly pulse");
    expect(container.textContent).toContain("Upload your latest deck");
    expect(container.textContent).toContain("Need help from the team");

    const textInputs = Array.from(container.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
    expect(textInputs.length).toBeGreaterThanOrEqual(2);

    await act(async () => {
      const setInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setInputValue?.call(textInputs[0], "Closed three new pilots.");
      textInputs[0]?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(onUpdateQuestionnaireAnswer).toHaveBeenCalledWith("momentum", "Closed three new pilots.");

    await act(async () => {
      const setInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setInputValue?.call(textInputs[1], "Please introduce us to seed fintech funds.");
      textInputs[1]?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(onUpdateQuestionnaireAnswer).toHaveBeenCalledWith("support_request", expect.objectContaining({
      requestTitle: "Need help from the team",
      answers: {
        detail: "Please introduce us to seed fintech funds.",
      },
    }));

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(fileInput).not.toBeNull();
    const file = new File(["deck"], "deck.pdf", { type: "application/pdf" });

    await act(async () => {
      Object.defineProperty(fileInput, "files", {
        configurable: true,
        value: [file],
      });
      fileInput?.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(onUpdateQuestionnaireAnswer).toHaveBeenCalledWith("pitch_deck", [
      expect.objectContaining({
        fileRef: "https://files.example.com/deck.pdf",
        fileName: "deck.pdf",
        contentType: "application/pdf",
        thumbnailUrl: "https://files.example.com/deck.thumb.png",
      }),
    ]);
    expect(uploadContextDocumentMock).toHaveBeenCalledWith(expect.objectContaining({
      file,
      requestContext: {
        requestId: "request-1",
        requestTitle: "Founder support intake",
        questionnaireId: "questionnaire-1",
        blockId: "pitch_deck",
        blockLabel: "Upload your latest deck",
        blockHelpText: "PDF or image only.",
      },
      saveToDocuments: true,
    }));

    await act(async () => {
      root.unmount();
    });
  });

  it("switches upload-only requests to document-first wording", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(QuestionnaireComposerPanel, {
        aiPending: false,
        canSubmitQuestionnaire: true,
        founderLabel: "Naomi",
        onBackToInbox: vi.fn(),
        onBackToRequestsAfterReceipt: vi.fn(),
        onOpenSubmissionLog: vi.fn(),
        onSubmit: vi.fn(),
        onUpdateQuestionnaireAnswer: vi.fn(),
        questionnaireAnswers: {},
        questionnaireReceipt: null,
        questionnaireSaveState: "saved",
        selectedQuestionnaire: {
          id: "questionnaire-doc-1",
          title: "Upload your latest investor deck",
          description: "Share the version the team should review.",
          portalOnly: true,
          questions: [],
          sections: [{
            id: "section-documents",
            title: "Documents",
            description: null,
            blocks: [{
              id: "latest_deck",
              kind: "upload" as const,
              label: "Latest investor deck",
              helpText: "Upload the current deck as a PDF or presentation file.",
              required: true,
              acceptedFileTypes: ["pdf", "ppt", "pptx"],
              maxFiles: 1,
            }],
          }],
        },
        selectedQuestionnaireAnsweredCount: 0,
        selectedQuestionnaireProgressPercent: 0,
        selectedQuestionnaireRequiredRemaining: 1,
        selectedQuestionnaireTotalCount: 1,
        selectedRequest: {
          id: "request-doc-1",
          title: "Investor diligence deck request",
          dueAt: null,
        },
      } as never));
    });

    expect(container.textContent).toContain("Document request");
    expect(container.textContent).toContain("BFN · document request");
    expect(container.textContent).toContain("Send document");

    await act(async () => {
      root.unmount();
    });
  });
});
