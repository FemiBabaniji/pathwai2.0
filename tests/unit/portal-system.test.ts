import { describe, expect, it } from "vitest";
import { getPortalWorkspaceBehaviorContract } from "@/components/portal-system/PortalWorkspaceBehaviorContracts";
import {
  getPortalWidgetDefinition,
  resolvePortalSurfaceContract,
  getPortalWorkspaceStructure,
} from "@/lib/portal-system";

describe("portal system registries", () => {
  it("shares the same header contract across founder and immigration structures", () => {
    const founderStructure = getPortalWorkspaceStructure("founder_portfolio_editorial_v1");
    const immigrationStructure = getPortalWorkspaceStructure("immigration_reference_stack_v1");

    expect(founderStructure?.header.actions).toEqual(["assistant", "share", "messages", "requests"]);
    expect(immigrationStructure?.header.actions).toEqual(founderStructure?.header.actions);
    expect(immigrationStructure?.drillBehavior).toBe("stacked_sidebar");
  });

  it("lets specialized immigration widgets plug into the shared registry with page and sidebar drill surfaces", () => {
    const actionItems = getPortalWidgetDefinition("action_items");
    const documentList = getPortalWidgetDefinition("document_list");
    const familyChecklist = getPortalWidgetDefinition("family_checklist");
    const founderSnapshot = getPortalWidgetDefinition("founder_snapshot");
    const metricStrip = getPortalWidgetDefinition("metric_strip");
    const appointmentScheduler = getPortalWidgetDefinition("appointment_scheduler");

    expect(actionItems).toMatchObject({
      supportedSlots: ["canvas"],
      defaultColumnSpan: 2,
      drillSurface: "sidebar",
      detailRendererKey: "action_items",
      placement: "canvas",
      visibilityScope: "portal",
    });
    expect(familyChecklist).toMatchObject({
      supportedSlots: ["canvas"],
      defaultColumnSpan: 2,
      drillSurface: "sidebar",
    });
    expect(documentList).toMatchObject({
      detailRendererKey: "documents",
      drillSurface: "page",
      pageRendererKey: "documents_workspace",
      stageRules: {
        availability: "always",
      },
    });
    expect(appointmentScheduler).toMatchObject({
      drillSurface: "page",
      pageRendererKey: "appointment_scheduler_workspace",
    });
    expect(founderSnapshot?.drillSurface).toBe("page");
    expect(metricStrip?.drillSurface).toBe("sidebar");
  });

  it("resolves immigration widget behavior through the portal surface contract", () => {
    const surface = resolvePortalSurfaceContract({
      runtimeFamily: "immigration",
      workspaceStructureKey: "immigration_reference_stack_v1",
      widgetSetKey: "immigration_workspace_matter_v2",
    });
    const documentList = getPortalWidgetDefinition("document_list");
    const behavior = getPortalWorkspaceBehaviorContract(surface.shellRendererKey);

    expect(surface.shellRendererKey).toBe("immigration_workspace");
    expect(behavior).not.toBeNull();
    expect(behavior?.isPageRendererKey("documents_workspace")).toBe(true);
    expect(behavior?.resolveCardActivation({
      card: {
        id: "card-documents",
        widgetType: "document_list",
        eyebrow: "Evidence",
        title: "Documents",
        summary: "Tracked documents",
        span: 3,
        tone: "neutral",
        metrics: [],
        items: [],
        drillTargetId: "matter:documents",
      },
      definition: documentList,
    })).toEqual({
      kind: "page",
      cardId: "card-documents",
    });
  });

});
