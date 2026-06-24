"use client";

import { useMemo } from "react";
import type { AskThreadDetail, AskThreadSummary } from "@/lib/accelerator/ask";
import {
  buildCitationNumberMap,
  buildMobileStepView,
  readMobileThinkingCopy,
  type LiveAskRun,
} from "./ask-shared";

export function useAskControllerDerivedState(args: {
  activeThread: AskThreadDetail | null;
  liveRun: LiveAskRun | null;
  mobileSnapshotSummary: { founderCount: number; freshnessLabel: string | null; mentorCount: number; } | null;
  threads: AskThreadSummary[];
  workingPlaceholder: string;
}) {
  const persistedAnswer = args.activeThread?.latestAssistantMessage?.answerPayload ?? null;
  const activeAnswer = args.liveRun ? null : persistedAnswer;
  const activeQuestion = args.activeThread?.latestAssistantMessage?.questionText ?? args.activeThread?.thread.latestQuestionText ?? null;
  const displayQuestion = args.liveRun?.questionText ?? activeQuestion;
  const citationNumberById = useMemo(() => new Map((activeAnswer?.citations ?? []).map((citation, index) => [citation.id, index + 1] as const)), [activeAnswer?.citations]);
  const citationLookupById = useMemo(() => new Map((activeAnswer?.citations ?? []).map((citation) => [citation.id, citation] as const)), [activeAnswer?.citations]);
  const liveCitationNumberById = useMemo(() => buildCitationNumberMap(args.liveRun?.blocks ?? []), [args.liveRun?.blocks]);
  const savedThreads = args.threads.filter((thread) => thread.saved);
  const recentThreads = args.threads.filter((thread) => !thread.saved);
  const liveVisibleSteps = useMemo(() => (args.liveRun?.steps ?? []).filter((step) => step.id !== "snapshot"), [args.liveRun?.steps]);
  const mobileLiveStepViews = useMemo(() => liveVisibleSteps.map((step) => buildMobileStepView(step)), [liveVisibleSteps]);
  const liveMagicSteps = args.liveRun?.steps.length ? args.liveRun.steps.map((step) => ({ id: step.id, label: step.label, meta: step.countLabel ?? step.detail ?? null, status: step.status })) : [{ id: "snapshot", label: "Loading the current operator snapshot", meta: null, status: "active" as const }];
  const historySections = [{ label: "Saved", threads: savedThreads }, { label: "Recent", threads: recentThreads }].filter((section) => section.threads.length > 0);
  const mobileHistorySections = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const today: AskThreadSummary[] = [];
    const earlier: AskThreadSummary[] = [];
    args.threads.forEach((thread) => {
      const timestamp = Date.parse(thread.latestMessageAt ?? thread.updatedAt ?? "");
      (Number.isFinite(timestamp) && timestamp >= startOfToday.getTime() ? today : earlier).push(thread);
    });
    return [{ label: "Today", threads: today }, { label: "Earlier this week", threads: earlier }];
  }, [args.threads]);
  const finalTraceSteps = useMemo(() => activeAnswer?.agentTrace?.steps ?? activeAnswer?.executionSteps ?? [], [activeAnswer?.agentTrace?.steps, activeAnswer?.executionSteps]);
  const mobileFinalTraceViews = useMemo(() => finalTraceSteps.map((step) => buildMobileStepView(step)), [finalTraceSteps]);
  const liveThinkingStage = args.liveRun ? readMobileThinkingCopy({ freshnessLabel: args.liveRun.freshnessLabel, steps: args.liveRun.steps }) : "Reading founders";
  const showMobileThinkingOrb = Boolean(args.liveRun && liveVisibleSteps.length === 0 && args.liveRun.blocks.length === 0 && args.liveRun.artifacts.length === 0);
  const showMobileLiveMeta = Boolean(args.liveRun && (liveVisibleSteps.length > 0 || args.liveRun.blocks.length > 0 || args.liveRun.artifacts.length > 0));
  const liveAnsweredSeconds = args.liveRun ? Math.max(0.6, liveVisibleSteps.length * 0.6 || 0.6).toFixed(1) : null;
  const liveScopeLabel = args.liveRun?.founderCount ? `${args.liveRun.founderCount} founders` : args.mobileSnapshotSummary?.founderCount ? `${args.mobileSnapshotSummary.founderCount} founders` : null;
  const finalLatencySeconds = args.activeThread?.latestAssistantMessage?.latencyMs ? (args.activeThread.latestAssistantMessage.latencyMs / 1000).toFixed(1) : null;
  const finalScopeLabel = args.mobileSnapshotSummary?.founderCount ? `${args.mobileSnapshotSummary.founderCount} founders` : activeAnswer?.scopeSummary ?? null;
  const placeholder = args.liveRun ? args.workingPlaceholder : args.activeThread ? "Ask a follow-up about this thread..." : "Ask anything about your community...";
  const mobilePlaceholder = args.liveRun || args.activeThread ? "Ask a follow-up…" : "Ask anything…";
  const topActionsDisabled = !args.activeThread || !persistedAnswer || Boolean(args.liveRun);

  return {
    activeAnswer,
    activeQuestion,
    citationLookupById,
    citationNumberById,
    displayQuestion,
    finalLatencySeconds,
    finalScopeLabel,
    finalTraceSteps,
    historySections,
    liveAnsweredSeconds,
    liveCitationNumberById,
    liveMagicSteps,
    liveScopeLabel,
    liveThinkingStage,
    liveVisibleSteps,
    mobileFinalTraceViews,
    mobileHistorySections,
    mobileLiveStepViews,
    mobilePlaceholder,
    persistedAnswer,
    placeholder,
    recentThreads,
    savedThreads,
    showMobileLiveMeta,
    showMobileThinkingOrb,
    topActionsDisabled,
  };
}
