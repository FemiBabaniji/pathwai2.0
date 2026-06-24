import { describe, expect, it } from "vitest";
import {
  assertManagedObjectActionAllowed,
  evaluateManagedObjectState,
  mapQuestionnaireAnswersToManagedObjectPatch,
  requireManagedObjectArchetype,
} from "@/lib/accelerator/managed-objects";

describe("accelerator managed object questionnaire intake", () => {
  it("maps BFN cohort intake answers into object fields and derives next missing context", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");
    const mapped = mapQuestionnaireAnswersToManagedObjectPatch({
      archetype,
      questionnaireId: "bfn_cohort_intake_questionnaire",
      sourceRef: "questionnaire_response:bfn:ada",
      answers: {
        founder_name: "Demo Founder 001",
        founder_email: "founder_demo_001@example.invalid",
        venture_name: "Demo Venture 001",
        venture_stage: "Pilot",
        venture_summary: "AI-assisted tooling for repeatable operator workflows.",
        cohort_goals: "Meet pilot customers, tighten the story",
        open_to: ["Mentor intros", "Pilot customers"],
        consent_status: "granted",
      },
    });
    const fields = {
      tenant_id: "tenant_demo_accelerator",
      created_at: "2026-05-20T00:00:00.000Z",
      ...mapped.patch,
    };
    const partial = evaluateManagedObjectState({
      archetype,
      state: "intake_partial",
      fields,
    });
    const complete = evaluateManagedObjectState({
      archetype,
      state: "intake_complete",
      fields,
    });

    expect(mapped).toMatchObject({
      archetypeId: "bfn_founder_member_object",
      sourceMappingId: "bfn_cohort_intake_to_founder_member.v1",
      createsObjectWhenNoBindingExists: true,
    });
    expect(mapped.patch).toMatchObject({
      founder_name: "Demo Founder 001",
      email: "founder_demo_001@example.invalid",
      company_name: "Demo Venture 001",
      stage: "Pilot",
      current_goals: ["Meet pilot customers", "tighten the story"],
      open_to: ["Mentor intros", "Pilot customers"],
      source_ref: "questionnaire_response:bfn:ada",
    });
    expect(partial.readyForCurrentState).toBe(true);
    expect(complete.readyForCurrentState).toBe(false);
    expect(complete.missingRequiredFields).toEqual(["sector"]);
    expect(() => assertManagedObjectActionAllowed({
      archetype,
      state: "intake_partial",
      fields,
      action: "run_ai_profile_summary",
    })).toThrow("not allowed");
  });

  it("rejects questionnaire fields that are not declared by the object intake contract", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");

    expect(() => mapQuestionnaireAnswersToManagedObjectPatch({
      archetype,
      questionnaireId: "bfn_cohort_intake_questionnaire",
      answers: {
        founder_name: "Demo Founder 001",
        invented_portal_only_field: "should not exist",
      },
    })).toThrow("not allowed by managed object intake");
  });
});
