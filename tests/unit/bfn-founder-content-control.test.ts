// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  finalizeContextNoteMock,
  markRequestOpenedMock,
  previewContextNoteMock,
  reviewProposalMock,
  replaceMock,
  saveQuestionnaireDraftMock,
  submitQuestionnaireMock,
  submitContextMock,
  uploadContextDocumentMock,
  useFounderPortalEditingMock,
  useRouterMock,
  useSearchParamsMock,
} = vi.hoisted(() => ({
  finalizeContextNoteMock: vi.fn(),
  markRequestOpenedMock: vi.fn(),
  previewContextNoteMock: vi.fn(),
  reviewProposalMock: vi.fn(),
  replaceMock: vi.fn(),
  saveQuestionnaireDraftMock: vi.fn(),
  submitQuestionnaireMock: vi.fn(),
  submitContextMock: vi.fn(),
  uploadContextDocumentMock: vi.fn(),
  useFounderPortalEditingMock: vi.fn(),
  useRouterMock: vi.fn(),
  useSearchParamsMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: useRouterMock,
  useSearchParams: useSearchParamsMock,
}));

import { BfnFounderContentControl } from "@/components/accelerator/shell/BfnFounderContentControl";

function buildDraftPreview(kind: "text" | "context" = "text") {
  return {
    submission: {
      id: `submission-${kind}-draft`,
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder",
      kind,
      widgetId: null,
      text: kind === "context"
        ? "Use this background detail for matching, not for my published profile."
        : "I won an award as best legal tech founder in Canada.",
      fileRef: null,
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-05-04T14:00:00.000Z",
    },
    proposal: {
      id: `proposal-${kind}-draft`,
      portalId: "portal-1",
      widgetIds: ["venture_summary"],
      sourceSubmissionId: `submission-${kind}-draft`,
      summary: "AI proposal ready for review.",
      inputKind: kind,
      activitySummary: null,
      changes: [
        {
          draftKey: "startupOneLiner",
          canonicalPath: "venture_summary.startupOneLiner",
          widgetId: "venture_summary",
          previousValue: null,
          proposedValue: "AI drafted summary",
        },
      ],
      status: "proposed",
      provider: "openai",
      model: "gpt-4o-mini",
      metadata: {
        visibilityScope: "publishable_to_portal",
      },
      createdAt: "2026-05-04T14:00:00.000Z",
      confirmedAt: null,
    },
    draftEnvelope: {
      token: `${kind}-draft-token`,
      expiresAt: "2026-05-04T14:15:00.000Z",
    },
    digestSummary: kind === "context"
      ? "Pathwai understood the background and sees the strongest impact on venture summary."
      : "Pathwai translated the note into a suggested change for venture summary.",
    extractedFacts: kind === "context"
      ? ["Background should guide matching", "Do not treat this as published truth by default"]
      : ["Founder won an industry award", "This strengthens the venture summary signal"],
    targetWidgetCandidates: [
      {
        widgetId: "venture_summary",
        label: "Venture summary",
        role: "primary",
      },
      {
        widgetId: "founder_snapshot",
        label: "Founder snapshot",
        role: "secondary",
      },
    ],
    targetWidgetRationale: "Pathwai thinks this note most strongly belongs in venture summary based on the evidence and the type of update it inferred.",
    sourceAnchors: [
      {
        label: kind === "context" ? "Background context" : "Founder note",
        title: null,
        excerpt: kind === "context"
          ? "Use this background detail for matching, not for my published profile."
          : "I won an award as best legal tech founder in Canada.",
        supportingNote: null,
        fileRef: null,
        extracted: false,
        documentClassificationLabel: null,
      },
    ],
    confidence: 0.84,
    suggestedVisibilityScope: kind === "context" ? "ai_only" : "publishable_to_portal",
  };
}

function buildEditingContextMock(overrides: Record<string, unknown> = {}) {
  return {
    canEdit: true,
    aiPending: false,
    uploadProgress: null,
    pendingContextSubmission: null,
    pendingProposal: null,
    requestInbox: [],
    questionnaireSubmissionLog: [],
    changeTimeline: [],
    statusMessage: null,
    isFeatureEnabled: vi.fn((feature: string) => feature === "founder_context_agent"),
    getExperimentVariant: vi.fn(() => null),
    clearPendingProposal: vi.fn(),
    markRequestOpened: markRequestOpenedMock,
    reviewProposal: reviewProposalMock,
    previewContextNote: previewContextNoteMock,
    finalizeContextNote: finalizeContextNoteMock,
    submitContext: submitContextMock,
    submitQuestionnaire: submitQuestionnaireMock,
    saveQuestionnaireDraft: saveQuestionnaireDraftMock,
    uploadContextDocument: uploadContextDocumentMock,
    ...overrides,
  };
}

describe("BFN founder content control", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    previewContextNoteMock.mockResolvedValue(buildDraftPreview("text"));
    finalizeContextNoteMock.mockResolvedValue({
      id: "proposal-1",
    });
    submitContextMock.mockResolvedValue({
      id: "proposal-1",
    });
    reviewProposalMock.mockResolvedValue({
      id: "proposal-1",
    });
    submitQuestionnaireMock.mockResolvedValue({
      id: "questionnaire-response-1",
    });
    saveQuestionnaireDraftMock.mockResolvedValue({
      requestId: "request-2",
      campaignId: "campaign-2",
      questionnaireId: "questionnaire-1",
      updatedAt: "2026-05-06T12:05:00.000Z",
      answers: {
        traction_update: "We signed three paid pilots.",
      },
    });
    uploadContextDocumentMock.mockResolvedValue({
      fileRef: "https://example.com/founder-update.pdf",
      fileName: "founder-update.pdf",
      contentType: "application/pdf",
      documentClassification: "pitch_deck",
      documentClassificationLabel: "Pitch deck",
      savedBucket: "deck",
      savedToDocuments: true,
    });

    useRouterMock.mockReturnValue({
      replace: replaceMock,
    });
    useSearchParamsMock.mockReturnValue(new URLSearchParams());
    useFounderPortalEditingMock.mockImplementation(() => buildEditingContextMock());
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("keeps the document path on the shared backend hooks inside the new reference UI", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await act(async () => {
      await Promise.resolve();
    });

    const documentOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Document")
      && button.textContent?.includes("PDF, spreadsheet, or file link")
    ));
    expect(documentOption).toBeTruthy();

    await act(async () => {
      documentOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement | null;
    const textarea = container.querySelector('textarea[placeholder*="Closed the Hatch contract today"]') as HTMLTextAreaElement | null;
    expect(fileInput).not.toBeNull();
    expect(textarea).not.toBeNull();

    await act(async () => {
      if (fileInput) {
        const file = new File(["deck"], "founder-update.pdf", { type: "application/pdf" });
        Object.defineProperty(fileInput, "files", {
          configurable: true,
          value: [file],
        });
        fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      }

      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "This deck includes the new traction story and the revised distribution narrative.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const saveButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Save all")
    ));
    expect(saveButton).toBeTruthy();

    await act(async () => {
      saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(uploadContextDocumentMock).toHaveBeenCalledWith({
      file: expect.objectContaining({
        name: "founder-update.pdf",
        type: "application/pdf",
      }),
      saveToDocuments: true,
    });

    expect(submitContextMock).toHaveBeenCalledWith({
      kind: "document",
      text: "This deck includes the new traction story and the revised distribution narrative.",
      fileRef: "https://example.com/founder-update.pdf",
      visibilityScope: "publishable_to_portal",
      metadata: {
        fileName: "founder-update.pdf",
        contentType: "application/pdf",
        documentClassification: "pitch_deck",
        documentClassificationLabel: "Pitch deck",
        savedBucket: "deck",
        savedToDocuments: true,
      },
      successMessage: "AI proposal ready for review.",
    });
    expect(container.textContent).toContain("Saved");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows determinate upload progress when a founder document is in flight", async () => {
    useFounderPortalEditingMock.mockImplementation(() => buildEditingContextMock({
      uploadProgress: {
        fileName: "founder-update.pdf",
        loaded: 64 * 1024,
        total: 256 * 1024,
        percent: 25,
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Uploading founder document");
    expect(container.textContent).toContain("founder-update.pdf");
    expect(container.textContent).toContain("25%");
    expect(container.textContent).toContain("64 KB of 256 KB");

    await act(async () => {
      root.unmount();
    });
  });

  it("opens text as a note-first capture surface before any visibility choices", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Text")
      && button.textContent?.includes("Writing, response, pitch, or bio")
    ));
    expect(textOption).toBeTruthy();

    await act(async () => {
      textOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    expect(textarea).not.toBeNull();
    expect(textarea?.getAttribute("placeholder")).toContain("Closed the Hatch contract today");
    expect(container.querySelector('select[aria-label="Visibility scope"]')).toBeNull();
    expect(container.textContent).toContain("Write the note first. Pathwai will draft the structured changes after it understands.");

    await act(async () => {
      root.unmount();
    });
  });

  it("previews context through the drafting and review stages without surfacing the old visibility controls", async () => {
    let resolvePreview: ((value: ReturnType<typeof buildDraftPreview>) => void) | null = null;
    previewContextNoteMock.mockImplementationOnce(() => (
      new Promise((resolve) => {
        resolvePreview = resolve;
      })
    ));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const contextOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Context")
      && button.textContent?.includes("Background info")
    ));
    expect(contextOption).toBeTruthy();

    await act(async () => {
      contextOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    expect(textarea).not.toBeNull();
    expect(container.querySelector('select[aria-label="Visibility scope"]')).toBeNull();

    await act(async () => {
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "Use this background detail for matching, not for my published profile.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(previewContextNoteMock).toHaveBeenCalledWith({
      kind: "context",
      text: "Use this background detail for matching, not for my published profile.",
      metadata: undefined,
      widgetId: null,
    });
    expect(container.textContent).toContain("Drafting changes");

    await act(async () => {
      resolvePreview?.(buildDraftPreview("context"));
    });

    expect(container.querySelector('select[aria-label="Visibility scope"]')).toBeNull();
    expect(container.textContent).toContain("Review changes");
    expect(container.textContent).toContain("Use this background detail for matching, not for my published profile.");
    expect(container.textContent).toContain("Venture summary");

    await act(async () => {
      root.unmount();
    });
  });

  it("lets the founder edit a drafted value inline before saving", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Text")
      && button.textContent?.includes("Writing, response, pitch, or bio")
    ));
    expect(textOption).toBeTruthy();

    await act(async () => {
      textOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    await act(async () => {
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "I won an award as best legal tech founder in Canada.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const editButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent === "Edit"
    ));
    expect(editButton).toBeTruthy();

    await act(async () => {
      editButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const inlineInput = container.querySelector('input[type="text"], input:not([type])') as HTMLInputElement | null;
    expect(inlineInput).not.toBeNull();

    await act(async () => {
      if (inlineInput) {
        const setInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        setInputValue?.call(inlineInput, "Founder won a top legal tech award in Canada.");
        inlineInput.dispatchEvent(new Event("input", { bubbles: true }));
        inlineInput.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    expect(inlineInput?.value).toBe("Founder won a top legal tech award in Canada.");

    await act(async () => {
      root.unmount();
    });
  });

  it("finalizes publishable text into the saved flow while keeping finalize and confirm backend hooks", async () => {
    const textDraftPreview = buildDraftPreview("text");
    const hookState = {
      pendingContextSubmission: null as typeof textDraftPreview.submission | null,
      pendingProposal: null as typeof textDraftPreview.proposal | null,
    };
    useFounderPortalEditingMock.mockImplementation(() => buildEditingContextMock({
      pendingContextSubmission: hookState.pendingContextSubmission,
      pendingProposal: hookState.pendingProposal,
    }));
    previewContextNoteMock.mockResolvedValue(textDraftPreview);
    finalizeContextNoteMock.mockImplementation(async () => {
      hookState.pendingContextSubmission = textDraftPreview.submission;
      hookState.pendingProposal = textDraftPreview.proposal;
      return textDraftPreview.proposal;
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Text")
      && button.textContent?.includes("Writing, response, pitch, or bio")
    ));
    expect(textOption).toBeTruthy();

    await act(async () => {
      textOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    await act(async () => {
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "I won an award as best legal tech founder in Canada.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const saveButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Save all")
    ));
    expect(saveButton).toBeTruthy();

    await act(async () => {
      saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(finalizeContextNoteMock).toHaveBeenCalledWith({
      kind: "text",
      draftEnvelope: {
        token: "text-draft-token",
        expiresAt: "2026-05-04T14:15:00.000Z",
      },
      visibilityScope: "publishable_to_portal",
      successMessage: "AI proposal ready for review.",
    });
    expect(reviewProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      proposalId: "proposal-text-draft",
      action: "confirm",
    }));
    expect(container.textContent).toContain("Saved");

    await act(async () => {
      root.unmount();
    });
  });

  it("finalizes context privately into the saved state for Pathwai", async () => {
    previewContextNoteMock.mockResolvedValue(buildDraftPreview("context"));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const contextOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Context")
      && button.textContent?.includes("Background info")
    ));
    expect(contextOption).toBeTruthy();

    await act(async () => {
      contextOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
    await act(async () => {
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "Use this background detail for matching, not for my published profile.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const saveButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Save note")
    ));
    expect(saveButton).toBeTruthy();

    await act(async () => {
      saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(finalizeContextNoteMock).toHaveBeenCalledWith({
      kind: "context",
      draftEnvelope: {
        token: "context-draft-token",
        expiresAt: "2026-05-04T14:15:00.000Z",
      },
      visibilityScope: "ai_only",
      successMessage: undefined,
    });
    expect(container.textContent).toContain("Saved for Pathwai");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the founder inbox and carries request metadata through the shared submission flow", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      requestInbox: [
        {
          id: "request-1",
          campaignId: "campaign-1",
          questionnaireId: null,
          purpose: "update_request",
          title: "Pathwai requested a founder update",
          description: "Share the latest traction signal for your live profile.",
          status: "requested",
          createdAt: "2026-05-01T10:00:00.000Z",
          dueAt: "2026-05-08T10:00:00.000Z",
          targetWidgetId: "venture_summary",
          suggestedKind: "update",
          suggestedVisibilityScope: "publishable_to_portal",
          requestEventType: "founder_bulk_update_requested",
          rationale: null,
          submissionId: null,
          proposalId: null,
          questionnaire: null,
          latestQuestionnaireDraft: null,
          latestQuestionnaireResponse: null,
        },
      ],
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const addContentButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(addContentButton).toBeTruthy();

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Requests")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(document.body.textContent).toContain("Pathwai inbox");
    expect(document.body.textContent).toContain("Pathwai requested a founder update");

    const respondButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Pathwai requested a founder update")
    ));
    expect(respondButton).toBeTruthy();

    await act(async () => {
      respondButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await act(async () => {
      await Promise.resolve();
    });

    const textarea = document.body.querySelector("textarea") as HTMLTextAreaElement | null;
    expect(textarea).not.toBeNull();

    await act(async () => {
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "We signed three pilots and tightened our ICP story.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = document.body.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(submitContextMock).toHaveBeenCalledWith({
      kind: "update",
      text: "We signed three pilots and tightened our ICP story.",
      fileRef: null,
      visibilityScope: "publishable_to_portal",
      metadata: {
        requestId: "request-1",
        campaignId: "campaign-1",
        requestPurpose: "update_request",
        requestTitle: "Pathwai requested a founder update",
        requestEventType: "founder_bulk_update_requested",
      },
      widgetId: "venture_summary",
      successMessage: "AI proposal ready for review.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("submits questionnaire requests through the existing request composer without changing the surrounding flow", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      requestInbox: [
        {
          id: "request-2",
          campaignId: "campaign-2",
          questionnaireId: "questionnaire-1",
          purpose: "update_request",
          title: "Share your founder questionnaire",
          description: "Answer the latest structured update request.",
          status: "requested",
          createdAt: "2026-05-01T10:00:00.000Z",
          dueAt: "2026-05-08T10:00:00.000Z",
          targetWidgetId: "venture_summary",
          suggestedKind: "update",
          suggestedVisibilityScope: "publishable_to_portal",
          requestEventType: "founder_bulk_update_requested",
          rationale: null,
          submissionId: null,
          proposalId: null,
          questionnaire: {
            id: "questionnaire-1",
            title: "Founder questionnaire",
            description: "Fill in the latest update.",
            questions: [
              {
                id: "traction_update",
                label: "What changed in traction?",
                helpText: "Short answer",
                type: "text",
                required: true,
                options: [],
                saveTarget: {
                  kind: "mapped_field",
                  draftKey: "startupOneLiner",
                },
              },
              {
                id: "asks",
                label: "Who do you want to meet?",
                helpText: null,
                type: "multi_select",
                required: false,
                options: [
                  { id: "investors", label: "Investors" },
                  { id: "customers", label: "Customers" },
                ],
                saveTarget: {
                  kind: "custom_questionnaire_field",
                  fieldKey: "asks",
                },
              },
            ],
            sections: [
              {
                id: "section-1",
                title: "Updates",
                description: null,
                blocks: [
                  {
                    id: "traction_update",
                    kind: "question",
                    field: {
                      id: "traction_update",
                      label: "What changed in traction?",
                      helpText: "Short answer",
                      type: "text",
                      required: true,
                      options: [],
                      saveTarget: {
                        kind: "mapped_field",
                        draftKey: "startupOneLiner",
                      },
                    },
                  },
                  {
                    id: "asks",
                    kind: "question",
                    field: {
                      id: "asks",
                      label: "Who do you want to meet?",
                      helpText: null,
                      type: "multi_select",
                      required: false,
                      options: [
                        { id: "investors", label: "Investors" },
                        { id: "customers", label: "Customers" },
                      ],
                      saveTarget: {
                        kind: "custom_questionnaire_field",
                        fieldKey: "asks",
                      },
                    },
                  },
                ],
              },
            ],
          },
          latestQuestionnaireDraft: null,
          latestQuestionnaireResponse: null,
        },
      ],
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const requestsButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Requests")
    ));
    expect(requestsButton).toBeTruthy();

    await act(async () => {
      requestsButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const respondButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Founder questionnaire")
      || button.textContent?.includes("Share your founder questionnaire")
    ));
    expect(respondButton).toBeTruthy();

    await act(async () => {
      respondButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const textInput = document.body.querySelector('input[placeholder="Write your answer..."]') as HTMLInputElement | null;
    expect(textInput).not.toBeNull();

    await act(async () => {
      if (textInput) {
        const setInputValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        setInputValue?.call(textInput, "We signed three paid pilots.");
        textInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const customersButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Customers")
    ));
    expect(customersButton).toBeTruthy();

    await act(async () => {
      customersButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const submitButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Submit")
    )) as HTMLButtonElement | undefined;
    expect(submitButton).toBeTruthy();

    await act(async () => {
      submitButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(submitQuestionnaireMock).toHaveBeenCalledWith({
      requestId: "request-2",
      answers: {
        traction_update: "We signed three paid pilots.",
        asks: ["customers"],
      },
      successMessage: "Questionnaire saved.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps the idle trigger state on main and opens the new submission log flow only after click", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      requestInbox: [
        {
          id: "request-3",
          campaignId: "campaign-3",
          questionnaireId: "questionnaire-3",
          purpose: "update_request",
          title: "Quarterly founder check-in",
          description: "Answer the latest structured update request.",
          status: "requested",
          createdAt: "2026-05-01T10:00:00.000Z",
          dueAt: "2026-05-08T10:00:00.000Z",
          targetWidgetId: "venture_summary",
          suggestedKind: "update",
          suggestedVisibilityScope: "publishable_to_portal",
          requestEventType: "founder_bulk_update_requested",
          rationale: null,
          submissionId: null,
          proposalId: null,
          questionnaire: {
            id: "questionnaire-3",
            title: "Quarterly founder check-in",
            description: "Fill in the latest update.",
            questions: [],
          },
          latestQuestionnaireDraft: null,
          latestQuestionnaireResponse: null,
        },
      ],
      questionnaireSubmissionLog: [
        {
          id: "response-3",
          eventId: "event-3",
          requestId: "request-3",
          campaignId: "campaign-3",
          questionnaireId: "questionnaire-3",
          requestTitle: "Quarterly founder check-in",
          questionnaireTitle: "Quarterly founder check-in",
          submittedAt: "2026-05-02T14:22:00.000Z",
          submittedByLabel: "Naomi Founder",
          answers: [
            {
              questionId: "traction_update",
              questionLabel: "What changed in traction?",
              answerLabel: "We signed three paid pilots.",
            },
          ],
          isCurrentQuarter: true,
        },
      ],
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    expect(container.textContent).toContain("Requests");
    expect(container.textContent).not.toContain("Pathwai inbox");

    const requestsButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Requests")
    ));
    expect(requestsButton).toBeTruthy();

    await act(async () => {
      requestsButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(document.body.textContent).toContain("Pathwai inbox");

    const logButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Archive")
    ));
    expect(logButton).toBeTruthy();

    await act(async () => {
      logButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(document.body.textContent).toContain("Naomi Founder");
    expect(document.body.textContent).toContain("Quarterly founder check-in");
    expect(document.body.textContent).toContain("View answers");

    const viewAnswersButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("View answers")
    ));
    expect(viewAnswersButton).toBeTruthy();

    await act(async () => {
      viewAnswersButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(document.body.textContent).toContain("We signed three paid pilots.");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders portal-ready delivery notifications without a reply CTA", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      requestInbox: [
        {
          id: "request-portal-ready",
          campaignId: "campaign-portal-ready",
          questionnaireId: null,
          purpose: "portal_ready",
          title: "Your founder networking portal is ready",
          description: "Open it and review your live profile.",
          status: "done",
          createdAt: "2026-05-01T10:00:00.000Z",
          dueAt: null,
          targetWidgetId: null,
          suggestedKind: "update",
          suggestedVisibilityScope: "publishable_to_portal",
          requestEventType: "founder_notification_delivery_sent",
          rationale: null,
          submissionId: null,
          proposalId: null,
          questionnaire: null,
          latestQuestionnaireDraft: null,
          latestQuestionnaireResponse: null,
        },
      ],
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const requestsButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Requests")
    ));
    expect(requestsButton).toBeTruthy();

    await act(async () => {
      requestsButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(document.body.textContent).toContain("No open requests right now.");
    expect(Array.from(document.body.querySelectorAll("button")).some((button) => (
      button.textContent === "Open" || button.textContent === "Add follow-up"
    ))).toBe(false);

    await act(async () => {
      root.unmount();
    });
  });

  it("routes update notes through the new UI while keeping the update backend kind", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const updateOption = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Update")
      && button.textContent?.includes("Progress note attached to a goal or milestone")
    ));
    expect(updateOption).toBeTruthy();

    await act(async () => {
      updateOption?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    await act(async () => {
      const textarea = container.querySelector("textarea") as HTMLTextAreaElement | null;
      if (textarea) {
        const setTextareaValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setTextareaValue?.call(textarea, "We closed a new pilot and want Pathwai to reflect the traction on the profile.");
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const sendButton = container.querySelector('button[aria-label="Send founder update"]') as HTMLButtonElement | null;
    expect(sendButton).not.toBeNull();

    await act(async () => {
      sendButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const saveButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Save all")
    ));
    expect(saveButton).toBeTruthy();

    await act(async () => {
      saveButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(submitContextMock).toHaveBeenCalledWith({
      kind: "update",
      text: "We closed a new pilot and want Pathwai to reflect the traction on the profile.",
      fileRef: null,
      visibilityScope: "publishable_to_portal",
      metadata: undefined,
      successMessage: "AI proposal ready for review.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("shows a founder-visible change timeline with source evidence", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      requestInbox: [],
      changeTimeline: [
        {
          id: "timeline-1",
          at: "2026-05-03T12:00:00.000Z",
          actorType: "pathwai_ai",
          actorLabel: "Pathwai AI",
          status: "proposed",
          title: "Pathwai AI proposed a change to Venture summary",
          description: "Venture summary proposal ready for review.",
          widgetLabels: ["Venture summary"],
          proposalId: "proposal-1",
          submissionId: "submission-1",
          evidenceLabel: "Document evidence",
          evidenceTitle: "Sora Health Seed Deck",
          evidenceExcerpt: "Slide 4 reframed the traction story around provider demand.",
          fileRef: "https://example.com/sora-health-seed-deck.pdf",
          documentClassificationLabel: "Pitch deck",
        },
      ],
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const triggerButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add content")
    ));
    expect(triggerButton).toBeTruthy();

    await act(async () => {
      triggerButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const recentChangesButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Review recent profile changes")
    ));
    expect(recentChangesButton).toBeTruthy();

    await act(async () => {
      recentChangesButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await act(async () => {
      await Promise.resolve();
    });

    const sourceButton = Array.from(document.body.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Source")
    ));
    expect(sourceButton).toBeTruthy();

    await act(async () => {
      sourceButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Change timeline");
    expect(container.textContent).toContain("Pathwai AI proposed a change to Venture summary");
    expect(container.textContent).toContain("Document evidence");
    expect(container.textContent).toContain("Sora Health Seed Deck");
    expect(container.textContent).toContain("Pitch deck");
    expect(container.textContent).toContain("Slide 4 reframed the traction story around provider demand.");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps the composer trigger visible while the founder editing session is loading", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      loading: true,
      canEdit: false,
      aiPending: false,
      pendingProposal: null,
      requestInbox: [],
      changeTimeline: [],
      statusMessage: null,
      isFeatureEnabled: vi.fn(() => false),
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(BfnFounderContentControl));
    });

    const loadingButton = container.querySelector('button[aria-label="Loading add content"]');
    expect(loadingButton).not.toBeNull();
    expect(container.textContent).not.toContain("Edit profile");

    await act(async () => {
      root.unmount();
    });
  });
});
