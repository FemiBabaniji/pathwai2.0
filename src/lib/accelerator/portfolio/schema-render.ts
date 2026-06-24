import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type { PacketViewerRole } from "@/lib/packets/types";
import type { AcceleratorWidgetAppManifest } from "./widget-app-manifest";
import type {
  PortfolioActivityItem,
  PortfolioControllerStatus,
  PortfolioImplementationPhase,
  PortfolioImplementationStatus,
  PortfolioLayoutSlot,
  PortfolioLink,
  PortfolioSurface,
  PortfolioSurfacePurpose,
  PortfolioWidgetId,
  SourcedValue,
} from "./schema-core";

export type PortfolioDomainState = {
  identity: {
    name: SourcedValue<string | null>;
    role: SourcedValue<string | null>;
    location: SourcedValue<string | null>;
    summary: SourcedValue<string | null>;
    primaryLink: SourcedValue<string | null>;
    socials: SourcedValue<readonly PortfolioLink[]>;
  };
  snapshot: {
    bio: SourcedValue<string | null>;
    strengths: SourcedValue<readonly string[]>;
    growthAreas: SourcedValue<readonly string[]>;
  };
  venture: {
    startupName: SourcedValue<string>;
    oneLiner: SourcedValue<string | null>;
    industries: SourcedValue<readonly string[]>;
    businessModel: SourcedValue<string | null>;
    stage: SourcedValue<string | null>;
    revenueStatus: SourcedValue<string | null>;
  };
  program: {
    cohort: SourcedValue<string | null>;
    goals: SourcedValue<readonly string[]>;
    milestones: SourcedValue<readonly string[]>;
    successDefinition: SourcedValue<string | null>;
    expectations: SourcedValue<string | null>;
  };
  networkIntent: {
    openTo: SourcedValue<readonly string[]>;
    supportAreas: SourcedValue<readonly string[]>;
    supportQuestions: SourcedValue<readonly string[]>;
    mentorExpertise: SourcedValue<readonly string[]>;
    qualitiesSought: SourcedValue<readonly string[]>;
    qualitiesContext: SourcedValue<string | null>;
    personalDevelopmentGoals: SourcedValue<readonly string[]>;
  };
  contact: {
    email: SourcedValue<string | null>;
    phone: SourcedValue<string | null>;
    website: SourcedValue<string | null>;
    scheduleUrl: SourcedValue<string | null>;
  };
  logistics: {
    priorPrograms: SourcedValue<string | null>;
    availability: SourcedValue<Record<string, readonly string[] | string | null>>;
    accessibility: SourcedValue<Record<string, readonly string[] | string | null>>;
    wellbeingSupport: SourcedValue<string | null>;
  };
  meta: {
    latestActivity: readonly PortfolioActivityItem[];
    readiness: {
      score: number;
      label: string;
    };
  };
};

export type PortfolioWidgetSurfaceDefinition = {
  title: string;
  purpose: PortfolioSurfacePurpose;
};

export type PortfolioWidgetDefinition = {
  id: PortfolioWidgetId;
  appManifest: AcceleratorWidgetAppManifest;
  editWidgetId?: FounderEditableWidgetId | null;
  domain: keyof PortfolioDomainState;
  layoutSlot: PortfolioLayoutSlot;
  phase: PortfolioImplementationPhase;
  implementationStatus: PortfolioImplementationStatus;
  controllerStatus: PortfolioControllerStatus;
  viewers: readonly PacketViewerRole[];
  intakeFields: readonly string[];
  canonicalPaths: readonly string[];
  acceleratorPaths: readonly string[];
  publishedPaths: readonly string[];
  tenantRecordPaths: readonly string[];
  portalDataPackPaths: readonly string[];
  portalPublishedPaths: readonly string[];
  draftKeys: readonly string[];
  controllerEditablePaths: readonly string[];
  emittedEvents: readonly string[];
  supportsEditing: boolean;
  supportsAiEnrichment: boolean;
  surfaces: Record<PortfolioSurface, PortfolioWidgetSurfaceDefinition>;
  notes?: string | null;
};

export type PortfolioLayoutPreset = {
  id: string;
  slots: ReadonlyArray<{
    widgetId: PortfolioWidgetId;
    slot: PortfolioLayoutSlot;
    order: number;
  }>;
};

export type PortfolioRenderWidget<TDefault = unknown, TDropdown = unknown, TDrilldown = unknown> = {
  id: PortfolioWidgetId;
  slot: PortfolioLayoutSlot;
  order: number;
  defaultState: TDefault;
  dropdownState: TDropdown;
  drilldownState: TDrilldown;
};

export type PortfolioRenderModel<TWidget extends PortfolioRenderWidget = PortfolioRenderWidget> = {
  layoutId: string;
  widgets: readonly TWidget[];
};
