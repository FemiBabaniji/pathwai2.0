import { describe, expect, it } from "vitest";
import {
  assertManagedObjectActionAllowed,
  deriveManagedObjectActionDecision,
  deriveManagedObjectAllowedActions,
  requireManagedObjectArchetype,
} from "@/lib/accelerator/managed-objects";

describe("accelerator managed object allowed actions", () => {
  it("allows only state-declared actions when current state requirements are satisfied", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");
    const fields = {
      founder_name: "Demo Founder 001",
      email: "founder_demo_001@example.invalid",
      questionnaire_refs: ["questionnaire_response:demo_founder_001"],
    };

    expect(deriveManagedObjectAllowedActions({
      archetype,
      state: "intake_partial",
      fields,
    })).toContain("send_profile_refresh_questionnaire");
    expect(assertManagedObjectActionAllowed({
      archetype,
      state: "intake_partial",
      fields,
      action: "send_profile_refresh_questionnaire",
    })).toBe(true);
  });

  it("rejects an action not allowed in the current managed object state", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");

    expect(() => assertManagedObjectActionAllowed({
      archetype,
      state: "intake_partial",
      fields: {
        founder_name: "Demo Founder 001",
        email: "founder_demo_001@example.invalid",
        questionnaire_refs: ["questionnaire_response:demo_founder_001"],
      },
      action: "run_ai_profile_summary",
    })).toThrow("not allowed");
  });

  it("blocks otherwise-declared actions when required state fields are missing", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");

    expect(deriveManagedObjectAllowedActions({
      archetype,
      state: "intake_partial",
      fields: {
        founder_name: "Demo Founder 001",
      },
    })).toEqual([]);
    expect(() => assertManagedObjectActionAllowed({
      archetype,
      state: "intake_partial",
      fields: {
        founder_name: "Demo Founder 001",
      },
      action: "send_profile_refresh_questionnaire",
    })).toThrow("missing required state fields");
  });

  it("returns a policy-aware action decision for review-gated emissions", () => {
    const archetype = requireManagedObjectArchetype("bfn_founder_member_object");
    const decision = deriveManagedObjectActionDecision({
      archetype,
      state: "ready_to_emit",
      action: "emit_sponsor_profile",
      fields: {
        approved_summary: { summary: "Synthetic reviewed profile summary." },
        approved_visibility_policy: { audience: "demo_internal" },
        delivery_targets: ["deliverable_target:demo_sponsor_profile"],
      },
    });

    expect(decision).toMatchObject({
      allowed: true,
      reason: null,
      reviewRequired: true,
      primitiveBinding: {
        primitiveId: "function.bfn.prepare_sponsor_profile",
        action: "emit_sponsor_profile",
      },
    });
    expect(decision.policyGates).toEqual(["operator_approved_output", "writeback_policy"]);
  });
});
