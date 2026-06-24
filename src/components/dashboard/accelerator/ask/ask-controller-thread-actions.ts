"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { finishBfnRouteTransition, setBfnAsyncTask } from "@/components/accelerator/loading";
import type { AskAction, AskThreadDetail, AskThreadSummary } from "@/lib/accelerator/ask";
import {
  buildAskThreadExportHref,
  deleteAskThread,
  fetchAskThread,
  invokeAskAction,
  updateAskThreadSaved,
  type AskWorkspaceTransport,
} from "./ask-client";
import {
  ACCELERATOR_ASK_HANDOFF_QUERY_PARAM,
  ACCELERATOR_ASK_THREAD_QUERY_PARAM,
} from "./ask-draft-handoff";
import type { LiveAskRun } from "./ask-shared";

export function useAskThreadActions(args: {
  activeThread: AskThreadDetail | null;
  deletingThreadId: string | null;
  invokingActionId: string | null;
  setActiveThread: Dispatch<SetStateAction<AskThreadDetail | null>>;
  setDeletingThreadId: Dispatch<SetStateAction<string | null>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setInvokingActionId: Dispatch<SetStateAction<string | null>>;
  setIsLoadingThread: Dispatch<SetStateAction<boolean>>;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
  setLiveRun: Dispatch<SetStateAction<LiveAskRun | null>>;
  setMobileHistoryOpen: Dispatch<SetStateAction<boolean>>;
  setMobileMoreOpen: Dispatch<SetStateAction<boolean>>;
  setMobileSnapshotSummary: Dispatch<SetStateAction<{ founderCount: number; freshnessLabel: string | null; mentorCount: number; } | null>>;
  setQuestionText: Dispatch<SetStateAction<string>>;
  setStepsCollapsed: Dispatch<SetStateAction<boolean>>;
  setThreads: Dispatch<SetStateAction<AskThreadSummary[]>>;
  showToast: (message: string) => void;
  streamAbortRef: MutableRefObject<AbortController | null>;
  syncThreadSummary: (thread: AskThreadSummary) => void;
  tenantSlug: string;
  threads: AskThreadSummary[];
  transport: AskWorkspaceTransport;
}) {
  function cancelActiveStream() {
    args.streamAbortRef.current?.abort();
    args.streamAbortRef.current = null;
    args.setIsSubmitting(false);
    args.setLiveRun(null);
    setBfnAsyncTask(null);
  }

  async function loadThread(threadId: string) {
    cancelActiveStream();
    args.setIsLoadingThread(true);
    args.setErrorMessage(null);
    args.setMobileSnapshotSummary(null);
    try {
      const payload = await fetchAskThread({ tenantSlug: args.tenantSlug, threadId, transport: args.transport });
      args.setActiveThread(payload);
      args.syncThreadSummary(payload.thread);
      return true;
    } catch (error) {
      args.setErrorMessage(error instanceof Error ? error.message : "Failed to load Ask thread.");
      return false;
    } finally {
      args.setIsLoadingThread(false);
      finishBfnRouteTransition();
    }
  }

  function resetToEmpty() {
    cancelActiveStream();
    args.setActiveThread(null);
    args.setQuestionText("");
    args.setErrorMessage(null);
    args.setMobileSnapshotSummary(null);
    args.setStepsCollapsed(false);
    args.setMobileHistoryOpen(false);
    args.setMobileMoreOpen(false);
  }

  function closeMobileSheets() {
    args.setMobileHistoryOpen(false);
    args.setMobileMoreOpen(false);
  }

  async function toggleSave() {
    if (!args.activeThread) return;
    const nextSaved = !args.activeThread.thread.saved;
    try {
      const payload = await updateAskThreadSaved({
        tenantSlug: args.tenantSlug,
        threadId: args.activeThread.thread.id,
        saved: nextSaved,
        transport: args.transport,
      });
      args.setActiveThread(payload);
      args.syncThreadSummary(payload.thread);
      args.showToast(nextSaved ? "Question saved" : "Removed from saved");
    } catch (error) {
      args.setErrorMessage(error instanceof Error ? error.message : "Failed to update saved state.");
    }
  }

  async function deleteThread(threadId: string) {
    const thread = args.threads.find((item) => item.id === threadId);
    if (!thread || args.deletingThreadId) return;
    const threadLabel = thread.latestQuestionText ?? thread.title;
    if (!window.confirm(`Delete this chat?\n\n${threadLabel}`)) return;
    args.setDeletingThreadId(threadId);
    args.setErrorMessage(null);
    try {
      await deleteAskThread({ tenantSlug: args.tenantSlug, threadId, transport: args.transport });
      args.setThreads((current) => current.filter((item) => item.id !== threadId));
      if (args.activeThread?.thread.id === threadId) resetToEmpty();
      args.showToast("Chat deleted");
    } catch (error) {
      args.setErrorMessage(error instanceof Error ? error.message : "Failed to delete Ask thread.");
    } finally {
      args.setDeletingThreadId(null);
    }
  }

  function exportActiveThread() {
    if (!args.activeThread) return;
    window.open(buildAskThreadExportHref({
      tenantSlug: args.tenantSlug,
      threadId: args.activeThread.thread.id,
      transport: args.transport,
    }), "_blank", "noopener,noreferrer");
    args.showToast("Export started");
  }

  function buildCurrentThreadHref() {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete(ACCELERATOR_ASK_HANDOFF_QUERY_PARAM);
    if (args.activeThread?.thread.id) {
      nextUrl.searchParams.set(ACCELERATOR_ASK_THREAD_QUERY_PARAM, args.activeThread.thread.id);
    } else {
      nextUrl.searchParams.delete(ACCELERATOR_ASK_THREAD_QUERY_PARAM);
    }
    return nextUrl.toString();
  }

  async function copyThreadLink() {
    try {
      await navigator.clipboard.writeText(buildCurrentThreadHref());
      args.showToast("Link copied");
    } catch {
      args.showToast("Unable to copy link");
    }
  }

  async function runAskAction(action: AskAction) {
    if (!action.invoke || args.invokingActionId) return;
    if (action.confirmMessage && !window.confirm(action.confirmMessage)) return;
    args.setInvokingActionId(action.id);
    args.setErrorMessage(null);
    try {
      const payload = await invokeAskAction({ action, tenantSlug: args.tenantSlug, transport: args.transport });
      if (payload?.copyText) {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable for this Ask action.");
        await navigator.clipboard.writeText(payload.copyText);
      }
      args.showToast(payload?.message || action.successLabel || "Ask action completed");
    } catch (error) {
      args.setErrorMessage(error instanceof Error ? error.message : "Unable to run this Ask action.");
    } finally {
      args.setInvokingActionId(null);
    }
  }

  return {
    cancelActiveStream,
    closeMobileSheets,
    copyThreadLink,
    deleteThread,
    exportActiveThread,
    loadThread,
    resetToEmpty,
    runAskAction,
    toggleSave,
  };
}
