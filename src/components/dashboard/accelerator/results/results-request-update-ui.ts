"use client";

import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type {
  AcceleratorNotificationBlockPrimitive,
  AcceleratorNotificationBlockType,
} from "@/lib/accelerator/notifications/notification-block-primitives";
import {
  listAcceleratorNotificationBlockPrimitives,
  readAcceleratorNotificationBlockPrimitive,
} from "@/lib/accelerator/notifications/notification-block-primitives";
import type { TableView, ResultRow } from "./results-workspace-model";
import type { ResultsSelectionCandidate } from "./results-selection-types";

export type ResultsRequestOption = AcceleratorNotificationBlockPrimitive;

export function buildResultsRequestOptions() {
  return listAcceleratorNotificationBlockPrimitives();
}

export function buildResultsRequestSelectionCandidates(
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[],
): ResultsSelectionCandidate[] {
  return directoryMatches.map((match, index) => ({
    id: match.profile.id,
    label: match.profile.founderName || match.profile.startupName,
    meta: [
      match.profile.startupName,
      match.profile.stage ?? match.profile.cohort ?? "Accelerator member",
    ].filter(Boolean).join(" · "),
    orderKey: `${index + 1}:${match.profile.id}`,
  }));
}

export function buildResultsRequestSeedSelection(args: {
  activeSelectedDirectoryId: string | null;
  activeSelectedResultId: string | null;
  activeView: TableView;
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  resultRows: readonly ResultRow[];
}) {
  const allowedIds = new Set(args.directoryMatches.map((match) => match.profile.id));
  const activeId = args.activeView === "directory"
    ? args.activeSelectedDirectoryId
    : args.resultRows.find((row) => row.id === args.activeSelectedResultId)?.portalId ?? null;
  return activeId && allowedIds.has(activeId) ? new Set([activeId]) : new Set<string>();
}

export function readResultsRequestActionLabel(purpose: ResultsRequestPurpose) {
  switch (purpose) {
    case "image":
      return "Send document request";
    case "request":
      return "Send request";
    default:
      return "Send question";
  }
}

export function readResultsRequestSuccessMessage(args: {
  count: number;
  purpose: ResultsRequestPurpose;
}) {
  const noun = `${args.count.toLocaleString("en-US")} founder${args.count === 1 ? "" : "s"}`;
  return `${readAcceleratorNotificationBlockPrimitive(args.purpose).label} sent to ${noun}`;
}

export function readResultsRequestDrawerTitle(type: AcceleratorNotificationBlockType) {
  return readAcceleratorNotificationBlockPrimitive(type).label;
}

type ResultsRequestPurpose = AcceleratorNotificationBlockType;
