import { describe, expect, it } from "vitest";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import {
  buildSolutionSourceIntakePlan,
  hashCanonicalSolutionSourceIntakePlan,
} from "@/lib/accelerator/solutions/source-intake-contracts";

describe("accelerator source intake plan identity", () => {
  it("ignores volatile generation timestamps but changes for intake contract data", () => {
    const planA = buildPlan("2026-05-17T00:00:00.000Z", "bio");
    const planB = buildPlan("2026-05-17T00:10:00.000Z", "bio");
    const planC = buildPlan("2026-05-17T00:10:00.000Z", "publicBio");

    expect(hashCanonicalSolutionSourceIntakePlan(planA)).toBe(hashCanonicalSolutionSourceIntakePlan(planB));
    expect(hashCanonicalSolutionSourceIntakePlan(planA)).not.toBe(hashCanonicalSolutionSourceIntakePlan(planC));
  });
});

function buildPlan(generatedAt: string, objectField: string) {
  const mapping = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId: "portal-1",
    sourceKind: "portal_form",
    objectClass: "member",
    fieldMappings: [
      { sourceField: objectField, objectField, required: true, identity: false },
    ],
  });

  return buildSolutionSourceIntakePlan({
    generatedAt,
    objectClass: "member",
    portalId: "portal-1",
    solutionSlug: "member-portal",
    sourceMappings: [mapping],
    tenantId: "tenant-1",
  });
}
