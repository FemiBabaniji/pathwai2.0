"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AskAction, AskCitationRef, AskStreamEvent, AskThreadDetail } from "@/lib/accelerator/ask";
import {
  ACCELERATOR_ASK_HANDOFF_QUERY_PARAM,
  ACCELERATOR_ASK_THREAD_QUERY_PARAM,
  createAskDraftHandoff,
} from "@/components/dashboard/accelerator/ask/ask-draft-handoff";
import {
  type LiveAskRun,
  upsertLiveStep,
} from "@/components/dashboard/accelerator/ask/ask-shared";
import {
  openAskQueryStream,
  invokeAskAction,
  type AskWorkspaceTransport,
} from "@/components/dashboard/accelerator/ask/ask-client";
import {
  ResultsWorkspaceAskToast,
  ResultsWorkspaceAskWidgetPanel,
} from "./ResultsWorkspaceAskWidgetPanel";
import {
  buildLiveTraceItems,
  buildTraceItems,
} from "./ResultsWorkspaceAskWidgetViews";

const DEFAULT_ASK_TRANSPORT = {
  actionsPath: "/api/accelerator/ask/actions",
  queryStreamPath: "/api/accelerator/ask/query/stream",
  threadBasePath: "/api/accelerator/ask/threads",
} satisfies AskWorkspaceTransport;

export function ResultsWorkspaceAskWidget({
  askHref,
  exportControl,
  founderCount,
  railCollapsed,
  submissionCount,
  suggestedPrompts,
  tenantSlug,
  toastMessage,
}: {
  askHref: string | null;
  exportControl?: ReactNode;
  founderCount: number;
  railCollapsed: boolean;
  submissionCount: number;
  suggestedPrompts: readonly string[];
  tenantSlug: string;
  toastMessage: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [activeThread, setActiveThread] = useState<AskThreadDetail | null>(null);
  const [liveRun, setLiveRun] = useState<LiveAskRun | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invokingActionId, setInvokingActionId] = useState<string | null>(null);
  const [stepsCollapsed, setStepsCollapsed] = useState(true);
  const [localToastMessage, setLocalToastMessage] = useState<string | null>(null);

  const activeAnswer = activeThread?.latestAssistantMessage?.answerPayload ?? null;
  const displayQuestion = liveRun?.questionText
    ?? activeThread?.latestAssistantMessage?.questionText
    ?? activeThread?.thread.latestQuestionText
    ?? null;
  const citationNumberById = useMemo(
    () => new Map((activeAnswer?.citations ?? []).map((citation, index) => [citation.id, index + 1] as const)),
    [activeAnswer?.citations],
  );
  const citationLookupById = useMemo<ReadonlyMap<string, AskCitationRef>>(
    () => new Map((activeAnswer?.citations ?? []).map((citation) => [citation.id, citation] as const)),
    [activeAnswer?.citations],
  );
  const finalTraceItems = useMemo(
    () => buildTraceItems(activeAnswer),
    [activeAnswer],
  );
  const liveTraceItems = useMemo(
    () => buildLiveTraceItems(liveRun),
    [liveRun],
  );
  const activeToastMessage = localToastMessage ?? toastMessage;
  const liveMagicSteps = liveRun?.steps.length
    ? liveRun.steps.map((step) => ({
        id: step.id,
        label: step.label,
        meta: step.countLabel ?? step.detail ?? null,
        status: step.status,
      }))
    : [{ id: "snapshot", label: "Loading the current operator snapshot", meta: null, status: "active" as const }];

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!localToastMessage) return;
    const timeout = window.setTimeout(() => setLocalToastMessage(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [localToastMessage]);

  useEffect(() => () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
  }, []);

  const handleSubmit = async () => {
    const trimmed = questionText.trim();
    if (!trimmed || isSubmitting) return;

    streamAbortRef.current?.abort();
    setErrorMessage(null);
    setIsSubmitting(true);
    setStepsCollapsed(true);
    setQuestionText("");
    setLiveRun({
      actions: [],
      artifacts: [],
      blocks: [],
      founderCount: null,
      freshnessLabel: null,
      mentorCount: null,
      questionText: trimmed,
      steps: [{ id: "snapshot", label: "Loading the current operator snapshot", status: "active" }],
    });

    const controller = new AbortController();
    streamAbortRef.current = controller;

    try {
      const handleStreamEvent = (event: AskStreamEvent) => {
        if (event.type === "start") {
          setLiveRun({
            actions: [],
            artifacts: [],
            blocks: [],
            founderCount: null,
            freshnessLabel: null,
            mentorCount: null,
            questionText: event.questionText,
            steps: [{ id: "snapshot", label: "Loading the current operator snapshot", status: "active" }],
          });
          return;
        }

        if (event.type === "snapshot_loaded") {
          setLiveRun((current) => current ? ({
            ...current,
            founderCount: event.founderCount,
            freshnessLabel: event.freshnessLabel,
            mentorCount: event.mentorCount,
            steps: upsertLiveStep(current.steps, {
              id: "snapshot",
              label: "Loaded the current operator snapshot",
              detail: event.freshnessLabel,
              countLabel: `${event.founderCount} founders · ${event.mentorCount} mentors`,
            }, "done"),
          }) : current);
          return;
        }

        if (event.type === "step_started" || event.type === "step_completed") {
          const status = event.type === "step_started" ? "active" : "done";
          setLiveRun((current) => current
            ? { ...current, steps: upsertLiveStep(current.steps, event.step, status) }
            : current);
          return;
        }

        if (event.type === "answer_block") {
          setLiveRun((current) => current
            ? { ...current, blocks: [...current.blocks, event.block] }
            : current);
          return;
        }

        if (event.type === "artifact") {
          setLiveRun((current) => current
            ? { ...current, artifacts: [...current.artifacts, event.artifact] }
            : current);
          return;
        }

        if (event.type === "actions") {
          setLiveRun((current) => current
            ? { ...current, actions: event.actions }
            : current);
          return;
        }

        if (event.type === "complete") {
          setActiveThread(event.detail);
          setLiveRun(null);
          return;
        }

        throw new Error(event.message);
      };

      await openAskQueryStream({
        onEvent: handleStreamEvent,
        questionText: trimmed,
        signal: controller.signal,
        tenantSlug,
        threadId: activeThread?.thread.id ?? null,
        transport: DEFAULT_ASK_TRANSPORT,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setErrorMessage(error instanceof Error ? error.message : "Failed to run Ask query.");
      setLiveRun(null);
    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
      }
      setIsSubmitting(false);
    }
  };

  const handleBackToChats = () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setActiveThread(null);
    setLiveRun(null);
    setIsSubmitting(false);
    setErrorMessage(null);
    setStepsCollapsed(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleExpand = () => {
    if (!askHref) return;

    if (activeThread?.thread.id) {
      router.push(`${askHref}?${ACCELERATOR_ASK_THREAD_QUERY_PARAM}=${encodeURIComponent(activeThread.thread.id)}`);
      return;
    }

    const prompt = liveRun?.questionText ?? questionText.trim();
    if (prompt) {
      streamAbortRef.current?.abort();
      streamAbortRef.current = null;
      setIsSubmitting(false);
      setLiveRun(null);
      try {
        const handoffId = createAskDraftHandoff({
          prompt,
          source: "results-workspace",
          storage: window.sessionStorage,
        });
        router.push(`${askHref}?${ACCELERATOR_ASK_HANDOFF_QUERY_PARAM}=${encodeURIComponent(handoffId)}`);
        return;
      } catch {
        // Session storage can be unavailable in private contexts; navigation should still work.
      }
    }

    router.push(askHref);
  };

  const handleRunAction = async (action: AskAction) => {
    if (!action.invoke || invokingActionId) return;
    if (action.confirmMessage && !window.confirm(action.confirmMessage)) return;

    setInvokingActionId(action.id);
    setErrorMessage(null);
    try {
      const payload = await invokeAskAction({
        action,
        tenantSlug,
        transport: DEFAULT_ASK_TRANSPORT,
      });
      if (payload?.copyText) {
        if (!navigator.clipboard?.writeText) {
          throw new Error("Clipboard access is unavailable for this Ask action.");
        }
        await navigator.clipboard.writeText(payload.copyText);
      }
      setLocalToastMessage(payload?.message || action.successLabel || "Ask action completed");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to run this Ask action.");
    } finally {
      setInvokingActionId(null);
    }
  };

  return (
    <>
      <ResultsWorkspaceAskWidgetPanel
        activeAnswer={activeAnswer}
        askHref={askHref}
        citationLookupById={citationLookupById}
        citationNumberById={citationNumberById}
        displayQuestion={displayQuestion}
        errorMessage={errorMessage}
        exportControl={exportControl}
        finalTraceItems={finalTraceItems}
        founderCount={founderCount}
        inputRef={inputRef}
        invokingActionId={invokingActionId}
        isSubmitting={isSubmitting}
        liveMagicSteps={liveMagicSteps}
        liveRun={liveRun}
        liveTraceItems={liveTraceItems}
        open={open}
        questionText={questionText}
        railCollapsed={railCollapsed}
        stepsCollapsed={stepsCollapsed}
        submissionCount={submissionCount}
        suggestedPrompts={suggestedPrompts}
        onBackToChats={handleBackToChats}
        onExpand={handleExpand}
        onOpenChange={setOpen}
        onQuestionTextChange={setQuestionText}
        onRunAction={(action) => void handleRunAction(action)}
        onSubmit={() => void handleSubmit()}
        onToggleTrace={() => setStepsCollapsed((current) => !current)}
      />

      {activeToastMessage ? <ResultsWorkspaceAskToast message={activeToastMessage} /> : null}
    </>
  );
}
