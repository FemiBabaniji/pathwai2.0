import { describe, expect, it } from "vitest";
import { buildPortalEnginePacketContract } from "@/lib/portal-engine/packet/contract";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildFleetConfigureOwnerPortalPreview } from "@/lib/hospitality/fleet-workspace/configure-owner-preview";
import { buildFleetConfigureLifecycleSeed, buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

describe("portal engine packet contract", () => {
  it("builds grouped packet sections with provenance and binding metadata", () => {
    const seed = buildFleetConfigureLifecycleSeed();
    const draft = normalizeFleetConfigureDraft({
      seed: seed.workspace,
      policy: buildFleetSurfacePolicy(),
    });
    const selectedStageKey = draft.stageOrder[0] ?? "inquiry";
    const stage = draft.stagesByKey[selectedStageKey];
    const preview = buildFleetConfigureOwnerPortalPreview({
      seed: seed.workspace,
      draft,
      selectedStageKey,
    });

    expect(preview).toBeTruthy();
    expect(stage).toBeTruthy();

    const contract = buildPortalEnginePacketContract({
      preview: preview!,
      draft,
      stage: stage!,
    });

    expect(contract.groups.map((group) => group.id)).toEqual([
      "identity_room",
      "property",
      "stage_progress",
      "client_steps",
      "documents",
      "financials",
      "requirements",
      "operator_context",
      "policy_context",
    ]);
    expect(contract.groupsById.stage_progress.fields.some((field) => field.path === "hospitalityLifecycle.record.nextAction.label")).toBe(true);
    expect(contract.groupsById.financials.fields.some((field) => field.bindingMode === "writeback")).toBe(true);
    expect(contract.groupsById.requirements.fields.every((field) => field.provenance.owner === "controller")).toBe(true);
    expect(contract.fieldsById["policy_context:base_context"]).toMatchObject({
      bindingMode: "operator_override",
      writability: "configure_only",
    });
  });
});
