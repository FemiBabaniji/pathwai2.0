// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatterFormGenerationDrawer } from "@/components/immigration/smart-intakes/MatterFormGenerationDrawer";
import type { SmartIntakeMatterFormGenerationDetail } from "@/lib/immigration/smart-intakes/types";

function buildDetail(): SmartIntakeMatterFormGenerationDetail {
  return {
    summary: {
      formTemplateId: "form-1",
      formTemplateVersionId: "version-1",
      officialFormCode: "IMM 0008",
      title: "Generic Application Form for Canada",
      versionLabel: "2026.1",
      sourceRequests: [],
      mappedCount: 2,
      resolvedCount: 2,
      missingCount: 1,
      conflictCount: 0,
      unmappedCount: 0,
      readyToGenerate: false,
      blockingReasons: [],
      latestArtifact: null,
    },
    sourceRequests: [],
    readyFields: [],
    reviewFields: [],
    missingFields: [],
    unmappedFields: [],
    allFields: [
      {
        canonicalPath: "client.passport_number",
        questionId: "question-1",
        label: "Passport number",
        helpText: null,
        inputType: "text",
        options: [],
        required: true,
        mappingStatus: "mapped",
        currentValue: "M8765432",
        rawValueJson: "M8765432",
        sourceKind: "document_extraction",
        confirmationState: "unconfirmed",
        sourceLabel: "Passport bio page",
        sourceSubmissionId: null,
        sourceDocumentId: "document-1",
        extractedConfidence: 0.98,
        hasConflict: false,
        conflictOptions: [],
        editable: true,
        readinessState: "ready",
        blockingReasons: [],
      },
      {
        canonicalPath: "client.family_name",
        questionId: "question-2",
        label: "Family name",
        helpText: null,
        inputType: "text",
        options: [],
        required: true,
        mappingStatus: "mapped",
        currentValue: "Singh",
        rawValueJson: "Singh",
        sourceKind: "consultant_override",
        confirmationState: "confirmed_by_rcic",
        sourceLabel: "Case team override",
        sourceSubmissionId: null,
        sourceDocumentId: null,
        extractedConfidence: null,
        hasConflict: false,
        conflictOptions: [],
        editable: true,
        readinessState: "ready",
        blockingReasons: [],
      },
      {
        canonicalPath: "client.native_language",
        questionId: "question-3",
        label: "Native language",
        helpText: null,
        inputType: "text",
        options: [],
        required: true,
        mappingStatus: "mapped",
        currentValue: null,
        rawValueJson: null,
        sourceKind: null,
        confirmationState: null,
        sourceLabel: null,
        sourceSubmissionId: null,
        sourceDocumentId: null,
        extractedConfidence: null,
        hasConflict: false,
        conflictOptions: [],
        editable: true,
        readinessState: "missing",
        blockingReasons: [],
      },
      {
        canonicalPath: "client.travel_history_10y",
        questionId: "question-4",
        label: "Travel history",
        helpText: null,
        inputType: "repeating",
        options: [],
        required: true,
        mappingStatus: "mapped",
        currentValue: "[{\"country\":\"UAE\",\"reason\":\"Vacation\",\"from_date\":\"2023-06-01\",\"to_date\":\"2023-06-10\"}]",
        rawValueJson: [
          {
            country: "UAE",
            reason: "Vacation",
            from_date: "2023-06-01",
            to_date: "2023-06-10",
          },
        ],
        sourceKind: "document_extraction",
        confirmationState: "unconfirmed",
        sourceLabel: "Travel summary",
        sourceSubmissionId: null,
        sourceDocumentId: "document-2",
        extractedConfidence: 0.92,
        hasConflict: false,
        conflictOptions: [],
        editable: true,
        readinessState: "ready",
        blockingReasons: [],
      },
    ],
    generationHistory: [],
  };
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

describe("matter form generation drawer", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  it("filters the field table down to AI-filled answers", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const detail = buildDetail();

    await act(async () => {
      root.render(createElement(MatterFormGenerationDrawer, {
        open: true,
        forms: [detail.summary],
        selectedFormId: detail.summary.formTemplateVersionId,
        selectedDetail: detail,
        feedback: null,
        busyKey: null,
        drafts: {},
        selectedPersonLabel: "Priya Singh",
        allowInlineFormSelection: false,
        onClose: vi.fn(),
        onSelectForm: vi.fn(),
        onSetDraftValue: vi.fn(),
        onResetDraftValue: vi.fn(),
        onSubmitAction: vi.fn(),
      }));
    });

    expect(container.textContent).toContain("Passport number");
    expect(container.textContent).toContain("Family name");
    expect(container.textContent).toContain("Native language");
    expect(container.textContent).toContain("Answer");
    expect(container.textContent).toContain("M8765432");
    expect(container.textContent).toContain("Singh");
    expect(container.textContent).toContain("UAE");
    expect(container.textContent).toContain("Vacation");
    expect(container.textContent).not.toContain("{\"country\"");
    expect(container.textContent).toContain("Empty — not yet collected");

    const aiFilterButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.startsWith("AI filled")
    ));
    await click(aiFilterButton);

    expect(container.textContent).toContain("Passport number");
    expect(container.textContent).not.toContain("Family name");
    expect(container.textContent).not.toContain("Native language");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders generated documents as a downloadable table", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const detail = buildDetail();
    const onConnectToServer = vi.fn();
    detail.generationHistory = [
      {
        renderRunId: "run-1",
        requestId: "request-1",
        formTemplateVersionId: detail.summary.formTemplateVersionId,
        status: "ready",
        warningCount: 0,
        queuedAt: "2026-05-08T10:00:00.000Z",
        completedAt: "2026-05-08T10:01:00.000Z",
        pdfOutputId: "output-1",
        pdfFileName: "imm5562e-filled.pdf",
        pdfStoragePath: "engagements/portal-1/smart-intakes/render-runs/run-1/pdf-imm5562e-filled.pdf",
        pdfSignedUrl: "https://example.test/imm5562e-filled.pdf",
        pdfContentSha256: "sha-1",
        previewPdfOutputId: "preview-output-1",
        previewPdfFileName: "imm5562e-preview.pdf",
        previewPdfStoragePath: "engagements/portal-1/smart-intakes/render-runs/run-1/pdf_preview-imm5562e-preview.pdf",
        previewPdfSignedUrl: "https://example.test/imm5562e-preview.pdf",
        previewPdfContentSha256: "preview-sha-1",
        previewPageImages: [],
        extensionConnection: null,
      },
    ];

    await act(async () => {
      root.render(createElement(MatterFormGenerationDrawer, {
        open: true,
        forms: [detail.summary],
        selectedFormId: detail.summary.formTemplateVersionId,
        selectedDetail: detail,
        feedback: null,
        busyKey: null,
        drafts: {},
        selectedPersonLabel: "Priya Singh",
        allowInlineFormSelection: false,
        buildPdfDownloadHref: (entry) => `/download/${entry.pdfOutputId}`,
        onClose: vi.fn(),
        onSelectForm: vi.fn(),
        onSetDraftValue: vi.fn(),
        onResetDraftValue: vi.fn(),
        onSubmitAction: vi.fn(),
        onConnectToServer,
      }));
    });

    const openGeneratedDocumentsButton = container.querySelector('button[aria-label="Open generated documents"]');
    await click(openGeneratedDocumentsButton);

    expect(container.textContent).toContain("Generated documents");
    expect(container.textContent).toContain("imm5562e-filled.pdf");
    expect(container.textContent).toContain("Connect to server");
    expect(container.textContent).toContain("Download PDF");
    expect(container.textContent).toContain("Ready");
    expect(container.textContent).toContain("No warnings");
    expect(container.textContent).toContain("Run run-1");
    expect(container.textContent).not.toContain("Print");
    expect(container.textContent).not.toContain("Official PDF page preview");

    const pdfLink = Array.from(container.querySelectorAll("a")).find((link) => link.textContent === "Download PDF");
    expect(pdfLink?.getAttribute("href")).toBe("/download/output-1");
    expect(pdfLink?.getAttribute("download")).toBe("imm5562e-filled.pdf");
    expect(pdfLink?.getAttribute("target")).toBeNull();

    const connectButton = Array.from(container.querySelectorAll("button")).find((button) => button.textContent === "Connect");
    await click(connectButton);
    expect(onConnectToServer).toHaveBeenCalledWith(expect.objectContaining({
      pdfOutputId: "output-1",
      renderRunId: "run-1",
    }));

    await act(async () => {
      root.unmount();
    });
  });
});
