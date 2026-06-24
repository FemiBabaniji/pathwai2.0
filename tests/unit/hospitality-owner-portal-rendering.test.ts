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
import { evaluateHospitalityStageController } from "@/lib/hospitality/controller/evaluate-stage-controller";
import { buildLiveHospitalityControllerPacket } from "@/lib/hospitality/controller-packet/build-live-controller-packet";
import { readStageControllerGatesFromPolicy } from "@/lib/hospitality/fleet-workspace/controller-gate-config";
import { buildFleetControllerGate } from "@/lib/hospitality/fleet-workspace/controller-guards";
import { buildLivePortalWidgetRuntimeSnapshot } from "@/lib/hospitality/portal-widget-runtime";
import { projectHospitalityLifecycleRecord } from "@/lib/hospitality/projector/lifecycle-projector";
import {
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";
import { renderPortalInstanceSnapshot } from "@/lib/lifecycle/render/render-portal-instance-snapshot";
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
import { buildFleetSurfacePolicy } from "./fleet-workspace/fixtures";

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

function buildLoadedImmigrationTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("immigration");
  if (!template) {
    throw new Error("Immigration template not found");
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
    ref: "global-bridge-immigration-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 1,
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

function projectPublishedPortalState(args: {
  engagementId: string;
  tenantId: string;
  portalState: ReturnType<typeof buildHospitalityPortalState>;
  rooms?: Array<{
    id: string;
    key: string;
    visibility: "consultant_only" | "client_view" | "client_edit" | string;
    blocks: Array<{
      id: string;
      blockType: string;
      content?: string | null;
      caption?: string | null;
      metadata?: Record<string, unknown> | null;
      createdAt?: string;
    }>;
  }>;
  now?: string;
}) {
  const record = projectHospitalityLifecycleRecord(args);
  if (!record) {
    throw new Error("Expected hospitality lifecycle projection to produce a record");
  }

  return renderPortalInstanceSnapshot({
    baseSnapshot: args.portalState,
    record,
  });
}

function renderOwnerStage(args: {
  current: StageConfig;
  hospitalityDataPack: ReturnType<typeof buildHospitalityPortalState>["hospitalityDataPack"];
  hospitalityTemplate: Record<string, unknown>;
  hospitalityLifecycle?: Record<string, unknown> | null;
  preferBlockRenderer: boolean;
  templateSlug?: "owner" | "immigration";
}) {
  return renderToStaticMarkup(
    createElement(HospitalityCustomerPortalView, {
      templateSlug: args.templateSlug ?? "owner",
      current: args.current,
      hospitalityDataPack: args.hospitalityDataPack,
      hospitalityTemplate: args.hospitalityTemplate,
      hospitalityLifecycle: args.hospitalityLifecycle ?? null,
      widgets: args.current.widgets,
      isTemplateMode: false,
      branding: sanitizeBranding(args.hospitalityTemplate.branding),
      sidebarSections: buildSidebarSections(),
      engagementRooms,
      actionSubmissionMap,
    }),
  );
}

describe("hospitality owner portal rendering", () => {
  it("uses the updated owner-safe stage labels in the owner template metadata", () => {
    const template = getHospitalityTemplate("owner");
    if (!template) {
      throw new Error("Owner template not found");
    }

    expect(template.stages.map((stage) => stage.label)).toEqual([
      "Review",
      "Proposal",
      "Agreement",
      "Onboarding",
    ]);
  });

  it("surfaces stage, blocker, and one primary action before passive resources in both owner renderers", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "discovery",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
      serviceLabel: "Owner acquisition",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "discovery",
      previewState: "draft",
      contractValueLabel: "Management review",
      shareable: false,
    };
    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageOverrides = (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "discovery");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const legacyHtml = renderOwnerStage({
      current: stageMap.discovery,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: false,
    });
    const blockHtml = renderOwnerStage({
      current: stageMap.discovery,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: true,
    });

    for (const html of [legacyHtml, blockHtml]) {
      expect(html).toContain("Welcome, Ava Grant");
      expect(html).toContain("Inquiry");
      expect(html).toContain("Current stage");
      expect(html).toContain("Next step");
      expect(html).toContain("What we&#x27;re reviewing");
      expect(html).toContain("Property eligibility");
      expect(html).toContain("Revenue opportunity");
      expect(html).toContain("Setup requirements");
      expect(html).toContain("Action needed");
      expect(html).toContain("Upload supporting files to complete your review");
      expect(html).toContain("Upload supporting files");
      expect(html).toContain("We&#x27;re reviewing your property details. Complete the items below to keep things moving.");
      expect(html).toContain("Book a call");
      expect(html).toContain("Your inquiry package");
      expect(html).toContain("Supporting files will appear here as the package grows.");
      expect(html).not.toContain("Owner Brief");
      expect(html).not.toContain("Property summary");
      expect(html).not.toContain("Market context snapshot");
      expect(html).not.toContain("Resources");
      expect(html).not.toContain("Required from you");
      expect(html.indexOf("Your inquiry package")).toBeGreaterThan(html.indexOf("Current stage"));
    }
  });

  it("renders the recommendation stage as a proposal-ready decision screen in both owner renderers", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "proposal",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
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
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const legacyHtml = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: false,
    });
    const blockHtml = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: true,
    });

    for (const html of [legacyHtml, blockHtml]) {
      expect(html).toContain("Revenue fit");
      expect(html).toContain("Your property");
      expect(html).toContain("Strong fit for short-term rental");
      expect(html).toContain("Estimated annual revenue");
      expect(html).toContain("How we&#x27;re rationalizing this");
      expect(html).toContain("Next steps");
      expect(html).toContain("Next step");
      expect(html).toContain("Confirm strategy call");
      expect(html).toContain("Reschedule");
      expect(html).toContain("Your proposal documents");
      expect(html).toContain("Supporting files will appear here as the package grows.");
      expect(html).not.toContain("Owner brief");
      expect(html).not.toContain("Property summary");
      expect(html).not.toContain("Market snapshot");
      expect(html).not.toContain("Early comps");
      expect(html).not.toContain("Resources");
    }
  });

  it("renders only real file-backed portal package members in the owner package widget", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "proposal",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$6,200/mo",
        timeline: "2026-06-15",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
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
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const blockHtml = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      hospitalityLifecycle: {
        record: {
          stage: "proposal_ready",
        },
        portalPackages: [
          {
            id: "pkg-1",
            label: "Revenue Pro Forma",
            stageLabel: "Proposal ready",
            purpose: "The recommended plan, market proof, and owner context stay together here.",
            documents: [
              {
                id: "file:block-1",
                title: "Revenue Pro Forma",
                sourceKind: "file",
                formatLabel: "PDF",
                statusLabel: "Attached",
                summary: "The recommended plan, market proof, and owner context stay together here.",
                sourceLabel: "Deliverables",
                previewUrl: "https://example.com/revenue-pro-forma.pdf",
              },
              {
                id: "file:block-2",
                title: "Owner brief",
                sourceKind: "file",
                formatLabel: "PDF",
                statusLabel: "Attached",
                summary: "Included in this package for review.",
                sourceLabel: "Deliverables",
              },
            ],
          },
        ],
      },
      preferBlockRenderer: true,
    });

    expect(blockHtml).toContain("Revenue Pro Forma");
    expect(blockHtml).toContain("Owner brief");
    expect(blockHtml).toContain("1 supporting file");
    expect(blockHtml).not.toContain("Property summary");
    expect(blockHtml).not.toContain("Market snapshot");
    expect(blockHtml).not.toContain("Early comps");
  });

  it("ignores stale seeded package items and keeps the package empty publicly", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "proposal",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$6,200/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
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
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const blockHtml = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      hospitalityLifecycle: {
        record: {
          stage: "proposal_ready",
        },
        portalPackages: [
          {
            id: "pkg-1",
            label: "Revenue Pro Forma",
            stageLabel: "Proposal ready",
            purpose: "The recommended plan, market proof, and owner context stay together here.",
            documents: [
              {
                id: "draft-1",
                title: "Revenue Pro Forma",
                sourceKind: "file",
                formatLabel: "PDF",
                statusLabel: "seeded",
                summary: "The recommended plan, market proof, and owner context stay together here.",
              },
              {
                id: "draft-2",
                title: "Owner brief",
                sourceKind: "file",
                formatLabel: "PDF",
                statusLabel: "seeded",
                summary: "Included in this package for review.",
              },
            ],
          },
        ],
      },
      preferBlockRenderer: true,
    });

    expect(blockHtml).toContain("Your proposal documents");
    expect(blockHtml).toContain("Supporting files will appear here as the package grows.");
    expect(blockHtml).not.toContain("Revenue Pro Forma");
    expect(blockHtml).not.toContain("Owner brief");
  });

  it("renders the decision stage as a calm agreement screen in both owner renderers", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "negotiation",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Partially furnished",
        target_yield: "$5,500/mo",
        timeline: "2026-06-15",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
      serviceLabel: "Owner acquisition",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "decision",
      previewState: "draft",
      contractValueLabel: "Management review",
      shareable: false,
    };
    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageOverrides = (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "decision");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const legacyHtml = renderOwnerStage({
      current: stageMap.decision,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: false,
    });
    const blockHtml = renderOwnerStage({
      current: stageMap.decision,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: true,
    });

    for (const html of [legacyHtml, blockHtml]) {
      expect(html).toContain("Management agreement");
      expect(html).toContain("We&#x27;ve aligned on the plan. Review and sign to begin onboarding.");
      expect(html).toContain("Your plan");
      expect(html).toContain("Full-service management");
      expect(html).toContain("Estimated monthly revenue");
      expect(html).toContain("Setup scope");
      expect(html).toContain("Start timeline");
      expect(html).toContain("Agreement status");
      expect(html).toContain("Terms agreed");
      expect(html).toContain("Scope aligned");
      expect(html).toContain("Signature pending");
      expect(html).toContain("Next step");
      expect(html).toContain("Sign the agreement to move forward.");
      expect(html).toContain("Review &amp; sign agreement");
      expect(html).toContain("Questions? We&#x27;re here to help.");
      expect(html).toContain("You&#x27;ll receive a copy immediately after signing.");
      expect(html).toContain("Your agreement package");
      expect(html).not.toContain("Book a call");
      expect(html).not.toContain("Resources");
    }
  });

  it("renders the immigration template through the owner-style block renderer with tenant-safe case copy", () => {
    const baseState = buildHospitalityPortalState({
      template: buildLoadedImmigrationTemplate(),
      roomName: "Amelia Wong immigration case",
      currentPhase: "proposal",
      ownerName: "Global Bridge case team",
      seedData: {
        client_name: "Amelia Wong",
        client_email: "amelia@example.com",
        matter_type: "Study permit",
        target_pathway: "Study permit extension",
        deadline_label: "2026-08-15",
        missing_inputs: "Updated enrollment letter",
        next_client_action: "Upload documents",
      },
      publishedBy: {
        id: "user-1",
        email: "consultant@global-bridge.example",
        name: "Global Bridge case team",
      },
    });
    const state = projectPublishedPortalState({
      engagementId: "eng-immigration-1",
      tenantId: "tenant-global-bridge",
      portalState: baseState,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    }) as unknown as typeof baseState & {
      hospitalityLifecycle?: Record<string, unknown>;
    };

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Global Bridge",
      clientName: "Amelia Wong",
      clientInitials: "AW",
      clientLogoUrl: null,
      contactName: "Amelia Wong",
      contactRole: "Client",
      roomName: "Amelia Wong immigration case",
      ownerName: "Global Bridge case team",
      ownerRole: "Case team",
      serviceLabel: "Immigration matter",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "recommendation",
      previewState: "draft",
      contractValueLabel: "Immigration case",
      shareable: false,
    };
    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageOverrides = (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides;
    const stageDefinitions = applyStageOverrides(buildStages(presentation), stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const html = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      hospitalityLifecycle: state.hospitalityLifecycle ?? null,
      preferBlockRenderer: true,
      templateSlug: "immigration",
    });

    expect(html).toContain("Global Bridge");
    expect(html).toContain("Immigration case");
    expect(html).toContain("Your case");
    expect(html).toContain("Case progress");
    expect(html).toContain("Action needed");
    expect(html).toContain("Matter type");
    expect(html).toContain("Study permit extension");
    expect(html).toContain("Documents");
    expect(html).toContain("Upload documents");
    expect(html).toContain("How your case moves");
    expect(html).not.toContain("Property under review");
  });

  it("keeps operator workspace chrome out of the public-facing portal renderer", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview Loft owner room",
      currentPhase: "proposal",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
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
    const stageDefinitions = applyStageOverrides(buildStages(presentation), (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "recommendation");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const html = renderOwnerStage({
      current: stageMap.recommendation,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      preferBlockRenderer: true,
    });

    expect(html).not.toContain("Live operator workspace");
    expect(html).not.toContain("Open controls");
    expect(html).not.toContain("Owner lens");
  });

  it("renders shared widget runtime summaries from live controller state instead of local widget-only assumptions", () => {
    const template = buildLoadedOwnerTemplate();
    const state = buildHospitalityPortalState({
      template,
      roomName: "Harborview Loft owner room",
      currentPhase: "discovery",
      ownerName: "Sarah Kim",
      seedData: {
        owner_name: "Ava Grant",
        owner_email: "ava@example.com",
        property_address: "21 King St W, Toronto",
        unit_size: "2 bed / 2 bath",
        furnishings: "Fully furnished",
        target_yield: "$8,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "sarah@example.com",
        name: "Sarah Kim",
      },
    });
    const policy = buildFleetSurfacePolicy({
      gateRequirements: {
        inquiry: {
          gates: [
            buildFleetControllerGate("documents_uploaded"),
            buildFleetControllerGate("photos_uploaded"),
          ],
        },
      },
    });
    const stageGates = readStageControllerGatesFromPolicy({
      policy,
      stageKey: "inquiry",
      stageKind: "intake",
    }).controllerGates;
    const controllerPacket = buildLiveHospitalityControllerPacket({
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      renderBucket: "discovery",
      portalState: state as Record<string, unknown>,
      record: {
        qualificationStatus: "in_review",
        readinessStatus: "not_ready",
        blockedReason: "Waiting on package",
        assignedOperatorId: "user-1",
        signatureState: "not_sent",
        updatedAt: "2026-04-29T01:00:00.000Z",
      },
    });
    const controllerDecision = evaluateHospitalityStageController({
      packet: controllerPacket,
      stageKey: "inquiry",
      stageLabel: "Inquiry",
      stageKind: "intake",
      gates: stageGates,
    });
    const widgetRuntime = buildLivePortalWidgetRuntimeSnapshot({
      controllerDecision,
      listenerConfig: template.draft.listenerConfig,
    });

    const portalProps: RevenueRoomClientPortalProps = {
      workspaceName: "Hospitality",
      clientName: "Ava Grant",
      clientInitials: "AG",
      clientLogoUrl: null,
      contactName: "Ava Grant",
      contactRole: "Owner",
      roomName: "Harborview Loft owner room",
      ownerName: "Sarah Kim",
      ownerRole: "Hospitality advisor",
      serviceLabel: "Owner acquisition",
      updatedLabel: "Updated recently",
      latestChanges: [],
      evidenceLabels: [],
      initialStage: "discovery",
      previewState: "draft",
      contractValueLabel: "Management review",
      shareable: false,
    };
    const presentationState = normalizePersistedPortalPresentationState(state.revenueRoomPresentation);
    const presentation = resolvePortalPresentation(portalProps, presentationState);
    const stageDefinitions = applyStageOverrides(buildStages(presentation), (
      state.revenueRoomPresentation as { stageOverrides?: Partial<Record<"discovery" | "recommendation" | "decision" | "delivery", Partial<StageConfig>>> }
    ).stageOverrides);
    const revenueRoomState = normalizePersistedRevenueRoomState(state.revenueRoom, stageDefinitions, "discovery");
    const stageMap = mapStagesById(applyPersistedRevenueRoomState(stageDefinitions, revenueRoomState));

    const html = renderOwnerStage({
      current: stageMap.discovery,
      hospitalityDataPack: state.hospitalityDataPack,
      hospitalityTemplate: state.hospitalityTemplate as Record<string, unknown>,
      hospitalityLifecycle: {
        ...(state.hospitalityLifecycle ?? {}),
        packet: controllerPacket,
        controllerDecision,
        widgetRuntime,
      },
      preferBlockRenderer: true,
    });

    expect(html).toContain("2 blocking");
    expect(html).toContain("required lifecycle rules still block this widget for Inquiry");
  });
});
