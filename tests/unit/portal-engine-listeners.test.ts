import { describe, expect, it } from "vitest";
import { buildPortalEngineListenerCollection } from "@/lib/portal-engine/listeners/contract";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildFleetConfigureOwnerPortalPreview } from "@/lib/hospitality/fleet-workspace/configure-owner-preview";
import { buildFleetConfigureLifecycleSeed, buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

describe("portal engine listener contracts", () => {
  it("normalizes live listener routes with packet impact and controller consequences", () => {
    const seed = buildFleetConfigureLifecycleSeed();
    const draft = normalizeFleetConfigureDraft({
      seed: seed.workspace,
      policy: buildFleetSurfacePolicy(),
    });
    const selectedStageKey = draft.stageOrder[0] ?? "inquiry";
    const preview = buildFleetConfigureOwnerPortalPreview({
      seed: seed.workspace,
      draft,
      selectedStageKey,
    });

    expect(preview).toBeTruthy();

    const collection = buildPortalEngineListenerCollection({
      preview: preview!,
      selectedStageKey,
    });

    expect(collection.listeners.length).toBeGreaterThan(0);
    expect(collection.listeners.every((listener) => listener.affectedGroups.length > 0)).toBe(true);
    expect(collection.listeners.every((listener) => listener.controllerConsequence.length > 0)).toBe(true);
    expect(collection.byRole.portal.length + collection.byRole.engine.length + collection.byRole.external.length)
      .toBe(collection.listeners.length);
  });
});
