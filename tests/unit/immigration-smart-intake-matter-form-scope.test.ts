import { describe, expect, it } from "vitest";
import {
  buildMatterBankSeedCanonicalAnswerRecords,
  buildMatterBankScopedCanonicalAnswerSelection,
  resolveMatterBankCanonicalAnswerScope,
} from "@/lib/immigration/smart-intakes/service";
import { resolveImmigrationCanonicalAnswerState } from "@/lib/immigration/smart-intakes/canonical-answer-service";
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
    createdAt: patch.createdAt ?? "2026-05-08T09:00:00.000Z",
    updatedAt: patch.updatedAt ?? "2026-05-08T09:00:00.000Z",
  };
}

describe("immigration matter-bank canonical scope", () => {
  it("scopes a form to one family member when all source requests point to that person", () => {
    const canonicalAnswerState = resolveImmigrationCanonicalAnswerState([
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
        id: "language-global",
        canonicalPath: "matter.preferred_language",
        answer: "English",
        sourceKind: "consultant_override",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    const selection = buildMatterBankScopedCanonicalAnswerSelection({
      canonicalAnswerState,
      sourceRequests: [
        {
          personId: "person-priya",
        },
      ],
    });

    expect(selection.answerScope).toEqual({
      mode: "person",
      personId: "person-priya",
      personIds: ["person-priya"],
    });
    expect(selection.resolvedByPath.get("applicant.passport.number")?.answer).toBe("P1234567");
    expect(selection.resolvedByPath.get("matter.preferred_language")?.answer).toBe("English");
  });

  it("falls back to matter-only answers when the same form is attached to multiple family members", () => {
    const canonicalAnswerState = resolveImmigrationCanonicalAnswerState([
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
        id: "language-global",
        canonicalPath: "matter.preferred_language",
        answer: "English",
        sourceKind: "consultant_override",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    const selection = buildMatterBankScopedCanonicalAnswerSelection({
      canonicalAnswerState,
      sourceRequests: [
        {
          personId: "person-priya",
        },
        {
          personId: "person-amit",
        },
      ],
    });

    expect(resolveMatterBankCanonicalAnswerScope({
      sourceRequests: [
        { personId: "person-priya" },
        { personId: "person-amit" },
      ],
    })).toEqual({
      mode: "mixed",
      personId: null,
      personIds: ["person-priya", "person-amit"],
    });
    expect(selection.answerScope.mode).toBe("mixed");
    expect(selection.resolvedByPath.get("applicant.passport.number")).toBeUndefined();
    expect(selection.resolvedByPath.get("matter.preferred_language")?.answer).toBe("English");
  });

  it("uses the selected family member for answer scope when a global request stays person-agnostic", () => {
    const canonicalAnswerState = resolveImmigrationCanonicalAnswerState([
      buildCanonicalAnswerRecord({
        id: "passport-priya",
        personId: "person-priya",
        canonicalPath: "applicant.passport.number",
        answer: "P1234567",
        sourceKind: "system_backfill",
        confirmationState: "confirmed_by_rcic",
      }),
      buildCanonicalAnswerRecord({
        id: "language-global",
        canonicalPath: "matter.preferred_language",
        answer: "English",
        sourceKind: "consultant_override",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    expect(resolveMatterBankCanonicalAnswerScope({
      sourceRequests: [
        { personId: null },
      ],
      selectedPersonId: "person-priya",
    })).toEqual({
      mode: "person",
      personId: "person-priya",
      personIds: ["person-priya"],
    });

    const selection = buildMatterBankScopedCanonicalAnswerSelection({
      canonicalAnswerState,
      sourceRequests: [
        { personId: null },
      ],
      selectedPersonId: "person-priya",
    });

    expect(selection.answerScope).toEqual({
      mode: "person",
      personId: "person-priya",
      personIds: ["person-priya"],
    });
    expect(selection.resolvedByPath.get("applicant.passport.number")?.answer).toBe("P1234567");
    expect(selection.resolvedByPath.get("matter.preferred_language")?.answer).toBe("English");
  });

  it("keeps family-scope forms widened even when a family member is selected", () => {
    const canonicalAnswerState = resolveImmigrationCanonicalAnswerState([
      buildCanonicalAnswerRecord({
        id: "client-travel",
        personId: "person-priya",
        canonicalPath: "client.travel_history_10y",
        answer: [{ country: "Spain" }],
        sourceKind: "system_backfill",
        confirmationState: "confirmed_by_rcic",
      }),
      buildCanonicalAnswerRecord({
        id: "spouse-travel",
        personId: "person-amit",
        canonicalPath: "spouse.travel_history_10y",
        answer: [{ country: "Thailand" }],
        sourceKind: "system_backfill",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    const selection = buildMatterBankScopedCanonicalAnswerSelection({
      canonicalAnswerState,
      sourceRequests: [
        { personId: null },
      ],
      selectedPersonId: "person-priya",
      answerScopeStrategy: "matter_family",
    });

    expect(selection.answerScope).toEqual({
      mode: "family",
      personId: null,
      personIds: ["person-priya"],
    });
    expect(selection.resolvedByPath.get("client.travel_history_10y")?.answer).toEqual([{ country: "Spain" }]);
    expect(selection.resolvedByPath.get("spouse.travel_history_10y")?.answer).toEqual([{ country: "Thailand" }]);
  });

  it("builds synthetic matter-bank records from portal seed data and legacy full-name answers", () => {
    const canonicalAnswerState = resolveImmigrationCanonicalAnswerState([
      buildCanonicalAnswerRecord({
        id: "client-full-name",
        personId: "person-priya",
        canonicalPath: "client.full_name",
        answer: "Priya Singh",
        sourceKind: "system_backfill",
        confirmationState: "confirmed_by_rcic",
      }),
    ]);

    const records = buildMatterBankSeedCanonicalAnswerRecords({
      canonicalPaths: [
        "client.family_name",
        "client.given_names",
        "client.email",
        "client.country_of_citizenship",
        "client.marital_status",
        "client.application_fee_paid",
      ],
      state: canonicalAnswerState,
      matter: {
        client_name: "Priya Singh",
        metadata: {
          canonicalSeed: {
            applicationFeePaid: {
              fee_type: "Permanent residence application",
              amount: 1540,
              receipt_number: "IRCC-DEMO-5562",
              paid_date: "2026-05-01",
            },
          },
        },
      },
      people: [
        {
          id: "person-priya",
          role_key: "principal_applicant",
          display_name: "Priya Singh",
          email: "priya.singh@example.com",
          citizenship: "India",
          residence_country: "India",
          date_of_birth: "1994-03-14",
          relationship_label: "Principal applicant",
          is_primary_contact: true,
          accompanying: true,
          metadata: {
            canonicalSeed: {
              sex: "Female",
            },
          },
        },
        {
          id: "person-amit",
          role_key: "spouse",
          display_name: "Amit Singh",
          email: null,
          citizenship: "India",
          residence_country: "India",
          date_of_birth: "1991-07-22",
          relationship_label: "Spouse",
          is_primary_contact: false,
          accompanying: true,
          metadata: {},
        },
      ],
    });

    expect(records).toEqual(expect.arrayContaining([
      expect.objectContaining({
        canonicalPath: "client.family_name",
        answer: "Singh",
        sourceKind: "system_backfill",
      }),
      expect.objectContaining({
        canonicalPath: "client.given_names",
        answer: "Priya",
      }),
      expect.objectContaining({
        canonicalPath: "client.email",
        answer: "priya.singh@example.com",
      }),
      expect.objectContaining({
        canonicalPath: "client.country_of_citizenship",
        answer: "India",
      }),
      expect.objectContaining({
        canonicalPath: "client.marital_status",
        answer: "Married",
      }),
      expect.objectContaining({
        canonicalPath: "client.application_fee_paid",
        answer: {
          fee_type: "Permanent residence application",
          amount: 1540,
          receipt_number: "IRCC-DEMO-5562",
          paid_date: "2026-05-01",
        },
      }),
    ]));
  });
});
