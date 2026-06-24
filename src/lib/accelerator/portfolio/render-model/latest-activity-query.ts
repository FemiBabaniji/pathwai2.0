import type { AcceleratorContextLedgerEntry } from "@/lib/accelerator/packet/types";
import type { PortfolioActivityItem } from "@/lib/accelerator/portfolio/schema";
import { formatPortfolioSourceLabel } from "@/lib/accelerator/portfolio/source-policy";
import type { LatestActivityRenderItem } from "./types";
import { compactCopy, compareIsoDescending } from "./helpers";

export function buildLatestActivityLedgerScopeLabel(scope: AcceleratorContextLedgerEntry["visibilityScope"]) {
  switch (scope) {
    case "private_to_pathwai":
      return "Private to Pathwai";
    case "ai_only":
      return "AI only";
    default:
      return "Publishable to portal";
  }
}

export function buildLatestActivityLedgerStatusLabel(entry: AcceleratorContextLedgerEntry) {
  if (entry.visibilityScope !== "publishable_to_portal") {
    if (entry.proposalStatus === "rejected") return "Rejected";
    if (entry.proposalStatus === "reverted") return "Reverted";
    return "Saved";
  }

  switch (entry.proposalStatus) {
    case "confirmed":
      return "Confirmed";
    case "edited":
      return "Edited";
    case "rejected":
      return "Rejected";
    case "reverted":
      return "Reverted";
    case "proposed":
      return "Review pending";
    default:
      return "Captured";
  }
}

export function buildLatestActivityLedgerSummary(entry: AcceleratorContextLedgerEntry) {
  const note = compactCopy(entry.note, 180);
  if (note) return note;

  if (entry.kind === "document" && entry.fileRef) {
    return entry.widgetLabel
      ? `Shared ${entry.fileRef} for ${entry.widgetLabel}.`
      : `Shared ${entry.fileRef}.`;
  }

  const proposalSummary = compactCopy(entry.proposalSummary, 180);
  if (proposalSummary) return proposalSummary;

  if (entry.proposedFields.length > 0) {
    const fields = compactCopy(entry.proposedFields.join(", "), 120) ?? "founder profile fields";
    return entry.widgetLabel
      ? `Updated ${entry.widgetLabel}: ${fields}.`
      : `Updated ${fields}.`;
  }

  if (entry.widgetLabel) {
    return `Updated ${entry.widgetLabel}.`;
  }

  switch (entry.kind) {
    case "document":
      return "Shared a document.";
    case "context":
      return "Shared background context.";
    case "update":
      return "Shared a founder update.";
    case "summary":
      return "Captured a founder activity summary.";
    default:
      return "Captured a founder note.";
  }
}

export function buildLatestActivityItems(args: {
  contextLedger?: readonly AcceleratorContextLedgerEntry[] | null;
  latestActivity?: readonly PortfolioActivityItem[] | null;
  latestChanges?: readonly string[] | null;
}) : LatestActivityRenderItem[] {
  if (args.contextLedger && args.contextLedger.length > 0) {
    return [...args.contextLedger]
      .sort((left, right) => (
        compareIsoDescending(left.createdAt, right.createdAt)
        || left.submissionId.localeCompare(right.submissionId)
      ))
      .slice(0, 6)
      .map((entry) => ({
        summary: buildLatestActivityLedgerSummary(entry),
        at: entry.createdAt,
        sourceLabel: `${buildLatestActivityLedgerScopeLabel(entry.visibilityScope)} · ${buildLatestActivityLedgerStatusLabel(entry)}`,
        widgetLabel: entry.widgetLabel,
      }));
  }

  if (args.latestActivity && args.latestActivity.length > 0) {
    return args.latestActivity.slice(0, 6).map((item) => ({
      summary: item.summary,
      at: item.at,
      sourceLabel: formatPortfolioSourceLabel(item.source),
      widgetLabel: item.widgetId ?? null,
    }));
  }

  return (args.latestChanges ?? [])
    .filter((item) => item.trim().length > 0)
    .slice(0, 6)
    .map((summary) => ({
      summary,
      at: null,
      sourceLabel: "Live shell context",
      widgetLabel: null,
    }));
}
