export const ACCELERATOR_FOUNDER_ACTIVITY_EVENT_TYPES = [
  "accelerator_founder_intake_received",
  "portal_saved",
  "founder_portal_updated",
  "founder_context_submitted",
  "founder_ai_enrichment_proposed",
  "founder_ai_note_ingested",
] as const;

export type AcceleratorFounderActivityEventType =
  typeof ACCELERATOR_FOUNDER_ACTIVITY_EVENT_TYPES[number];

export type AcceleratorFleetWorkspaceActivity = {
  summary: string;
  at: string | null;
  eventType: AcceleratorFounderActivityEventType | string;
};

export type AcceleratorFleetWorkspacePortal = {
  id: string;
  slug: string;
  name: string;
  clientName: string | null;
  oneLiner: string | null;
  stage: string | null;
  readinessScore: number | null;
  readinessLabel: string;
  templateVersionId: string | null;
  templateName: string | null;
  fleetId: string | null;
  fleetName: string | null;
  cohort: string | null;
  program: string | null;
  updatedAt: string | null;
  lastFounderActivityAt: string | null;
  recentFounderActivity: AcceleratorFleetWorkspaceActivity[];
  published: boolean;
};

export type AcceleratorFleetWorkspaceFleet = {
  id: string;
  slug: string;
  name: string;
  semanticRole: string | null;
  cohort: string | null;
  program: string | null;
  status: string;
  portalCount: number;
  investorReadyCount: number;
  developingCount: number;
  needsInputsCount: number;
  latestPortalAt: string | null;
  templateVersionIds: string[];
};

export type AcceleratorFleetWorkspaceData = {
  tenantName: string | null;
  fleets: AcceleratorFleetWorkspaceFleet[];
  portals: AcceleratorFleetWorkspacePortal[];
  unassignedPortals: AcceleratorFleetWorkspacePortal[];
  counts: {
    fleets: number;
    portals: number;
    investorReady: number;
    developing: number;
    needsInputs: number;
  };
};
