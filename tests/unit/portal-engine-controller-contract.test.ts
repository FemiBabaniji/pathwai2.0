import { describe, expect, it } from "vitest";
import { buildPortalEngineControllerContract } from "@/lib/portal-engine/controller/contract";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildFleetConfigureOwnerPortalPreview } from "@/lib/hospitality/fleet-workspace/configure-owner-preview";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildFleetConfigureLifecycleSeed, buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

describe("portal engine controller contract", () => {
  it("serializes controller-owned readiness, transitions, and packet mutations", () => {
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

    const contract = buildPortalEngineControllerContract({
      seed: seed.workspace,
      preview: preview!,
      draft,
      stage: stage!,
      selectedStageKey,
    });

    expect(contract.guards.length).toBeGreaterThan(0);
    expect(contract.packetMutations.length).toBeGreaterThan(0);
    expect(contract.outputActions.length).toBeGreaterThan(0);
    expect(contract.transitions.length).toBeGreaterThan(0);
    expect(JSON.parse(JSON.stringify(contract))).toMatchObject({
      currentState: {
        stageKey: selectedStageKey,
      },
    });
  });

  it("derives document and photo guards from the live stage package", () => {
    const seed = buildFleetConfigureLifecycleSeed();
    const inquiryEngagement = seed.workspace.engagements[0];
    seed.workspace.engagements[0] = {
      ...inquiryEngagement,
      portalState: {
        ...(inquiryEngagement?.portalState ?? {}),
        hospitalityLifecycle: {
          ...(((inquiryEngagement?.portalState as Record<string, unknown> | null)?.hospitalityLifecycle as Record<string, unknown> | null) ?? {}),
          portalPackages: [
            {
              id: "pkg-inquiry-1",
              label: "Inquiry library",
              stageLabel: "Inquiry",
              purpose: "Owner intake evidence",
              documents: [
                {
                  id: "file:photo-1",
                  title: "Property photos",
                  sourceKind: "file",
                  formatLabel: "image",
                  statusLabel: "Live",
                  previewUrl: "https://example.com/property-photo.jpg",
                  thumbnailUrl: "https://example.com/property-photo-thumb.jpg",
                },
              ],
            },
          ],
        },
      },
    };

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

    expect(stage).toBeTruthy();
    expect(preview).toBeTruthy();

    stage!.controllerGates = [
      buildFleetControllerGate("documents_uploaded"),
      buildFleetControllerGate("photos_uploaded"),
    ];
    stage!.requiredFieldKeys = ["documents_uploaded", "photos_uploaded"];
    const updatedPreview = buildFleetConfigureOwnerPortalPreview({
      seed: seed.workspace,
      draft,
      selectedStageKey,
    });

    const contract = buildPortalEngineControllerContract({
      seed: seed.workspace,
      preview: updatedPreview!,
      draft,
      stage: stage!,
      selectedStageKey,
    });

    expect(contract.guards).toEqual(expect.arrayContaining([
      expect.objectContaining({
        key: "documents_uploaded",
        status: "met",
      }),
      expect.objectContaining({
        key: "photos_uploaded",
        status: "met",
      }),
    ]));
  });
});
