import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/types";

const {
  generateTextCompletionMock,
  searchImmigrationDocumentContextChunksMock,
} = vi.hoisted(() => ({
  generateTextCompletionMock: vi.fn(),
  searchImmigrationDocumentContextChunksMock: vi.fn(),
}));

vi.mock("@/lib/ai/client", () => ({
  generateTextCompletion: generateTextCompletionMock,
}));

vi.mock("@/lib/immigration/document-context", () => ({
  searchImmigrationDocumentContextChunks: searchImmigrationDocumentContextChunksMock,
}));

function buildSnapshot() {
  return {
    portalSummary: {
      portalName: "Global Bridge Immigration",
      clientName: "Priya Singh",
      ownerName: "Case Team",
    },
    template: {
      productConfig: {
        brandName: "Global Bridge",
      },
    },
    workspace: {
      matter: {
        id: "matter-1",
        displayName: "Priya Singh PR File",
        clientName: "Priya Singh",
        matterType: "Permanent residence case",
        pathway: "Express Entry",
        stream: "FSW",
        fileNumber: "EE-123",
        jurisdiction: "Canada",
        currentMacroStage: "assessment",
        currentStage: "eligibility_assessment",
        riskStatus: "watching",
        verificationStatus: "in_review",
        deadlineAt: "2026-05-20T00:00:00.000Z",
        summary: "We are validating the final case facts before document collection expands.",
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
          accompanying: true,
          checklistProgress: {
            uploadedCount: 1,
            requiredCount: 2,
            openRequestCount: 1,
          },
        },
      ],
      requestGroups: [
        {
          id: "group-1",
          title: "Assessment and intake",
          description: "Confirm the intake details and missing evidence.",
          stageKey: "eligibility_assessment",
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
          stageKey: "eligibility_assessment",
          kind: "questionnaire",
          surfaceType: "form",
          title: "Complete your intake questionnaire",
          description: "Share your passport and residence details.",
          priority: "high",
          blocking: true,
          status: "requested",
          dueAt: "2026-05-10T00:00:00.000Z",
          questionnaireTemplate: {
            id: "questionnaire-1",
            title: "Immigration intake questionnaire",
            description: "Structured intake questionnaire",
            questions: [
              {
                id: "smart_client_full_name",
                label: "What is your full legal name as it appears on your passport?",
                type: "text",
                required: true,
                canonicalPath: "client.full_name",
              },
              {
                id: "smart_client_passport_number",
                label: "What is your current passport number?",
                type: "text",
                required: true,
                canonicalPath: "client.passport_number",
              },
            ],
          },
          documentClass: null,
          infoRequest: null,
          documentRequirement: null,
          smartIntake: {
            status: "awaiting",
            templateId: "template-1",
            templateSlug: "express-entry-intake",
            formTemplateVersionIds: ["version-1"],
            questionCount: 2,
            latestSubmissionId: "submission-1",
            latestSubmissionLanguage: "en",
            latestSubmittedAt: "2026-05-07T09:00:00.000Z",
            flaggedCount: 1,
            approvedCount: 1,
          },
        },
      ],
      documents: [
        {
          id: "document-1",
          personId: "person-1",
          requestId: null,
          label: "Passport bio page",
          classification: "passport",
          uploadStatus: "uploaded",
          reviewStatus: "review_needed",
          verificationStatus: "pending",
          processingOutcome: "needs_review",
          fileName: "passport.pdf",
          storagePath: "portal-1/passport.pdf",
          expiresAt: "2031-03-01T00:00:00.000Z",
        },
      ],
      appointments: [],
      reviewTasks: [
        {
          id: "task-1",
          title: "Check passport expiry",
          summary: "Confirm the uploaded passport is valid long enough for filing.",
          priority: "high",
          status: "open",
          requestId: "request-1",
          documentId: "document-1",
        },
      ],
      activity: [
        {
          id: "activity-1",
          eventType: "document_uploaded",
          summary: "Uploaded passport bio page.",
          actorType: "client",
          createdAt: "2026-05-07T09:30:00.000Z",
        },
      ],
      notes: [
        {
          id: "note-1",
          body: "We still need to verify the passport expiry before we open the next filing stage.",
          actorType: "consultant",
          authorLabel: "Case Team",
          createdAt: "2026-05-07T10:00:00.000Z",
          pinned: true,
        },
      ],
      instantiation: {
        instantiationId: "instantiation-1",
        blueprintId: "blueprint-1",
        blueprintSlug: "express-entry-pr",
        blueprintTitle: "Express Entry PR",
        blueprintVersion: 1,
        instantiatedAt: "2026-05-07T08:00:00.000Z",
        caseKernel: {
          matterType: "Permanent residence case",
          pathway: "Express Entry",
          stream: "FSW",
          jurisdiction: "Canada",
          currentStageKey: "eligibility_assessment",
          currentMacroStageKey: "assessment",
          riskStatus: "watching",
          verificationStatus: "in_review",
          deadlineAt: "2026-05-20T00:00:00.000Z",
          summary: "Contract-backed intake case.",
        },
        stagePolicy: {
          activeStageKey: "eligibility_assessment",
          enabledStages: [
            {
              key: "eligibility_assessment",
              macroStageKey: "assessment",
              label: "Eligibility assessment",
              ownerSummary: "We are confirming pathway fit and missing facts.",
              status: "active",
              scaffold: false,
            },
          ],
          suppressedStageKeys: [],
        },
        obligationPolicy: {
          requestGroups: [
            {
              groupKey: "assessment-intake",
              title: "Assessment and intake",
              description: "Confirm pathway fit and passport identity.",
              stageKey: "eligibility_assessment",
              packs: [
                {
                  id: "pack-1",
                  slug: "assessment-intake-questionnaire",
                  groupKey: "assessment-intake",
                  groupTitle: "Assessment and intake",
                  groupDescription: "Confirm pathway fit and passport identity.",
                  stageKey: "eligibility_assessment",
                  title: "Complete your intake questionnaire",
                  description: "Share your passport and residence details.",
                  surfaceType: "form",
                  kind: "questionnaire",
                  priority: "high",
                  blocking: true,
                  dueOffsetDays: 3,
                  personScope: "principal_applicant",
                  enabledByDefault: true,
                  materializeOnInstantiation: true,
                  rationale: "We need declared facts before validating eligibility.",
                  canonicalPaths: ["client.full_name", "client.passport_number"],
                },
              ],
            },
          ],
          requestCount: 1,
          blockingCount: 1,
        },
        experiencePolicy: {
          widgets: [
            {
              widgetType: "document_list",
              widgetKey: "documents",
              stageKey: "eligibility_assessment",
              placement: "canvas",
              visibilityScope: "portal",
              status: "active",
              priority: 5,
              drillSurface: "page",
              summary: "Required and uploaded evidence.",
            },
          ],
          bookingEnabled: true,
          consultantNoteEnabled: true,
          aiProfileKey: "immigration_workspace_default",
        },
      },
      cards: [],
      drillTargets: {},
      stageCatalog: [
        {
          key: "eligibility_assessment",
          macroStageKey: "assessment",
          label: "Eligibility assessment",
          status: "active",
          sortOrder: 1,
          targetDate: "2026-05-15T00:00:00.000Z",
        },
      ],
      stageSummary: {
        completedCount: 0,
        totalCount: 1,
        activeLabel: "Eligibility assessment",
      },
    },
  } as unknown as ImmigrationWorkspacePublicSnapshot;
}

describe("immigration workspace assistant", () => {
  const originalOpenAiKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = "test-openai-key";
    generateTextCompletionMock.mockResolvedValue({
      text: JSON.stringify({
        mode: "smart_intake",
        answer: "Your passport upload is still under review, and the active Smart Intake form is mapping passport identity details into the intake flow.",
        requiresConsultantReview: false,
        nextActionId: "open-request:request-1",
      }),
      provider: "openai",
      model: "gpt-4o-mini",
    });
    searchImmigrationDocumentContextChunksMock.mockResolvedValue([{
      contextId: "context-1",
      chunkId: "chunk-1",
      label: "Passport bio page",
      fileRef: "https://example.com/passport.pdf",
      sourceKind: "pdf",
      portalGroup: "documents",
      documentClassification: "passport",
      chunkIndex: 0,
      content: "Passport number P1234567 expires on 2031-03-01 and the bio page is legible.",
      similarity: 0.95,
    }]);
  });

  afterEach(() => {
    process.env.OPENAI_API_KEY = originalOpenAiKey;
  });

  it("builds prompt context from the case graph, smart intake projection, and indexed document chunks", async () => {
    const { runImmigrationWorkspaceAssistant } = await import("@/lib/immigration/assistant/workspace-assistant");
    const db = {} as never;

    const result = await runImmigrationWorkspaceAssistant({
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      portalLabel: "Global Bridge",
      messages: [{
        role: "user",
        content: "What does my passport file say and which form fields are tied to it?",
      }],
      snapshot: buildSnapshot(),
    });

    expect(searchImmigrationDocumentContextChunksMock).toHaveBeenCalledWith({
      db,
      portalId: "portal-1",
      query: "What does my passport file say and which form fields are tied to it?",
      matchCount: 5,
      matterId: null,
      personId: null,
      includeMatterWide: true,
    });
    expect(generateTextCompletionMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      purpose: "portal_live_assistant",
      systemPrompt: expect.stringContaining("[Public Case Graph]"),
    }));

    const prompt = generateTextCompletionMock.mock.calls[0]?.[0]?.systemPrompt as string;
    expect(prompt).toContain("Priya Singh PR File");
    expect(prompt).toContain("[Instantiation Contract]");
    expect(prompt).toContain("Express Entry PR");
    expect(prompt).toContain("[Safe Smart Intake Projection]");
    expect(prompt).toContain("client.passport_number");
    expect(prompt).toContain("What is your current passport number?");
    expect(prompt).toContain("[Retrieved Document Excerpts]");
    expect(prompt).toContain("Passport number P1234567 expires on 2031-03-01");
    expect(prompt).toContain("[Available Actions]");
    expect(prompt).toContain("open-request:request-1");

    expect(result).toMatchObject({
      answer: "Your passport upload is still under review, and the active Smart Intake form is mapping passport identity details into the intake flow.",
      mode: "smart_intake",
      requiresConsultantReview: false,
      nextAction: {
        actionId: "open-request:request-1",
        kind: "open_request",
        label: "Open Complete your intake questionnaire",
      },
      sourceContextIncluded: true,
      sourcesUsed: [{
        title: "Passport bio page",
        kind: "pdf",
        href: "https://example.com/passport.pdf",
      }],
      memberSuggestionStatus: "not_requested",
      connectionSuggestionCount: 0,
    });
  });

  it("drops hallucinated next actions that are not present in the server action catalog", async () => {
    generateTextCompletionMock.mockResolvedValueOnce({
      text: JSON.stringify({
        mode: "booking",
        answer: "Use the booking page to contact your case team.",
        requiresConsultantReview: false,
        nextActionId: "not-a-real-action",
      }),
      provider: "openai",
      model: "gpt-4o-mini",
    });

    const { runImmigrationWorkspaceAssistant } = await import("@/lib/immigration/assistant/workspace-assistant");

    const result = await runImmigrationWorkspaceAssistant({
      db: {} as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      portalLabel: "Global Bridge",
      messages: [{
        role: "user",
        content: "Book a call with my case team.",
      }],
      snapshot: buildSnapshot(),
    });

    expect(result).toMatchObject({
      mode: "booking",
      nextAction: null,
    });
  });

  it("falls back to the case graph when the live provider call fails", async () => {
    generateTextCompletionMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const { runImmigrationWorkspaceAssistant } = await import("@/lib/immigration/assistant/workspace-assistant");

    const result = await runImmigrationWorkspaceAssistant({
      db: {} as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      portalLabel: "Global Bridge",
      messages: [{
        role: "user",
        content: "What should I do next?",
      }],
      snapshot: buildSnapshot(),
    });

    expect(result).toMatchObject({
      provider: "openai",
      model: "immigration_workspace_case_graph_fallback",
      mode: "next_step",
      requiresConsultantReview: false,
      nextAction: {
        actionId: "open-request:request-1",
        kind: "open_request",
      },
    });
    expect(result.answer).toContain("I couldn't reach the live reasoning provider just now");
    expect(result.answer).toContain("Your strongest next step is");
  });

  it("can scope document grounding and prompt context to a specific browser-selected member", async () => {
    const { runImmigrationWorkspaceAssistant } = await import("@/lib/immigration/assistant/workspace-assistant");
    const db = {} as never;

    await runImmigrationWorkspaceAssistant({
      db,
      portalId: "portal-1",
      tenantId: "tenant-1",
      portalLabel: "Global Bridge",
      messages: [{
        role: "user",
        content: "What does this live IRCC page still need from Priya?",
      }],
      snapshot: buildSnapshot(),
      sourceContextScope: {
        matterId: "matter-1",
        personId: "person-1",
        includeMatterWide: true,
      },
      supplementalContext: [
        "[Live Browser Context]",
        "Selected case member: Priya Singh (Principal applicant)",
        "Current page: Family member profile",
      ].join("\n"),
    });

    expect(searchImmigrationDocumentContextChunksMock).toHaveBeenCalledWith({
      db,
      portalId: "portal-1",
      query: "What does this live IRCC page still need from Priya?",
      matchCount: 5,
      matterId: "matter-1",
      personId: "person-1",
      includeMatterWide: true,
    });

    const prompt = generateTextCompletionMock.mock.calls.at(-1)?.[0]?.systemPrompt as string;
    expect(prompt).toContain("[Live Browser Context]");
    expect(prompt).toContain("Selected case member: Priya Singh");
    expect(prompt).toContain("Current page: Family member profile");
  });
});
