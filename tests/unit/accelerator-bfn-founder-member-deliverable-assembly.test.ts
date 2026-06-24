import { describe, expect, it } from "vitest";
import { assembleBfnFounderMemberDeliverableDraft } from "@/lib/accelerator/deliverables";

describe("BFN founder/member deliverable assembly", () => {
  it("assembles a source-backed deliverable draft with primitive lineage and artifact ref", () => {
    const draft = assembleBfnFounderMemberDeliverableDraft({
      artifactRef: "coarray://artifacts/tenant_demo_accelerator/deliverables/deliverable_001/v1.json",
      memberId: "demo_founder_004",
      primitiveRunIds: ["primitive_run_demo_founder_004"],
      sourceRefs: ["source_ref:demo_founder_004:intake", "source_ref:demo_founder_004:intake"],
      summaryDraft: "Synthetic reviewed profile summary.",
    });

    expect(draft).toMatchObject({
      schema: "coarray.deliverable.draft",
      deliverableKind: "bfn_founder_member_profile_summary",
      artifactRef: "coarray://artifacts/tenant_demo_accelerator/deliverables/deliverable_001/v1.json",
    });
    expect(draft.sourceRefs).toEqual(["source_ref:demo_founder_004:intake"]);
    expect(draft.primitiveRunIds).toEqual(["primitive_run_demo_founder_004"]);
  });
});
