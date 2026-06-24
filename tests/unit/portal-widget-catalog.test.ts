import { describe, expect, it } from "vitest";

import {
  getOwnerPortalEngineWidgetContracts,
  getOwnerPortalOverviewWidgetPreviewBindings,
  getOwnerPortalWidgetIds,
  getOwnerPortalWidgetPreviewBindings,
  getOwnerPortalWidgetSelection,
} from "@/components/portal/widgets/owner-portal-catalog";
import { getOwnerPortalWidgetRuntimeContract } from "@/components/portal/widgets/owner-portal-runtime";
import { buildPortalEngineControllerContract } from "@/lib/portal-engine/controller/contract";
import { buildPortalEngineListenerCollection } from "@/lib/portal-engine/listeners/contract";
import { buildPortalEnginePacketContract } from "@/lib/portal-engine/packet/contract";
import {
  getPortalEngineWidgetContract,
  getPortalEngineWidgetContracts,
} from "@/lib/portal-engine/widgets/contracts";
import { normalizeFleetConfigureDraft } from "@/lib/hospitality/fleet-workspace/configure-lifecycle";
import { buildFleetConfigureOwnerPortalPreview } from "@/lib/hospitality/fleet-workspace/configure-owner-preview";
import { buildFleetConfigureLifecycleSeed, buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

describe("owner portal widget catalog", () => {
  it("keeps the fleet-config widget order aligned with the shared portal widget catalog", () => {
    const widgetIds = getOwnerPortalWidgetIds();

    expect(getPortalEngineWidgetContracts().map((widget) => widget.id)).toEqual(widgetIds);
    expect(getOwnerPortalEngineWidgetContracts().map((widget) => widget.id)).toEqual(widgetIds);
    expect(getOwnerPortalWidgetPreviewBindings().map((widget) => widget.id)).toEqual(widgetIds);
  });

  it("resolves controller and preview metadata for the same widget id", () => {
    const selection = getOwnerPortalWidgetSelection("owner-documents");
    const contract = getPortalEngineWidgetContract("owner-documents");

    expect(selection).toMatchObject({
      widgetId: "owner-documents",
      inspectorPanel: "documents",
      title: "Document package",
    });
    expect(contract).toMatchObject({
      id: "owner-documents",
      title: "Document package",
    });
    expect(contract.packetGroups).toEqual(["documents", "requirements"]);
    expect(contract.controllerOutputs).toContain("required document status");
  });

  it("defines the overview widget subset in the shared catalog instead of the preview surface", () => {
    expect(getOwnerPortalOverviewWidgetPreviewBindings().map((widget) => widget.id)).toEqual([
      "owner-progress",
      "owner-hero",
      "owner-property",
      "owner-stage-card",
      "owner-client-steps",
      "owner-next-up",
      "owner-documents",
    ]);
  });

  it("ties widget runtime metadata to live controller guards and listener routes", () => {
    const seed = buildFleetConfigureLifecycleSeed();
    const draft = normalizeFleetConfigureDraft({
      seed: seed.workspace,
      policy: buildFleetSurfacePolicy(),
    });
    const selectedStageKey = draft.stageOrder[0] ?? "inquiry";
    const stage = draft.stagesByKey[selectedStageKey];
    stage.requiredFieldKeys = ["documents_uploaded", "photos_uploaded"];
    const preview = buildFleetConfigureOwnerPortalPreview({
      seed: seed.workspace,
      draft,
      selectedStageKey,
    });
    const controllerContract = buildPortalEngineControllerContract({
      seed: seed.workspace,
      preview: preview!,
      draft,
      stage: stage!,
      selectedStageKey,
    });
    const listenerCollection = buildPortalEngineListenerCollection({
      preview: preview!,
      selectedStageKey,
    });
    const packetContract = buildPortalEnginePacketContract({
      preview: preview!,
      draft,
      stage: stage!,
    });

    const runtime = getOwnerPortalWidgetRuntimeContract({
      widgetId: "owner-documents",
      stage: stage!,
      packetContract,
      controllerContract,
      listenerCollection,
    });

    expect(runtime.controllerGuardKeys).toEqual([
      "documents_uploaded",
      "photos_uploaded",
      "signature_requested",
      "signature_signed",
    ]);
    expect(runtime.guards.map((guard: { key: string }) => guard.key)).toEqual(expect.arrayContaining([
      "documents_uploaded",
      "photos_uploaded",
    ]));
    expect(runtime.listeners.length).toBeGreaterThan(0);
    expect(runtime.runtimeSummary.length).toBeGreaterThan(0);
  });
});
