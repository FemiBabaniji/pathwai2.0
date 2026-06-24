import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Inter: () => ({ className: "inter" }),
}));

import { HospitalityCustomerPortalView } from "@/components/dashboard/hospitality/CustomerPortalView";
import type {
  RevenueRoomClientPortalProps,
  RevenueRoomSidebarSection,
  StageConfig,
} from "@/components/dashboard/RevenueRoomClientPortal.types";
import type {
  ActionSubmissionEntry,
  EngagementRoomSummary,
  SidebarSectionData,
} from "@/components/dashboard/sidebar/SidebarSectionView";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { sanitizeBranding } from "@/lib/portal-branding/types";
import {
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";
import {
  applyStageOverrides,
  buildStages,
  mapStagesById,
  normalizePersistedPortalPresentationState,
  resolvePortalPresentation,
} from "@/lib/revenue-room/builders";
import {
  applyPersistedRevenueRoomState,
  normalizePersistedRevenueRoomState,
} from "@/lib/revenue-room/persistence";

function buildLoadedCorporateTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("corporate");
  if (!template) {
    throw new Error("Corporate template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
    ...(template.shell ? { shell: template.shell } : {}),
    ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-corporate-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft,
  };
}

function buildSidebarSections(): Record<RevenueRoomSidebarSection, SidebarSectionData> {
  return {
    Messages: { title: "Messages", description: "", items: [] },
    Files: { title: "Files", description: "", items: [] },
    Forms: { title: "Forms", description: "", items: [] },
    Contracts: { title: "Contracts", description: "", items: [] },
    Billing: { title: "Billing", description: "", items: [] },
  };
}

const engagementRooms: EngagementRoomSummary[] | null = null;
const actionSubmissionMap: Record<string, ActionSubmissionEntry[]> = {};

function renderHospitalityStage(args: {
  current: StageConfig;
  hospitalityDataPack: ReturnType<typeof buildHospitalityPortalState>["hospitalityDataPack"];
  hospitalityTemplate: Record<string, unknown>;
  preferBlockRenderer: boolean;
}) {
  return renderToStaticMarkup(
    createElement(HospitalityCustomerPortalView, {
      templateSlug: "corporate",
      current: args.current,
      hospitalityDataPack: args.hospitalityDataPack,
      hospitalityTemplate: args.hospitalityTemplate,
      widgets: args.current.widgets,
      isTemplateMode: false,
      branding: sanitizeBranding(args.hospitalityTemplate.branding),
      sidebarSections: buildSidebarSections(),
      engagementRooms,
      actionSubmissionMap,
    }),
  );
}

describe("hospitality block renderer parity", () => {
  it("keeps stage-specific corporate content visible in both the legacy and block renderers", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedCorporateTemplate(),
      roomName: "Meridian Labs workspace",
      currentPhase: "proposal",
      ownerName: "David Chen",
      seedData: {
        company: "Meridian Labs",
        contact_name: "Maya Patel",
        contact_email: "maya@meridianlabs.example",
        markets: ["Toronto", "Miami"],
        volume: 15,
        avg_stay_length: "1-3 months",
        budget_band: "$3-6k per stay",
        timeline: "2026-06-01",
        pricing_status: "Ready for signature",
        agreement_status: "Legal review in progress",
        billing_status: "On track",
      },
      publishedBy: {
        id: "user-1",
        email: "david@example.com",
        name: "David Chen",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Meridian Labs",
      clientInitials: "ML",
      clientLogoUrl: null,
      contactName: "Maya Patel",
      contactRole: "Primary contact",
      roomName: "Meridian Labs workspace",
      ownerName: "David Chen",
      ownerRole: "Hospitality advisor",
      serviceLabel: "Corporate housing",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "recommendation",
      previewState: "draft",
      contractValueLabel: "Commercial approval",
      shareable: false,
    };
    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageOverrides = (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<RevenueRoomSidebarSection | "discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides as Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> | undefined;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const stages: Array<{
      current: StageConfig;
      hero: string;
      marker: string;
    }> = [
      {
        current: stageMap.discovery,
        hero: state.hospitalityDataPack.corporate?.shortlist?.heroMeta ?? "Request details will populate here once the intake is confirmed.",
        marker: "Meridian Labs",
      },
      {
        current: stageMap.recommendation,
        hero: state.hospitalityDataPack.corporate?.proposal?.heroMeta ?? "Commercial terms will appear here once prepared.",
        marker: state.hospitalityDataPack.corporate?.proposal?.agreementStatus ?? "Legal review in progress",
      },
      {
        current: stageMap.decision,
        hero: state.hospitalityDataPack.corporate?.proposal?.heroMeta ?? "Commercial terms will appear here once prepared.",
        marker: state.hospitalityDataPack.corporate?.proposal?.pricingStatus ?? "Ready for signature",
      },
      {
        current: stageMap.delivery,
        hero: state.hospitalityDataPack.corporate?.activeStay?.heroMeta ?? "Live stay updates will appear here once the stay begins.",
        marker: state.hospitalityDataPack.corporate?.activeStay?.billingStatus ?? "On track",
      },
    ];

    for (const stage of stages) {
      const legacyHtml = renderHospitalityStage({
        current: stage.current,
        hospitalityDataPack: state.hospitalityDataPack,
        hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
        preferBlockRenderer: false,
      });
      const blockHtml = renderHospitalityStage({
        current: stage.current,
        hospitalityDataPack: state.hospitalityDataPack,
        hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
        preferBlockRenderer: true,
      });

      expect(legacyHtml).toContain("Meridian Labs");
      expect(blockHtml).toContain("Meridian Labs");
      expect(legacyHtml).toContain(stage.hero);
      expect(blockHtml).toContain(stage.hero);
      expect(legacyHtml).toContain(stage.marker);
      expect(blockHtml).toContain(stage.marker);
    }
  });
});
