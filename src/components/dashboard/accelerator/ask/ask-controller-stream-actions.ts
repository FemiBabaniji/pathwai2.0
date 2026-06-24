"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { setBfnAsyncTask } from "@/components/accelerator/loading";
import type { AskStreamEvent, AskThreadDetail, AskThreadSummary } from "@/lib/accelerator/ask";
import { openAskQueryStream, type AskWorkspaceTransport } from "./ask-client";
import { type LiveAskRun, upsertLiveStep } from "./ask-shared";

export function useAskStreamActions(args: {
  activeThread: AskThreadDetail | null;
  cancelActiveStream: () => void;
  closeMobileSheets: () => void;
  isSubmitting: boolean;
  setActiveThread: Dispatch<SetStateAction<AskThreadDetail | null>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
  setLiveRun: Dispatch<SetStateAction<LiveAskRun | null>>;
  setMobileSnapshotSummary: Dispatch<SetStateAction<{ founderCount: number; freshnessLabel: string | null; mentorCount: number; } | null>>;
  setQuestionText: Dispatch<SetStateAction<string>>;
  setStepsCollapsed: Dispatch<SetStateAction<boolean>>;
  streamAbortRef: MutableRefObject<AbortController | null>;
  syncThreadSummary: (thread: AskThreadSummary) => void;
  tenantSlug: string;
  transport: AskWorkspaceTransport;
  workingLabel: string;
}) {
  return async function submitQuestion(nextQuestion: string) {
    const trimmed = nextQuestion.trim();
    if (!trimmed || args.isSubmitting) return false;

    args.cancelActiveStream();
    args.closeMobileSheets();
    args.setIsSubmitting(true);
    args.setErrorMessage(null);
    args.setMobileSnapshotSummary(null);
    args.setQuestionText("");
    args.setLiveRun({
      actions: [],
      artifacts: [],
      blocks: [],
      founderCount: null,
      freshnessLabel: null,
      mentorCount: null,
      questionText: trimmed,
      steps: [{ id: "snapshot", label: "Loading the current operator snapshot", status: "active" }],
    });
    setBfnAsyncTask({ id: "ask-stream", kind: "ai", label: args.workingLabel, detail: trimmed });

    const controller = new AbortController();
    args.streamAbortRef.current = controller;

    try {
      const handleStreamEvent = (event: AskStreamEvent) => {
        if (event.type === "start") {
          args.setLiveRun({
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
          args.setMobileSnapshotSummary({ founderCount: event.founderCount, freshnessLabel: event.freshnessLabel, mentorCount: event.mentorCount });
          args.setLiveRun((current) => current ? ({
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
          args.setLiveRun((current) => current ? ({ ...current, steps: upsertLiveStep(current.steps, event.step, status) }) : current);
          return;
        }

        if (event.type === "answer_block") {
          args.setLiveRun((current) => current ? ({ ...current, blocks: [...current.blocks, event.block] }) : current);
          setBfnAsyncTask({ id: "ask-stream", kind: "ai", label: "Streaming grounded answer", detail: trimmed });
          return;
        }

        if (event.type === "artifact") {
          args.setLiveRun((current) => current ? ({ ...current, artifacts: [...current.artifacts, event.artifact] }) : current);
          return;
        }

        if (event.type === "actions") {
          args.setLiveRun((current) => current ? ({ ...current, actions: event.actions }) : current);
          return;
        }

        if (event.type === "complete") {
          args.setActiveThread(event.detail);
          args.syncThreadSummary(event.detail.thread);
          args.setQuestionText("");
          args.setStepsCollapsed(false);
          args.setLiveRun(null);
          setBfnAsyncTask(null);
          return;
        }

        throw new Error(event.message);
      };

      await openAskQueryStream({
        onEvent: handleStreamEvent,
        transport: args.transport,
        signal: controller.signal,
        questionText: trimmed,
        tenantSlug: args.tenantSlug,
        threadId: args.activeThread?.thread.id ?? null,
      });
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return false;
      args.setErrorMessage(error instanceof Error ? error.message : "Failed to run Ask query.");
      args.setLiveRun(null);
      setBfnAsyncTask(null);
      return false;
    } finally {
      if (args.streamAbortRef.current === controller) {
        args.streamAbortRef.current = null;
      }
      args.setIsSubmitting(false);
    }
  };
}
