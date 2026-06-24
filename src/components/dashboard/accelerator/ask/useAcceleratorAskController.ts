"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { finishBfnRouteTransition, setBfnAsyncTask } from "@/components/accelerator/loading";
import type { AskThreadDetail, AskThreadSummary } from "@/lib/accelerator/ask";
import { useAskControllerDerivedState } from "./ask-controller-derived";
import { useAskStreamActions } from "./ask-controller-stream-actions";
import { useAskThreadActions } from "./ask-controller-thread-actions";
import type { AskWorkspaceTransport } from "./ask-client";
import type { LiveAskRun } from "./ask-shared";

export function useAcceleratorAskController(args: {
  initialThreads: readonly AskThreadSummary[];
  tenantSlug: string;
  transport: AskWorkspaceTransport;
  workingLabel: string;
  workingPlaceholder: string;
}) {
  const pathname = usePathname();
  const [threads, setThreads] = useState<AskThreadSummary[]>([...args.initialThreads]);
  const [activeThread, setActiveThread] = useState<AskThreadDetail | null>(null);
  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [liveRun, setLiveRun] = useState<LiveAskRun | null>(null);
  const [stepsCollapsed, setStepsCollapsed] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invokingActionId, setInvokingActionId] = useState<string | null>(null);
  const [deletingThreadId, setDeletingThreadId] = useState<string | null>(null);
  const [mobileSnapshotSummary, setMobileSnapshotSummary] = useState<{ founderCount: number; freshnessLabel: string | null; mentorCount: number; } | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileTopbarScrolled, setMobileTopbarScrolled] = useState(false);
  const streamAbortRef = useRef<AbortController | null>(null);
  const lockedScrollRef = useRef(0);

  useEffect(() => {
    finishBfnRouteTransition();
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => setMobileTopbarScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => () => {
    streamAbortRef.current?.abort();
    setBfnAsyncTask(null);
  }, []);

  useEffect(() => {
    if (!(mobileHistoryOpen || mobileMoreOpen)) return undefined;
    lockedScrollRef.current = window.scrollY;
    const previousBodyPosition = document.body.style.position;
    const previousBodyTop = document.body.style.top;
    const previousBodyWidth = document.body.style.width;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedScrollRef.current}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.position = previousBodyPosition;
      document.body.style.top = previousBodyTop;
      document.body.style.width = previousBodyWidth;
      document.body.style.overflow = previousBodyOverflow;
      window.scrollTo(0, lockedScrollRef.current);
    };
  }, [mobileHistoryOpen, mobileMoreOpen]);

  function showToast(message: string) {
    setToast(message);
    window.clearTimeout((showToast as typeof showToast & { timeout?: number }).timeout);
    (showToast as typeof showToast & { timeout?: number }).timeout = window.setTimeout(() => setToast(null), 2200);
  }

  function syncThreadSummary(thread: AskThreadSummary) {
    setThreads((current) => [thread, ...current.filter((item) => item.id !== thread.id)]);
  }

  const threadActions = useAskThreadActions({
    activeThread,
    deletingThreadId,
    invokingActionId,
    setActiveThread,
    setDeletingThreadId,
    setErrorMessage,
    setInvokingActionId,
    setIsLoadingThread,
    setIsSubmitting,
    setLiveRun,
    setMobileHistoryOpen,
    setMobileMoreOpen,
    setMobileSnapshotSummary,
    setQuestionText,
    setStepsCollapsed,
    setThreads,
    showToast,
    streamAbortRef,
    syncThreadSummary,
    tenantSlug: args.tenantSlug,
    threads,
    transport: args.transport,
  });
  const submitQuestion = useAskStreamActions({
    activeThread,
    cancelActiveStream: threadActions.cancelActiveStream,
    closeMobileSheets: threadActions.closeMobileSheets,
    isSubmitting,
    setActiveThread,
    setErrorMessage,
    setIsSubmitting,
    setLiveRun,
    setMobileSnapshotSummary,
    setQuestionText,
    setStepsCollapsed,
    streamAbortRef,
    syncThreadSummary,
    tenantSlug: args.tenantSlug,
    transport: args.transport,
    workingLabel: args.workingLabel,
  });
  const derived = useAskControllerDerivedState({
    activeThread,
    liveRun,
    mobileSnapshotSummary,
    threads,
    workingPlaceholder: args.workingPlaceholder,
  });

  return {
    ...derived,
    activeThread,
    closeMobileSheets: threadActions.closeMobileSheets,
    copyThreadLink: threadActions.copyThreadLink,
    deleteThread: threadActions.deleteThread,
    deletingThreadId,
    errorMessage,
    exportActiveThread: threadActions.exportActiveThread,
    invokingActionId,
    isDeletingActiveThread: deletingThreadId !== null && deletingThreadId === activeThread?.thread.id,
    isLoadingThread,
    isSubmitting,
    liveRun,
    loadThread: threadActions.loadThread,
    mobileHistoryOpen,
    mobileMoreOpen,
    mobileSnapshotSummary,
    mobileTopbarScrolled,
    questionText,
    resetToEmpty: threadActions.resetToEmpty,
    runAskAction: threadActions.runAskAction,
    setMobileHistoryOpen,
    setMobileMoreOpen,
    setQuestionText,
    setStepsCollapsed,
    showToast,
    stepsCollapsed,
    submitQuestion,
    topActionsDisabled: derived.topActionsDisabled || Boolean(deletingThreadId),
    threads,
    toast,
    toggleSave: threadActions.toggleSave,
  };
}

export type AcceleratorAskController = ReturnType<typeof useAcceleratorAskController>;
