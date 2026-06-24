import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import type { ReferenceCompany } from "./types";
import { initials } from "./utils";

export function buildReferenceCompany(founder: AcceleratorRequestFounderOption, index: number): ReferenceCompany {
  const alt = index % 5;
  return {
    id: founder.portalId,
    name: founder.founderName ?? founder.startupName,
    venture: founder.startupName,
    segment: founder.cohort ?? "Active cohort",
    stage: normalizeStage(founder.stage),
    av: initials(founder.founderName, founder.startupName),
    avAlt: alt === 0 ? "" : `alt-${alt}` as ReferenceCompany["avAlt"],
  };
}

export function buildRequestRecipientSummary(
  request: AcceleratorRequestWorkspaceItem,
  founders: readonly AcceleratorRequestFounderOption[],
) {
  const founderByPortalId = new Map(founders.map((founder) => [founder.portalId, founder]));
  const labels = [...new Set(readCycleRecipientLabels(request, founderByPortalId))];
  if (labels.length === 0) {
    return `${request.recipientCount} founder${request.recipientCount === 1 ? "" : "s"}`;
  }
  if (labels.length === 1) {
    return labels[0]!;
  }
  return `${labels[0]} +${labels.length - 1} more`;
}

function normalizeStage(value: string | null | undefined): "pilot" | "live" | "idea" {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized.includes("pilot")) return "pilot";
  if (normalized.includes("live") || normalized.includes("growth")) return "live";
  return "idea";
}

function readCycleRecipientLabels(
  request: AcceleratorRequestWorkspaceItem,
  founderByPortalId: Map<string, AcceleratorRequestFounderOption>,
) {
  const currentCycle = request.cycles[0];
  if (currentCycle && currentCycle.recipients.length > 0) {
    return currentCycle.recipients.map((recipient) => (
      formatRecipientLabel(recipient.founderName, recipient.startupName)
      ?? recipient.portalSlug
      ?? "Founder"
    ));
  }

  return (request.template.distribution.targetPortalIds ?? []).flatMap((portalId) => {
    const founder = founderByPortalId.get(portalId);
    if (!founder) return [];
    return [formatRecipientLabel(founder.founderName, founder.startupName) ?? founder.portalSlug];
  });
}

function formatRecipientLabel(founderName: string | null, startupName: string | null) {
  if (founderName && startupName) {
    return `${founderName} · ${startupName}`;
  }
  return founderName ?? startupName;
}
