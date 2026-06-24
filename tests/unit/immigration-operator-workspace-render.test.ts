import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ImmigrationOperatorWorkspace } from "@/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspace";
import type { ImmigrationOperatorWorkspaceSnapshot } from "@/lib/immigration/workspace/service";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    React.createElement("a", { href, ...props }, children)
  ),
}));

function buildSnapshot() {
  return {
    tenantId: "tenant-1",
    tenantSlug: "global-bridge",
    tenantName: "Global Bridge",
    generatedAt: "2026-05-07T12:00:00.000Z",
    availableBlueprints: [
      {
        id: "blueprint-1",
        slug: "express-entry-pr",
        title: "Express Entry PR",
        summary: "Assessment-to-filing blueprint for Express Entry permanent residence cases.",
        version: 1,
        tenantId: null,
        defaults: {
          matterType: "Permanent residence case",
          pathway: "Express Entry",
          stream: "Federal Skilled Worker",
          jurisdiction: "Canada",
          currentStageKey: "eligibility_assessment",
          riskStatus: "watching",
          verificationStatus: "in_review",
        },
        requestPackCount: 6,
        widgetCount: 10,
        starterPacks: [
          {
            slug: "assessment-intake-questionnaire",
            title: "Complete your intake questionnaire",
            stageKey: "eligibility_assessment",
            surfaceType: "form",
            blocking: true,
          },
        ],
        widgetPreview: [
          {
            widgetType: "document_list",
            widgetKey: "documents",
            drillSurface: "page",
          },
        ],
      },
    ],
    queue: [
      {
        portalId: "portal-1",
        matterId: "matter-1",
        title: "Priya Singh PR File",
        clientName: "Priya Singh",
        currentStageLabel: "Eligibility assessment",
        macroStageLabel: "Assessment",
        openRequestCount: 3,
        pendingReviewCount: 1,
        nextDeadline: "2026-05-20T00:00:00.000Z",
        lastActivityAt: "2026-05-07T10:00:00.000Z",
        riskStatus: "watching",
      },
    ],
    detail: {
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
            accompanying: true,
            checklistProgress: {
              uploadedCount: 1,
              requiredCount: 2,
              openRequestCount: 2,
            },
          },
        ],
        requestGroups: [
          {
            id: "group-1",
            title: "Assessment and intake",
            description: "Intake and pathway confirmation",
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
            description: "Share missing pathway details.",
            priority: "high",
            blocking: true,
            status: "requested",
            dueAt: "2026-05-10T00:00:00.000Z",
            questionnaireTemplate: null,
            documentClass: null,
            infoRequest: null,
            documentRequirement: null,
            smartIntake: {
              status: "awaiting",
              formGenerationStatus: "ready_with_warnings",
              templateId: "template-1",
              templateSlug: "express-entry-intake",
              formTemplateVersionIds: ["version-1"],
              questionCount: 2,
              latestSubmissionId: "submission-1",
              latestSubmissionLanguage: "en",
              latestSubmittedAt: "2026-05-07T09:00:00.000Z",
              flaggedCount: 1,
              approvedCount: 1,
              currentGenerationRunId: "render-1",
              latestGenerationRunId: "render-1",
              latestGenerationWarningCount: 2,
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
            label: "Passport bio page",
            classification: "passport",
            uploadStatus: "uploaded",
            reviewStatus: "review_needed",
            verificationStatus: "review_needed",
            processingOutcome: "needs_review",
            fileName: "passport.pdf",
            storagePath: "engagements/portal-1/documents/passport.pdf",
            expiresAt: null,
            confidence: 0.89,
            uploadedVia: "operator",
            updatedAt: "2026-05-07T11:30:00.000Z",
            extractedFieldCount: 2,
            canonicalAnswerPreview: [
              {
                canonicalPath: "client.family_name",
                displayValue: "Singh",
                extractedConfidence: 0.98,
                confirmationState: "unconfirmed",
              },
              {
                canonicalPath: "client.passport_number",
                displayValue: "M8765432",
                extractedConfidence: 0.97,
                confirmationState: "unconfirmed",
              },
            ],
          },
        ],
        appointments: [],
        reviewTasks: [],
        activity: [],
        notes: [
          {
            id: "note-1",
            body: "We are waiting on the final proof-of-funds package.",
            actorType: "consultant",
            authorLabel: "Case Team",
            createdAt: "2026-05-07T12:00:00.000Z",
            pinned: true,
          },
        ],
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
    },
    canonicalData: {
      caseIdentity: {
        sourceTables: ["immigration_matters", "immigration_people", "immigration_family_memberships"],
        matterId: "matter-1",
        portalId: "portal-1",
        currentStageKey: "eligibility_assessment",
        currentMacroStageKey: "assessment",
        primaryPersonId: "person-1",
        people: [
          {
            id: "person-1",
            roleKey: "principal_applicant",
            displayName: "Priya Singh",
            relationshipLabel: "Principal applicant",
            accompanying: true,
          },
        ],
      },
      workflow: {
        sourceTables: ["immigration_stage_states", "immigration_request_groups", "immigration_requests", "immigration_questionnaire_submissions"],
        requestGroupCount: 1,
        requestCount: 1,
        openRequestCount: 1,
        requestSurfaceCounts: {
          form: 1,
          documents: 0,
          info: 0,
        },
        questionnaireSubmissionCount: 1,
      },
      evidence: {
        sourceTables: ["immigration_documents", "immigration_review_tasks", "immigration_ai_artifacts"],
        publishedDocumentCount: 0,
        documentRecordCount: 0,
        reviewTaskCount: 0,
        openReviewTaskCount: 0,
      },
      operatorExperience: {
        sourceTables: ["immigration_operator_notes", "immigration_activity_events", "immigration_appointments", "immigration_widget_ledger_entries"],
        operatorNoteCount: 1,
        appointmentCount: 0,
        activityEventCount: 0,
        widgetLedgerCount: 10,
      },
      smartIntakes: {
        sourceTables: [
          "immigration_requests",
          "immigration_questionnaire_submissions",
          "immigration_smart_intake_templates",
          "immigration_form_templates",
          "immigration_form_template_versions",
          "immigration_profile_versions",
          "immigration_question_review_threads",
          "immigration_question_review_comments",
          "immigration_form_render_runs",
          "immigration_form_render_outputs",
        ],
        fieldCatalogVersion: "2026-05-07.v1",
        compilerVersions: ["2026-05-07.v1"],
        requestCount: 1,
        submissionCount: 1,
        templateCount: 1,
        formTemplateVersionCount: 1,
        fieldCount: 2,
        profileVersionCount: 1,
        reviewThreadCount: 1,
        openReviewThreadCount: 1,
        reviewCommentCount: 1,
        renderRunCount: 1,
        latestSubmissionAt: "2026-05-07T09:00:00.000Z",
        latestProfileCommittedAt: "2026-05-07T10:00:00.000Z",
        latestRenderCompletedAt: "2026-05-07T11:00:00.000Z",
        requests: [
          {
            requestId: "request-1",
            requestGroupId: "group-1",
            personId: "person-1",
            stageKey: "eligibility_assessment",
            title: "Complete your intake questionnaire",
            requestStatus: "requested",
            smartIntakeStatus: "awaiting",
            templateId: "template-1",
            templateSlug: "express-entry-intake",
            compilerVersion: "2026-05-07.v1",
            fieldCatalogVersion: "2026-05-07.v1",
            formTemplateVersionIds: ["version-1"],
            questionCount: 2,
            latestSubmissionId: "submission-1",
            latestSubmittedAt: "2026-05-07T09:00:00.000Z",
            latestSubmissionLanguage: "en",
            flaggedCount: 1,
            approvedCount: 1,
            formGenerationStatus: "ready_with_warnings",
            currentGenerationRunId: "render-1",
            latestGenerationRunId: "render-1",
            latestGenerationWarningCount: 2,
          },
        ],
        submissions: [
          {
            id: "submission-1",
            requestId: "request-1",
            status: "submitted",
            submissionLanguage: "en",
            translationStatus: "ready",
            normalizationVersion: "2026-05-07.v1",
            normalizedAt: "2026-05-07T09:05:00.000Z",
            submittedAt: "2026-05-07T09:00:00.000Z",
          },
        ],
        templates: [
          {
            id: "template-1",
            slug: "express-entry-intake",
            title: "Express Entry intake",
            stageKey: "eligibility_assessment",
            defaultLanguage: "en",
            isActive: true,
            formTemplateVersionIds: ["version-1"],
          },
        ],
        formTemplateVersions: [
          {
            id: "version-1",
            formTemplateId: "form-template-1",
            slug: "imm0008",
            title: "IMM 0008",
            officialFormCode: "IMM 0008",
            versionLabel: "2026-01",
            locale: "en",
            activationStatus: "active",
          },
        ],
        canonicalFields: [
          {
            path: "client.full_name",
            label: "What is your full legal name as it appears on your passport?",
            type: "text",
            requestIds: ["request-1"],
            templateIds: ["template-1"],
            formTemplateVersionIds: ["version-1"],
            threadCount: 0,
            openThreadCount: 0,
            flaggedThreadCount: 0,
          },
          {
            path: "client.passport_number",
            label: "What is your current passport number?",
            type: "text",
            requestIds: ["request-1"],
            templateIds: ["template-1"],
            formTemplateVersionIds: ["version-1"],
            threadCount: 1,
            openThreadCount: 1,
            flaggedThreadCount: 1,
          },
        ],
        profileVersions: [
          {
            id: "profile-1",
            sourceSubmissionId: "submission-1",
            baseVersionId: null,
            commitSummary: "Committed Smart Intake answers.",
            committedAt: "2026-05-07T10:00:00.000Z",
            canonicalFieldCount: 2,
          },
        ],
        reviewThreads: [
          {
            id: "thread-1",
            requestId: "request-1",
            submissionId: "submission-1",
            questionId: "smart_client_passport_number",
            canonicalPath: "client.passport_number",
            threadStatus: "flagged",
            flaggedAt: "2026-05-07T09:30:00.000Z",
            resolvedAt: null,
            reshareCount: 0,
            commentCount: 1,
          },
        ],
        renderRuns: [
          {
            id: "render-1",
            requestId: "request-1",
            profileVersionId: "profile-1",
            templateId: "template-1",
            status: "completed",
            warningCount: 0,
            outputCount: 2,
            formTemplateVersionIds: ["version-1"],
            runKind: "generation",
            queuedAt: "2026-05-07T10:30:00.000Z",
            completedAt: "2026-05-07T11:00:00.000Z",
          },
        ],
      },
    },
  } as unknown as ImmigrationOperatorWorkspaceSnapshot;
}

describe("immigration operator workspace render", () => {
  it("renders the request builder and consultant note composer", () => {
    const html = renderToStaticMarkup(
      createElement(ImmigrationOperatorWorkspace, {
        snapshot: buildSnapshot(),
        initialPortalId: "portal-1",
        previewHref: "/dashboard/portal-preview/portal-1",
        previewActionLabel: "Open immigration workspace preview",
      }),
    );

    expect(html).toContain("New client intake");
    expect(html).toContain("Step 1 of 5");
    expect(html).toContain("Express Entry PR");
    expect(html).toContain("Continue");
    expect(html).toContain("Case request builder");
    expect(html).toContain("Consultant note ledger");
    expect(html).toContain("Send consultant note");
    expect(html).toContain("We are waiting on the final proof-of-funds package.");
    expect(html).toContain("Forms ready_with_warnings");
    expect(html).toContain("Current generation render-1");
    expect(html).toContain("Consultant document intake");
    expect(html).toContain("Passport bio page");
    expect(html).toContain("client.passport_number");
    expect(html).toContain("Upload case documents and review extracted canonical answers");
    expect(html).toContain("Supporting document / resume");
    expect(html).toContain("Generate document");
    expect(html).toContain("Edit extracted values before approval");
    expect(html).toContain("Approve extraction");
    expect(html).toContain("Case data contract");
    expect(html).toContain("Smart intake canonical state");
    expect(html).toContain("2026-05-07.v1");
    expect(html).toContain("client.passport_number");
  });
});
