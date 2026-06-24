import { describe, expect, it } from "vitest";
import { computeEmailReadiness } from "@/lib/control-room/email-readiness";
import type { TemplateReadiness } from "@/types/ledger";

function buildReadiness(overrides: Partial<TemplateReadiness> = {}): TemplateReadiness {
  return {
    template_key: "owner_1_intro",
    display_name: "Owner 1 — Intro",
    mode: "template_fill",
    applicable_to_current_phase: true,
    ready: true,
    required_total: 3,
    required_ready: 3,
    required_missing: 0,
    required_pending_review: 0,
    slot_readiness: [
      { slot_key: "owner.name", required: true, status: "ready" },
      { slot_key: "property.type", required: true, status: "ready" },
      { slot_key: "property.tier", required: true, status: "ready" },
    ],
    ...overrides,
  };
}

describe("computeEmailReadiness", () => {
  it("returns ready when all required slots are populated and no any-of gate", () => {
    const result = computeEmailReadiness({
      templateKey: "owner_1_intro",
      displayName: "Owner 1",
      readiness: buildReadiness(),
      metadata: null,
      populatedSlotKeys: new Set(["owner.name", "property.type", "property.tier"]),
    });

    expect(result.ready).toBe(true);
    expect(result.missingRequired).toEqual([]);
    expect(result.missingAnyOfOptional).toBeNull();
    expect(result.reason).toBeNull();
  });

  it("reports missing required slots with a helpful reason", () => {
    const readiness = buildReadiness({
      required_missing: 2,
      required_ready: 1,
      slot_readiness: [
        { slot_key: "owner.name", required: true, status: "ready" },
        { slot_key: "property.type", required: true, status: "missing" },
        { slot_key: "property.tier", required: true, status: "missing" },
      ],
    });

    const result = computeEmailReadiness({
      templateKey: "owner_1_intro",
      displayName: "Owner 1",
      readiness,
      metadata: null,
      populatedSlotKeys: new Set(["owner.name"]),
    });

    expect(result.ready).toBe(false);
    expect(result.missingRequired).toEqual(["property.type", "property.tier"]);
    expect(result.reason).toContain("property.type");
  });

  it("enforces any-of-optional gate — fails when none are populated", () => {
    const readiness = buildReadiness({
      slot_readiness: [
        { slot_key: "owner.name", required: true, status: "ready" },
        { slot_key: "ops.model", required: true, status: "ready" },
      ],
    });

    const result = computeEmailReadiness({
      templateKey: "owner_4_proof_points",
      displayName: "Owner 4",
      readiness,
      metadata: { any_of_optional: ["ops.occupancy_rate", "ops.adr"] },
      populatedSlotKeys: new Set(["owner.name", "ops.model"]),
    });

    expect(result.ready).toBe(false);
    expect(result.missingAnyOfOptional).toEqual(["ops.occupancy_rate", "ops.adr"]);
    expect(result.reason).toBe("Needs one of ops.occupancy_rate or ops.adr");
  });

  it("passes any-of-optional when at least one slot is populated", () => {
    const readiness = buildReadiness({
      slot_readiness: [
        { slot_key: "owner.name", required: true, status: "ready" },
        { slot_key: "ops.model", required: true, status: "ready" },
      ],
    });

    const result = computeEmailReadiness({
      templateKey: "owner_4_proof_points",
      displayName: "Owner 4",
      readiness,
      metadata: { any_of_optional: ["ops.occupancy_rate", "ops.adr"] },
      populatedSlotKeys: new Set(["owner.name", "ops.model", "ops.adr"]),
    });

    expect(result.ready).toBe(true);
    expect(result.missingAnyOfOptional).toBeNull();
  });

  it("surfaces pending-review slots as a blocker before missing required", () => {
    const readiness = buildReadiness({
      required_pending_review: 1,
      slot_readiness: [
        { slot_key: "owner.name", required: true, status: "ready" },
        { slot_key: "property.type", required: true, status: "awaiting_review" },
        { slot_key: "property.tier", required: true, status: "ready" },
      ],
    });

    const result = computeEmailReadiness({
      templateKey: "owner_1_intro",
      displayName: "Owner 1",
      readiness,
      metadata: null,
      populatedSlotKeys: new Set(["owner.name", "property.type", "property.tier"]),
    });

    expect(result.ready).toBe(false);
    expect(result.pendingReview).toEqual(["property.type"]);
    expect(result.reason).toContain("Awaiting review");
  });

  it("ignores any_of_optional when metadata is empty or missing", () => {
    const result = computeEmailReadiness({
      templateKey: "owner_1_intro",
      displayName: "Owner 1",
      readiness: buildReadiness(),
      metadata: {},
      populatedSlotKeys: new Set(["owner.name", "property.type", "property.tier"]),
    });

    expect(result.ready).toBe(true);
    expect(result.missingAnyOfOptional).toBeNull();
  });
});
