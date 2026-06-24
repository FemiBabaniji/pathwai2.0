"use client";

import { Suspense, use, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { RouteProgressStrip } from "@/components/accelerator/loading";
import {
  buildAcceleratorAiHighlightCssVariables,
  resolveAcceleratorAiHighlightTokens,
} from "@/lib/accelerator/ai-highlight";
import type { AskThreadSummary } from "@/lib/accelerator/ask";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import {
  ACCELERATOR_ASK_HANDOFF_QUERY_PARAM,
  ACCELERATOR_ASK_THREAD_QUERY_PARAM,
  clearAskDraftHandoff,
  readAskDraftHandoff,
} from "./ask-draft-handoff";
import { AskDesktopShell } from "./AskDesktopShell";
import { AskDesktopLoadingState, AskMobileLoadingState } from "./AskLoadingStates";
import { AskMobileShell } from "./AskMobileShell";
import type { AskWorkspaceTransport } from "./ask-client";
import { useAcceleratorAskController } from "./useAcceleratorAskController";

export function AcceleratorAskPage(props: {
  aiHighlightColor?: string | null;
  initialThreads?: readonly AskThreadSummary[];
  initialThreadsPromise?: Promise<readonly AskThreadSummary[]>;
  tenantName: string;
  tenantSlug: string;
  transport?: AskWorkspaceTransport;
  uiConfig?: AcceleratorTenantWorkspaceUiConfig;
}) {
  const {
    aiHighlightColor = null,
    initialThreads,
    initialThreadsPromise,
    tenantName,
    tenantSlug,
    transport = {
      actionsPath: "/api/accelerator/ask/actions",
      queryStreamPath: "/api/accelerator/ask/query/stream",
      threadBasePath: "/api/accelerator/ask/threads",
    },
    uiConfig = {
      ask: {
        assistantName: "Ask",
        processingDescription: "Ask is reviewing the latest operator snapshot, checking bounded evidence, and composing a grounded response.",
        workingLabel: "Ask is working",
        workingPlaceholder: "Ask is working on your answer...",
      },
      questionnaire: {
        aiGenerationDescription: "Drafts questions tailored to your accelerator data model and cohort goals.",
        dataSourceBaseLabel: "Operations workspace",
        dataSourceWorkspaceFallback: "Founder pipeline",
        fieldLabel: "Workspace field",
      },
      requests: {
        defaultDescription: "Structured founder request.",
        frameTitle: `${tenantName} requests workspace`,
        sourceReference: "accelerator_recurring_request_workspace_reference",
      },
      workspaceLabel: tenantName,
      workspaceSublabel: null,
    },
  } = props;

  const aiHighlight = useMemo(() => resolveAcceleratorAiHighlightTokens({
    configuredColor: aiHighlightColor,
    fallbackAccent: "#5B3FCC",
  }), [aiHighlightColor]);

  return (
    <div className="min-h-full bg-[#FBFBFA] text-[#1B1B18]" style={buildAcceleratorAiHighlightCssVariables(aiHighlight) as CSSProperties}>
      <RouteProgressStrip tone="magic" />
      <Suspense fallback={<AskPageLoadingShell tenantName={tenantName} />}>
        <AcceleratorAskPageContent
          initialThreads={initialThreads}
          initialThreadsPromise={initialThreadsPromise}
          tenantName={tenantName}
          tenantSlug={tenantSlug}
          transport={transport}
          uiConfig={uiConfig}
        />
      </Suspense>
    </div>
  );
}

function AcceleratorAskPageContent(props: {
  initialThreads?: readonly AskThreadSummary[];
  initialThreadsPromise?: Promise<readonly AskThreadSummary[]>;
  tenantName: string;
  tenantSlug: string;
  transport: AskWorkspaceTransport;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  const initialThreads = props.initialThreadsPromise
    ? use(props.initialThreadsPromise)
    : props.initialThreads ?? [];
  const searchParams = useSearchParams();
  const controller = useAcceleratorAskController({
    initialThreads,
    tenantSlug: props.tenantSlug,
    transport: props.transport,
    workingLabel: props.uiConfig.ask.workingLabel,
    workingPlaceholder: props.uiConfig.ask.workingPlaceholder,
  });
  const activeThreadId = controller.activeThread?.thread.id ?? null;
  const completedHandoffIdRef = useRef<string | null>(null);
  const pendingHandoffIdRef = useRef<string | null>(null);
  const handoffAttemptCountRef = useRef<Record<string, number>>({});
  const [handoffRetryNonce, setHandoffRetryNonce] = useState(0);
  const loadedThreadIdRef = useRef<string | null>(null);
  const pendingThreadIdRef = useRef<string | null>(null);
  const threadLoadAttemptCountRef = useRef<Record<string, number>>({});
  const loadThreadRef = useRef(controller.loadThread);
  const submitQuestionRef = useRef(controller.submitQuestion);
  const handoffId = searchParams.get(ACCELERATOR_ASK_HANDOFF_QUERY_PARAM);
  const threadId = searchParams.get(ACCELERATOR_ASK_THREAD_QUERY_PARAM);

  useEffect(() => {
    loadThreadRef.current = controller.loadThread;
    submitQuestionRef.current = controller.submitQuestion;
  }, [controller.loadThread, controller.submitQuestion]);

  useEffect(() => {
    if (handoffId || !threadId) return;
    if (activeThreadId === threadId) {
      loadedThreadIdRef.current = threadId;
      pendingThreadIdRef.current = null;
      threadLoadAttemptCountRef.current[threadId] = 0;
      return;
    }
    if (controller.isLoadingThread || pendingThreadIdRef.current === threadId) return;

    const attempts = threadLoadAttemptCountRef.current[threadId] ?? 0;
    if (attempts >= 2) return;

    pendingThreadIdRef.current = threadId;
    threadLoadAttemptCountRef.current[threadId] = attempts + 1;
    void loadThreadRef.current(threadId).then((loaded) => {
      if (pendingThreadIdRef.current === threadId) {
        pendingThreadIdRef.current = null;
      }
      if (loaded) {
        loadedThreadIdRef.current = threadId;
        threadLoadAttemptCountRef.current[threadId] = 0;
      }
    });
  }, [activeThreadId, controller.isLoadingThread, handoffId, threadId]);

  useEffect(() => {
    if (!handoffId || activeThreadId) return;
    if (completedHandoffIdRef.current === handoffId || pendingHandoffIdRef.current === handoffId || controller.isSubmitting) return;

    const prompt = readAskDraftHandoff({
      handoffId,
      storage: window.sessionStorage,
    });

    if (!prompt) {
      clearAskDraftHandoff({
        handoffId,
        storage: window.sessionStorage,
      });
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete(ACCELERATOR_ASK_HANDOFF_QUERY_PARAM);
      window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
      return;
    }

    const attempts = handoffAttemptCountRef.current[handoffId] ?? 0;
    if (attempts >= 2) return;

    pendingHandoffIdRef.current = handoffId;
    handoffAttemptCountRef.current[handoffId] = attempts + 1;
    void submitQuestionRef.current(prompt).then((submitted) => {
      if (pendingHandoffIdRef.current === handoffId) {
        pendingHandoffIdRef.current = null;
      }
      if (submitted) {
        completedHandoffIdRef.current = handoffId;
        handoffAttemptCountRef.current[handoffId] = 0;
      } else if ((handoffAttemptCountRef.current[handoffId] ?? 0) < 2) {
        setHandoffRetryNonce((current) => current + 1);
      }
    });
  }, [activeThreadId, controller.isSubmitting, handoffId, handoffRetryNonce]);

  useEffect(() => {
    if (!handoffId || !activeThreadId) return;

    clearAskDraftHandoff({
      handoffId,
      storage: window.sessionStorage,
    });

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete(ACCELERATOR_ASK_HANDOFF_QUERY_PARAM);
    nextUrl.searchParams.set(ACCELERATOR_ASK_THREAD_QUERY_PARAM, activeThreadId);
    window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
  }, [activeThreadId, handoffId]);

  useEffect(() => {
    if (handoffId) return;

    if (activeThreadId) {
      loadedThreadIdRef.current = activeThreadId;
      if (threadId === activeThreadId) return;

      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set(ACCELERATOR_ASK_THREAD_QUERY_PARAM, activeThreadId);
      window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
      return;
    }

    if (!threadId || controller.isLoadingThread || loadedThreadIdRef.current !== threadId) return;

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete(ACCELERATOR_ASK_THREAD_QUERY_PARAM);
    window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    loadedThreadIdRef.current = null;
  }, [activeThreadId, controller.isLoadingThread, handoffId, threadId]);

  return (
    <>
      <AskMobileShell controller={controller} tenantName={props.tenantName} />
      <AskDesktopShell controller={controller} tenantName={props.tenantName} uiConfig={props.uiConfig} />
    </>
  );
}

function AskPageLoadingShell({ tenantName }: { tenantName: string }) {
  return (
    <>
      <div className="px-4 py-4 lg:hidden">
        <AskMobileLoadingState />
      </div>
      <div className="hidden min-h-[calc(100vh-64px)] px-6 py-6 min-[721px]:block">
        <div className="mb-5">
          <div className="h-3 w-20 animate-pulse rounded-full bg-[#ECE8DF]" />
          <div className="mt-3 h-7 w-32 animate-pulse rounded-full bg-[#EFECE4]" />
          <div className="mt-3 text-sm text-[#87857C]">{tenantName}</div>
        </div>
        <AskDesktopLoadingState />
      </div>
    </>
  );
}
