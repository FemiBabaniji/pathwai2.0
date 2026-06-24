import { describe, expect, it } from "vitest";
import {
  assertManagedObjectTransitionAllowed,
  evaluateManagedObjectState,
  requireManagedObjectArchetype,
} from "@/lib/accelerator/managed-objects";

describe("accelerator managed object state machine", () => {
  it("derives missing fields from the BFN state requirements", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");
    const evaluation = evaluateManagedObjectState({
      archetype,
      state: "intake_complete",
      fields: {
        founder_name: "Demo Founder 001",
        email: "founder_demo_001@example.invalid",
        company_name: "Demo Venture 001",
        current_goals: ["Meet pilot customers"],
        open_to: ["Mentor intros"],
        consent_status: "granted",
      },
    });

    expect(evaluation.readyForCurrentState).toBe(false);
    expect(evaluation.missingRequiredFields).toEqual([
      "sector",
      "stage",
      "one_line_description",
    ]);
    expect(evaluation.allowedActions).toContain("run_profile_enrichment");
  });

  it("treats partial intake missing_fields as a derived virtual field", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");
    const evaluation = evaluateManagedObjectState({
      archetype,
      state: "intake_partial",
      fields: {
        founder_name: "Demo Founder 001",
        email: "founder_demo_001@example.invalid",
        questionnaire_refs: ["questionnaire_response:demo_founder_001"],
      },
    });

    expect(evaluation.readyForCurrentState).toBe(true);
    expect(evaluation.missingRequiredFields).toEqual([]);
    expect(evaluation.missingFieldsByNextState.intake_complete).toEqual([
      "company_name",
      "sector",
      "stage",
      "one_line_description",
      "current_goals",
      "open_to",
      "consent_status",
    ]);
  });

  it("permits only lifecycle-neighbor transitions", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");

    expect(assertManagedObjectTransitionAllowed({
      archetype,
      from: "created",
      to: "intake_partial",
    })).toBe(true);
    expect(() => assertManagedObjectTransitionAllowed({
      archetype,
      from: "created",
      to: "ready_to_emit",
    })).toThrow("is not allowed");
  });
});
