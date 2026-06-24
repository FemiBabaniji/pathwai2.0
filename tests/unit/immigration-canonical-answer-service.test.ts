import { describe, expect, it } from "vitest";
import {
  buildConsultantCanonicalAnswerSourceKey,
  buildDocumentCanonicalAnswerWrites,
  buildQuestionnaireCanonicalAnswerWrites,
  resolveImmigrationCanonicalAnswerState,
  scopeImmigrationCanonicalAnswerState,
} from "@/lib/immigration/smart-intakes/canonical-answer-service";
import type { SmartIntakeCanonicalAnswerRecord } from "@/lib/immigration/smart-intakes/types";

function buildCanonicalAnswerRecord(
  patch: Partial<SmartIntakeCanonicalAnswerRecord> & Pick<SmartIntakeCanonicalAnswerRecord, "id" | "canonicalPath" | "answer">,
): SmartIntakeCanonicalAnswerRecord {
  return {
    id: patch.id,
    personId: patch.personId ?? null,
    requestId: patch.requestId ?? null,
    sourceSubmissionId: patch.sourceSubmissionId ?? null,
    sourceDocumentId: patch.sourceDocumentId ?? null,
    sourceKey: patch.sourceKey ?? patch.id,
    sourceKind: patch.sourceKind ?? "questionnaire_submission",
    questionId: patch.questionId ?? null,
    canonicalPath: patch.canonicalPath,
    answer: patch.answer,
    confirmationState: patch.confirmationState ?? "confirmed_by_client",
    extractedConfidence: patch.extractedConfidence ?? null,
    metadata: patch.metadata ?? {},
    createdAt: patch.createdAt ?? "2026-05-07T09:00:00.000Z",
    updatedAt: patch.updatedAt ?? "2026-05-07T09:00:00.000Z",
  };
}

describe("immigration canonical answer service", () => {
  it("maps questionnaire answers into canonical writes", () => {
    const writes = buildQuestionnaireCanonicalAnswerWrites({
      submissionId: "submission-1",
      questionnaireTemplate: {
        id: "questionnaire-1",
        title: "Smart intake",
        description: null,
        questions: [
          {
            id: "family-name",
            label: "Family name",
            type: "text",
            required: true,
            canonicalPath: "applicant.identity.family_name",
          },
          {
            id: "passport-number",
            label: "Passport number",
            type: "text",
            required: true,
            canonicalPath: "applicant.passport.number",
          },
          {
            id: "notes",
            label: "Notes",
            type: "textarea",
            required: false,
            canonicalPath: "supplemental.notes",
          },
        ],
      },
      answers: {
        "family-name": " Sharma ",
        "passport-number": "",
        notes: "keep out of canonical bank",
      },
      submissionLanguage: "en",
      submissionStatus: "draft",
    });

    expect(writes).toEqual([
      expect.objectContaining({
        sourceKey: "submission:submission-1:question:family-name",
        sourceKind: "questionnaire_submission",
        questionId: "family-name",
        canonicalPath: "applicant.identity.family_name",
        answerJson: "Sharma",
        confirmationState: "confirmed_by_client",
      }),
    ]);
  });

  it("maps document derived fields into unconfirmed canonical writes", () => {
    const writes = buildDocumentCanonicalAnswerWrites({
      documentId: "document-1",
      documentLabel: "passport.pdf",
      documentClassification: "passport",
      fileName: "passport.pdf",
      derivedFields: {
        canonicalAnswers: [
          {
            canonicalPath: "applicant.passport.number",
            value: "M8765432",
            confidence: 0.98,
          },
        ],
        "applicant.birth.country": {
          value: "India",
          confidence: 0.93,
        },
        ignoredMetadata: {
          value: "should not map",
        },
      },
    });

    expect(writes).toHaveLength(2);
    expect(writes).toContainEqual(expect.objectContaining({
        sourceKind: "document_extraction",
        canonicalPath: "applicant.passport.number",
        answerJson: "M8765432",
        confirmationState: "unconfirmed",
        extractedConfidence: 0.98,
      }));
    expect(writes).toContainEqual(expect.objectContaining({
      canonicalPath: "applicant.birth.country",
      answerJson: "India",
      extractedConfidence: 0.93,
    }));
  });

  it("builds person-aware consultant override source keys", () => {
    expect(buildConsultantCanonicalAnswerSourceKey({
      canonicalPath: "applicant.passport.number",
      personId: "person-priya",
    })).toBe("consultant_override:person-priya:applicant.passport.number");

    expect(buildConsultantCanonicalAnswerSourceKey({
      canonicalPath: "matter.preferred_language",
      personId: null,
    })).toBe("consultant_override:__matter__:matter.preferred_language");
  });

  it("resolves canonical answers by confirmation state and reports real conflicts", () => {
    const state = resolveImmigrationCanonicalAnswerState([
      buildCanonicalAnswerRecord({
        id: "document-passport",
        canonicalPath: "applicant.passport.number",
        answer: "M8765432",
        sourceKind: "document_extraction",
        sourceDocumentId: "document-1",
        confirmationState: "unconfirmed",
        extractedConfidence: 0.98,
        updatedAt: "2026-05-07T10:00:00.000Z",
      }),
      buildCanonicalAnswerRecord({
        id: "submission-passport",
        canonicalPath: "applicant.passport.number",
        answer: "M876S432",
        sourceKind: "questionnaire_submission",
        sourceSubmissionId: "submission-1",
        confirmationState: "confirmed_by_client",
        updatedAt: "2026-05-07T09:30:00.000Z",
      }),
      buildCanonicalAnswerRecord({
        id: "document-country",
        canonicalPath: "applicant.birth.country",
        answer: "India",
        sourceKind: "document_extraction",
        sourceDocumentId: "document-2",
        confirmationState: "unconfirmed",
        extractedConfidence: 0.94,
      }),
      buildCanonicalAnswerRecord({
        id: "submission-country",
        canonicalPath: "applicant.birth.country",
        answer: "India",
        sourceKind: "questionnaire_submission",
        sourceSubmissionId: "submission-1",
        confirmationState: "confirmed_by_client",
        updatedAt: "2026-05-07T10:30:00.000Z",
      }),
    ]);

    const passportAnswer = state.resolved.find((entry) => entry.canonicalPath === "applicant.passport.number");
    const countryAnswer = state.resolved.find((entry) => entry.canonicalPath === "applicant.birth.country");

    expect(passportAnswer).toEqual(expect.objectContaining({
      answer: "M876S432",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: true,
    }));
    expect(countryAnswer).toEqual(expect.objectContaining({
      answer: "India",
      sourceKind: "questionnaire_submission",
      hasConflict: false,
    }));
    expect(state.conflicts).toHaveLength(1);
    expect(state.conflicts[0]?.canonicalPath).toBe("applicant.passport.number");
  });

  it("scopes canonical answers per family member while still falling back to matter-level values", () => {
    const state = resolveImmigrationCanonicalAnswerState([
      buildCanonicalAnswerRecord({
        id: "passport-priya",
        personId: "person-priya",
        canonicalPath: "applicant.passport.number",
        answer: "P1234567",
      }),
      buildCanonicalAnswerRecord({
        id: "passport-amit",
        personId: "person-amit",
        canonicalPath: "applicant.passport.number",
        answer: "A7654321",
      }),
      buildCanonicalAnswerRecord({
        id: "portal-language",
        personId: null,
        canonicalPath: "matter.preferred_language",
        answer: "English",
        sourceKind: "consultant_override",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    const priyaState = scopeImmigrationCanonicalAnswerState({
      state,
      personId: "person-priya",
    });
    const amitState = scopeImmigrationCanonicalAnswerState({
      state,
      personId: "person-amit",
    });

    expect(priyaState.resolved.find((entry) => entry.canonicalPath === "applicant.passport.number")?.answer).toBe("P1234567");
    expect(amitState.resolved.find((entry) => entry.canonicalPath === "applicant.passport.number")?.answer).toBe("A7654321");
    expect(priyaState.resolved.find((entry) => entry.canonicalPath === "matter.preferred_language")?.answer).toBe("English");
    expect(amitState.resolved.find((entry) => entry.canonicalPath === "matter.preferred_language")?.answer).toBe("English");
  });
});
