import { writeFileSync } from "node:fs";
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
import { sanitizeBranding } from "@/lib/portal-branding/types";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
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

function buildLoadedOwnerTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("owner");
  if (!template) {
    throw new Error("Owner template not found");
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
    ...(template.lifecycle ? { lifecycle: template.lifecycle } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-owner-v1",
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

describe("hospitality owner portal screenshot harness", () => {
  it("writes owner portal html for playwright capture", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Smoke Test Owner owner room",
      currentPhase: "proposal",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Smoke Test Owner",
        owner_email: "smoke@example.com",
        property_address: "1 Smoke Test Way, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$7,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "santiago@example.com",
        name: "Santiago Serrano",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "The Hospitality Brand",
      clientName: "Smoke Test Owner",
      clientInitials: "ST",
      clientLogoUrl: null,
      contactName: "Smoke Test Owner",
      contactRole: "Owner",
      roomName: "Smoke Test Owner owner room",
      ownerName: "Santiago Serrano",
      ownerRole: "Founder",
      serviceLabel: "Owner acquisition",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "recommendation",
      previewState: "draft",
      contractValueLabel: "Management review",
      shareable: false,
    };

    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageOverrides = (
      state.revenueRoomPresentation as {
        stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>>;
      }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const markup = renderToStaticMarkup(
      createElement(HospitalityCustomerPortalView, {
        templateSlug: "owner",
        current: stageMap.recommendation,
        hospitalityDataPack: state.hospitalityDataPack,
        hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
        hospitalityLifecycle: null,
        widgets: stageMap.recommendation.widgets,
        isTemplateMode: false,
        branding: sanitizeBranding(state.hospitalityTemplate.branding),
        sidebarSections: buildSidebarSections(),
        engagementRooms: null as EngagementRoomSummary[] | null,
        actionSubmissionMap: {} as Record<string, ActionSubmissionEntry[]>,
      }),
    );

    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Hospitality owner portal screenshot harness</title>
    <style>
      :root {
        color-scheme: light;
        --portal-font-heading: "Ivar Text", "Instrument Serif", Georgia, serif;
        --portal-font-body: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        --portal-text: #171717;
        --portal-surface: #ffffff;
        --portal-background: #f6f3ec;
        --portal-accent: #111111;
        --portal-radius: 16px;
      }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        min-height: 100%;
        background: linear-gradient(180deg, #fbfaf7 0%, #f4f0e8 100%);
      }
      body {
        color: var(--portal-text);
        font-family: var(--portal-font-body);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
        padding: 24px;
      }
      a { color: inherit; }
      button, input, textarea, select { font: inherit; }
    </style>
  </head>
  <body>${markup}</body>
</html>`;

    writeFileSync("/tmp/hospitality-owner-portal-render.html", html, "utf8");
    expect(html).toContain("Smoke Test Owner");
  });
});
