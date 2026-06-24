import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type { AcceleratorTemplateRepositoryRow } from "@/lib/accelerator/repositories/template-repository.types";
import {
  mergeAcceleratorTemplateDraft,
  normalizeAcceleratorTemplateDraft,
} from "@/lib/accelerator/templates";

export function resolveAcceleratorTemplatePreviewDraft(
  templateRow: AcceleratorTemplateRepositoryRow,
  draftOverride?: unknown,
) {
  return draftOverride === undefined
    ? normalizeAcceleratorTemplateDraft(templateRow.draft)
    : mergeAcceleratorTemplateDraft(templateRow.draft, draftOverride);
}

export function buildAcceleratorTemplatePreviewTemplate(
  templateRow: AcceleratorTemplateRepositoryRow,
  draft: ReturnType<typeof resolveAcceleratorTemplatePreviewDraft>,
) {
  return {
    templateId: templateRow.id,
    versionId: templateRow.active_published_version_id ?? templateRow.active_draft_version_id ?? null,
    slug: templateRow.slug === "startup_portfolio" ? "startup_portfolio" : "startup_portfolio",
    ref: templateRow.slug,
    name: templateRow.name,
    summary: templateRow.summary ?? null,
    fleetId: templateRow.fleet_id ?? null,
    version: typeof templateRow.version === "number" ? templateRow.version : null,
    draft,
  } as const;
}

export function buildAcceleratorTemplatePreviewSeedData(tenantName?: string | null) {
  return {
    founder: {
      name: "Ada Nwosu",
      role: "Founder & CEO",
      email: "ada@northlinerobotics.com",
    },
    startup: {
      name: "Northline Robotics",
      oneLiner: "Automation systems for logistics teams under labor pressure.",
      overview: "Northline Robotics helps warehouse operators deploy modular automation without replacing their existing floor systems.",
      problem: "Mid-market warehouses struggle to automate because enterprise robotics programs are too expensive and too slow to deploy.",
      solution: "We provide modular robotic stations, software orchestration, and operator training tuned for regional distribution centers.",
      market: "Warehouse automation and industrial software",
      stage: "Seed",
      location: "Toronto",
      founded: "2024",
      teamSize: "7",
      website: "https://northlinerobotics.example",
    },
    pitch: {
      ask: "$500k introductions for pilot expansion",
      summary: "We are raising strategic capital to expand across Ontario pilot sites.",
    },
    traction: {
      summary: "Three paid pilots and 18% pick-rate improvement across first customer deployments.",
      metrics: [
        { label: "Paid pilots", value: "3" },
        { label: "Pick-rate gain", value: "18%" },
        { label: "Annual pipeline", value: "$1.2M" },
      ],
    },
    documents: {
      deck: {
        label: "Investor deck",
        href: "https://northlinerobotics.example/deck",
        kind: "deck",
      },
    },
    fleet: {
      name: "BFN Cohort Spring 2026",
      cohort: "Spring 2026",
      program: "Incubator",
    },
    branding: {
      tenantName: tenantName ?? null,
    },
  };
}

export function buildAcceleratorTemplatePreviewPortalState(args: {
  template: ReturnType<typeof buildAcceleratorTemplatePreviewTemplate>;
  tenantName?: string | null;
  dataPackPatch?: unknown;
}) {
  return buildAcceleratorPortalState({
    template: args.template,
    engagement: {
      name: "Northline Robotics",
      phase: "intake",
    },
    existingDataPack: buildAcceleratorTemplatePreviewSeedData(args.tenantName),
    patch: args.dataPackPatch,
    tenantBranding: {
      tenantName: args.tenantName ?? null,
    },
  });
}

export function readAcceleratorTemplatePreviewSnapshot(portalState: unknown) {
  const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(portalState);
  if (!acceleratorSnapshot) {
    throw new Error("Template assistant preview currently requires an accelerator published snapshot.");
  }

  return acceleratorSnapshot;
}
