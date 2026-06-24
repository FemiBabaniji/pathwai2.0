"use client";

import { useMemo, useState } from "react";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import {
  createAcceleratorNotificationBlockDraft,
  type AcceleratorNotificationBlockDraft,
} from "@/lib/accelerator/notifications/notification-block-primitives";
import { deliverAcceleratorNotificationBlock } from "@/lib/accelerator/notifications/notification-block-delivery";
import type { TableView, ResultRow } from "./results-workspace-model";
import {
  buildResultsRequestOptions,
  buildResultsRequestSeedSelection,
  buildResultsRequestSelectionCandidates,
  readResultsRequestSuccessMessage,
  type ResultsRequestOption,
} from "./results-request-update-ui";

export function useResultsRequestUpdate(args: {
  activeSelectedDirectoryId: string | null;
  activeSelectedResultId: string | null;
  activeView: TableView;
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  onShowToast: (message: string) => void;
  resultRows: readonly ResultRow[];
  tenantSlug: string;
}) {
  const [activeRequest, setActiveRequest] = useState<ResultsRequestOption | null>(null);
  const [draft, setDraft] = useState<AcceleratorNotificationBlockDraft | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);

  const options = useMemo(() => buildResultsRequestOptions(), []);
  const candidates = useMemo(
    () => buildResultsRequestSelectionCandidates(args.directoryMatches),
    [args.directoryMatches],
  );

  const handleRequestSelect = (option: ResultsRequestOption) => {
    setActiveRequest(option);
    setDraft(createAcceleratorNotificationBlockDraft(option.type));
    setSelectedIds(resolveSeedSelection(args));
    setDrawerOpen(true);
  };

  const handleSendRequest = async (portalIds: string[]) => {
    if (!activeRequest || !draft || portalIds.length === 0) return;
    setSending(true);

    try {
      await deliverAcceleratorNotificationBlock({
        draft,
        sourceReference: `results_notification_block:${activeRequest.type}`,
        targetPortalIds: portalIds,
        tenantSlug: args.tenantSlug,
      });
      setDrawerOpen(false);
      args.onShowToast(readResultsRequestSuccessMessage({
        count: portalIds.length,
        purpose: activeRequest.type,
      }));
    } catch (error) {
      args.onShowToast(
        error instanceof Error ? error.message : "Request update failed.",
      );
    } finally {
      setSending(false);
    }
  };

  return {
    activeRequest,
    candidates,
    draft,
    drawerOpen,
    options,
    selectedIds,
    sending,
    handleRequestSelect,
    handleSendRequest,
    setDraft,
    setDrawerOpen,
    setSelectedIds,
  };
}

function resolveSeedSelection(args: {
  activeSelectedDirectoryId: string | null;
  activeSelectedResultId: string | null;
  activeView: TableView;
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  resultRows: readonly ResultRow[];
}) {
  return buildResultsRequestSeedSelection({
    activeSelectedDirectoryId: args.activeSelectedDirectoryId,
    activeSelectedResultId: args.activeSelectedResultId,
    activeView: args.activeView,
    directoryMatches: args.directoryMatches,
    resultRows: args.resultRows,
  });
}
