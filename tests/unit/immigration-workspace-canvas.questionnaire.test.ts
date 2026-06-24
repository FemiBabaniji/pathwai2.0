// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImmigrationWorkspaceCanvas } from "@/components/portal/immigration/ImmigrationWorkspaceCanvas";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";

vi.mock("@/components/portal-system/PortalWorkspaceHeader", () => ({
  PortalWorkspaceHeader: () => createElement("div", { "data-testid": "workspace-header" }, "workspace-header"),
}));

function buildSnapshot() {
  return {
    runtimeFamily: "immigration",
    vertical: "immigration_workspace",
    snapshotKind: "immigration_workspace_v2",
    workspaceVersion: 2,
    publishedAt: "2026-05-07T12:00:00.000Z",
    claimEmail: "priya@example.com",
    portalSummary: {
      portalName: "Immigration Workspace Demo",
      clientName: "Priya Singh",
      ownerName: "Case Team",
    },
    template: {
      tenantId: "tenant-1",
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Immigration Workspace",
      summary: null,
      version: 1,
      draft: {
        vertical: "accelerator",
        sections: [],
        theme: {},
        widgetFamily: {},
        labels: {},
      },
      productConfig: {
        brandName: "Immigration Workspace Demo",
        workspaceStructureKey: "immigration_reference_stack_v1",
        widgetSetKey: "immigration_workspace_matter_v2",
      },
    },
    workspace: {
      matter: {
        id: "matter-1",
        displayName: "Priya Singh PR File",
        clientName: "Priya Singh",
        matterType: "Express Entry",
        pathway: "Permanent residence",
        stream: "FSW",
        fileNumber: "EE-123",
        jurisdiction: "Canada",
        currentMacroStage: "assessment",
        currentStage: "profile_preparation",
        riskStatus: "healthy",
        verificationStatus: "verified",
        deadlineAt: null,
        summary: "Matter summary",
      },
      currentFamilyMemberId: "person-1",
      people: [
        {
          id: "person-1",
          roleKey: "principal_applicant",
          displayName: "Priya Singh",
          relationshipLabel: "Principal applicant",
          email: "priya@example.com",
          citizenship: "India",
          residenceCountry: "Canada",
          accompanying: false,
          checklistProgress: {
            uploadedCount: 1,
            requiredCount: 3,
            openRequestCount: 1,
          },
        },
      ],
      requestGroups: [
        {
          id: "group-1",
          title: "Assessment and intake",
          description: "Confirm the facts we already pulled from your documents and answer what is left.",
          stageKey: "profile_preparation",
          status: "open",
          requestIds: ["request-1"],
          personIds: ["person-1"],
          completion: {
            totalCount: 1,
            doneCount: 0,
            openCount: 1,
            blockingCount: 1,
          },
        },
      ],
      requests: [
        {
          id: "request-1",
          personId: "person-1",
          requestGroupId: "group-1",
          stageKey: "profile_preparation",
          kind: "questionnaire",
          surfaceType: "form",
          title: "Complete your intake questionnaire",
          description: "We already found part of your identity information. Please confirm it and fill the remaining gaps.",
          priority: "high",
          blocking: true,
          status: "requested",
          dueAt: "2026-05-10T00:00:00.000Z",
          questionnaireTemplate: {
            id: "questionnaire-1",
            title: "Immigration intake questionnaire",
            description: "Review extracted values and answer the remaining questions.",
            questions: [
              {
                id: "passport-number",
                label: "Passport number",
                type: "text",
                required: true,
                canonicalPath: "applicant.passport.number",
                smartIntakePrefill: {
                  renderState: "suggested",
                  canonicalPath: "applicant.passport.number",
                  inputValue: "M8765432",
                  displayValue: "M8765432",
                  sourceKind: "document_extraction",
                  confirmationState: "unconfirmed",
                  sourceSubmissionId: null,
                  sourceDocumentId: "document-1",
                  sourceLabel: "passport.pdf",
                  extractedConfidence: 0.98,
                  hasConflict: false,
                },
              },
              {
                id: "country-of-citizenship",
                label: "Country of citizenship",
                type: "text",
                required: true,
                canonicalPath: "applicant.citizenship.country",
                smartIntakePrefill: {
                  renderState: "suggested",
                  canonicalPath: "applicant.citizenship.country",
                  inputValue: "India",
                  displayValue: "India",
                  sourceKind: "document_extraction",
                  confirmationState: "unconfirmed",
                  sourceSubmissionId: null,
                  sourceDocumentId: "document-1",
                  sourceLabel: "passport.pdf",
                  extractedConfidence: 0.95,
                  hasConflict: false,
                },
              },
              {
                id: "family-name",
                label: "Family name",
                type: "text",
                required: true,
                canonicalPath: "applicant.identity.family_name",
                smartIntakePrefill: {
                  renderState: "confirmed",
                  canonicalPath: "applicant.identity.family_name",
                  inputValue: "Sharma",
                  displayValue: "Sharma",
                  sourceKind: "questionnaire_submission",
                  confirmationState: "confirmed_by_client",
                  sourceSubmissionId: "submission-1",
                  sourceDocumentId: null,
                  sourceLabel: "your previous answers",
                  extractedConfidence: null,
                  hasConflict: false,
                },
              },
              {
                id: "spouse-name",
                label: "Spouse full legal name",
                type: "text",
                required: false,
                canonicalPath: "applicant.family.spouse_full_name",
                smartIntakePrefill: null,
              },
            ],
          },
          documentClass: null,
          infoRequest: null,
          documentRequirement: null,
          smartIntake: {
            status: "awaiting",
            formGenerationStatus: "not_generated",
            templateId: "template-1",
            templateSlug: "express-entry-intake",
            formTemplateVersionIds: ["version-1"],
            questionCount: 4,
            latestSubmissionId: "submission-1",
            latestSubmissionLanguage: "en",
            latestSubmittedAt: "2026-05-07T09:00:00.000Z",
            flaggedCount: 0,
            approvedCount: 0,
            prefillSummary: {
              confirmedCount: 1,
              suggestedCount: 2,
              unansweredCount: 1,
              conflictCount: 0,
            },
            currentGenerationRunId: null,
            latestGenerationRunId: null,
            latestGenerationWarningCount: 0,
          },
        },
      ],
      documents: [
        {
          id: "document-1",
          personId: "person-1",
          requestId: null,
          personLabel: "Priya Singh",
          requestTitle: null,
          label: "Passport",
          classification: "passport",
          uploadStatus: "uploaded",
          reviewStatus: "review_needed",
          verificationStatus: "review_needed",
          processingOutcome: "needs_review",
          fileName: "passport.pdf",
          storagePath: "engagements/matter-1/documents/passport.pdf",
          expiresAt: "2031-08-22",
          confidence: 0.97,
          uploadedVia: "portal",
          updatedAt: "2026-05-07T09:10:00.000Z",
          extractedFieldCount: 2,
          canonicalAnswerPreview: [
            {
              canonicalPath: "applicant.passport.number",
              displayValue: "M8765432",
              extractedConfidence: 0.98,
              confirmationState: "unconfirmed",
            },
            {
              canonicalPath: "applicant.citizenship.country",
              displayValue: "India",
              extractedConfidence: 0.95,
              confirmationState: "unconfirmed",
            },
          ],
        },
      ],
      appointments: [],
      reviewTasks: [],
      activity: [],
      cards: [
        {
          id: "card-actions",
          widgetType: "action_items",
          eyebrow: "Action items",
          title: "Action items",
          summary: "Open requests",
          span: 3,
          tone: "neutral",
          metrics: [],
          items: [],
          drillTargetId: "group:1",
        },
      ],
      drillTargets: {
        "group:1": {
          id: "group:1",
          layer: 2,
          kind: "request_group",
          title: "Assessment and intake",
          subtitle: null,
          summary: "Open next",
          stats: [],
          rows: [],
          children: [
            {
              id: "group:1:request-1",
              label: "Complete your intake questionnaire",
              meta: "1 suggested from your file",
              nextTargetId: "request:request-1",
            },
          ],
        },
        "request:request-1": {
          id: "request:request-1",
          layer: 3,
          kind: "request",
          title: "Complete your intake questionnaire",
          subtitle: "Review what we found and answer what is left.",
          summary: null,
          stats: [],
          rows: [],
          children: [],
        },
      },
      stageCatalog: [],
      stageSummary: {
        completedCount: 1,
        totalCount: 3,
        activeLabel: "Profile preparation",
      },
    },
  } as unknown as ImmigrationWorkspacePublicSnapshot;
}

function buildConflictSnapshot() {
  const snapshot = buildSnapshot();
  const request = snapshot.workspace.requests[0];
  const questionnaire = request?.questionnaireTemplate;
  const passportQuestion = questionnaire?.questions.find((question) => question.id === "passport-number");

  if (passportQuestion?.smartIntakePrefill) {
    passportQuestion.smartIntakePrefill = {
      ...passportQuestion.smartIntakePrefill,
      renderState: "suggested",
      inputValue: "M8765432",
      displayValue: "M8765432",
      hasConflict: true,
      conflictOptions: [
        {
          answerKey: "\"M8765432\"",
          inputValue: "M8765432",
          displayValue: "M8765432",
          sourceLabel: "passport.pdf",
          sourceLabels: ["passport.pdf"],
          sourceKind: "document_extraction",
          confirmationState: "unconfirmed",
          sourceSubmissionId: null,
          sourceDocumentId: "document-1",
          extractedConfidence: 0.98,
          sourceCount: 1,
        },
        {
          answerKey: "\"M876S432\"",
          inputValue: "M876S432",
          displayValue: "M876S432",
          sourceLabel: "old-visa.pdf",
          sourceLabels: ["old-visa.pdf"],
          sourceKind: "document_extraction",
          confirmationState: "unconfirmed",
          sourceSubmissionId: null,
          sourceDocumentId: "document-2",
          extractedConfidence: 0.87,
          sourceCount: 1,
        },
      ],
    };
  }

  if (request?.smartIntake?.prefillSummary) {
    request.smartIntake.prefillSummary = {
      confirmedCount: 1,
      suggestedCount: 1,
      unansweredCount: 1,
      conflictCount: 1,
    };
  }

  snapshot.workspace.documents = [
    ...snapshot.workspace.documents,
    {
      id: "document-2",
      personId: "person-1",
      requestId: null,
      personLabel: "Priya Singh",
      requestTitle: null,
      label: "Old visa",
      classification: "supporting_document",
      uploadStatus: "uploaded",
      reviewStatus: "review_needed",
      verificationStatus: "review_needed",
      processingOutcome: "needs_review",
      fileName: "old-visa.pdf",
      storagePath: "engagements/matter-1/documents/old-visa.pdf",
      expiresAt: null,
      confidence: 0.87,
      uploadedVia: "portal",
      updatedAt: "2026-05-07T09:12:00.000Z",
      extractedFieldCount: 1,
      canonicalAnswerPreview: [
        {
          canonicalPath: "applicant.passport.number",
          displayValue: "M876S432",
          extractedConfidence: 0.87,
          confirmationState: "unconfirmed",
        },
      ],
    },
  ];

  return snapshot;
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

function findButtonByText(container: ParentNode, label: string) {
  return [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(label)) ?? null;
}

describe("immigration workspace questionnaire rendering", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
  });

  it("renders confirmed, suggested, and unanswered Smart Intake question states", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildSnapshot(),
        portalContext: {
          slug: "priya-singh-immigration-workspace",
          token: "share-token-123",
          invite: "invite-token-456",
        },
      }));
    });

    await click(container.querySelector('[data-widget="action_items"]'));
    await click(findButtonByText(container, "Complete your intake questionnaire"));

    expect(container.textContent).toContain("1 already confirmed");
    expect(container.textContent).toContain("2 suggested from documents");
    expect(container.textContent).toContain("1 still need answers");
    expect(container.textContent).toContain("Confirm all 2 answers");
    expect(container.textContent).toContain("passport.pdf");
    expect(container.textContent).toContain("Passport number");
    expect(container.textContent).toContain("Country of citizenship");
    expect(container.textContent).toContain("Already confirmed");
    expect(container.textContent).toContain("Spouse full legal name");

    expect(container.textContent).not.toContain("Extracted from passport.pdf");

    await click(findButtonByText(container, "Confirm all 2 answers"));

    expect(container.textContent).toContain("3 already confirmed");
    expect(container.textContent).not.toContain("2 suggested from documents");
    expect(container.textContent).toContain("Ready to save");
    expect(container.textContent).toContain("M8765432");
    expect(container.textContent).toContain("India");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders conflict choices and lets the client pick the correct document answer", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ImmigrationWorkspaceCanvas, {
        snapshot: buildConflictSnapshot(),
        portalContext: {
          slug: "priya-singh-immigration-workspace",
          token: "share-token-123",
          invite: "invite-token-456",
        },
      }));
    });

    await click(container.querySelector('[data-widget="action_items"]'));
    await click(findButtonByText(container, "Complete your intake questionnaire"));

    expect(container.textContent).toContain("1 need closer review");
    expect(container.textContent).toContain("We found conflicting answers in your file");
    expect(container.textContent).toContain("passport.pdf");
    expect(container.textContent).toContain("old-visa.pdf");
    expect(container.textContent).toContain("M8765432");
    expect(container.textContent).toContain("M876S432");

    const conflictOptions = [...container.querySelectorAll(".iq-conflict-option")];
    expect(conflictOptions).toHaveLength(2);

    await click(conflictOptions[0]);

    expect(container.textContent).not.toContain("We found conflicting answers in your file");
    expect(container.textContent).toContain("2 already confirmed");
    expect(container.textContent).toContain("Ready to save");
    expect(container.textContent).toContain("M8765432");

    await act(async () => {
      root.unmount();
    });
  });
});
