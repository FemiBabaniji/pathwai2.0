// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AcceleratorAskPage } from "@/components/dashboard/accelerator/ask/AcceleratorAskPage";
import { createAskDraftHandoff } from "@/components/dashboard/accelerator/ask/ask-draft-handoff";

const { usePathnameMock, useRouterMock, useSearchParamsMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(),
  useRouterMock: vi.fn(),
  useSearchParamsMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: usePathnameMock,
  useRouter: useRouterMock,
  useSearchParams: useSearchParamsMock,
}));

function buildAnswerPayload(mode: "llm_fallback" | "agentic_reviewed" | "deterministic") {
  return {
    questionText: "Which founders need support next?",
    intentId: "stale_founders",
    status: "warning" as const,
    title: "Founder support overview",
    scopeSummary: "Across the current operator snapshot",
    freshness: {
      generatedAt: "2026-09-20T12:00:00.000Z",
      label: "Snapshot refreshed within the hour",
      warning: null,
    },
    confidence: {
      label: "high" as const,
      score: 0.88,
      rationale: "Grounded in the latest bounded operator snapshot.",
    },
    blocks: [
      { kind: "paragraph" as const, text: "Northline Carbon Labs needs help with mentor follow-up.", citationIds: [] },
    ],
    executionSteps: [],
    citations: [],
    artifacts: [],
    actions: [
      {
        id: "open-directory",
        label: "Open directory",
        href: "/directory",
        tone: "secondary" as const,
      },
    ],
    generation: {
      mode,
      provider: mode === "deterministic" ? null : "openai",
      model: mode === "deterministic" ? null : "gpt-4o-mini",
      auditId: mode === "deterministic" ? null : "audit-1",
    },
    exportData: null,
  };
}

function buildThreadDetail(answerPayload: ReturnType<typeof buildAnswerPayload>) {
  return {
    thread: {
      id: "thread-live",
      title: answerPayload.title,
      latestQuestionText: answerPayload.questionText,
      latestIntentId: answerPayload.intentId,
      latestStatus: answerPayload.status,
      latestConfidenceLabel: answerPayload.confidence.label,
      latestMessageAt: "2026-09-20T12:00:00.000Z",
      messageCount: 2,
      saved: false,
      exportCount: 0,
      lastExportedAt: null,
      createdAt: "2026-09-20T12:00:00.000Z",
      updatedAt: "2026-09-20T12:00:00.000Z",
    },
    messages: [],
    latestAssistantMessage: {
      id: "message-live",
      role: "assistant" as const,
      contentText: answerPayload.blocks.map((block) => block.text).join("\n\n"),
      questionText: answerPayload.questionText,
      resolvedIntentId: answerPayload.intentId,
      answerStatus: answerPayload.status,
      confidenceLabel: answerPayload.confidence.label,
      confidenceScore: answerPayload.confidence.score,
      scopeSummary: answerPayload.scopeSummary,
      freshnessLabel: answerPayload.freshness.label,
      freshnessGeneratedAt: answerPayload.freshness.generatedAt,
      latencyMs: 180,
      exportData: null,
      createdAt: "2026-09-20T12:00:00.000Z",
      updatedAt: "2026-09-20T12:00:00.000Z",
      answerPayload,
    },
  };
}

function buildStreamResponse(events: Array<{ delayMs: number; event: Record<string, unknown> }>) {
  return {
    ok: true,
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder();
        events.forEach(({ delayMs, event }, index) => {
          window.setTimeout(() => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
            if (index === events.length - 1) {
              controller.close();
            }
          }, delayMs);
        });
      },
    }),
  };
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("accelerator ask page", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    usePathnameMock.mockReturnValue("/bfn-uoft/dashboard/ask");
    useRouterMock.mockReturnValue({
      push: vi.fn(),
      replace: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
    });
    useSearchParamsMock.mockReturnValue(new URLSearchParams());
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/bfn-uoft/dashboard/ask");
  });

  afterEach(() => {
    document.body.innerHTML = "";
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders the dedicated ask shell and empty-state prompts", () => {
    const html = renderToStaticMarkup(createElement(AcceleratorAskPage, {
      tenantName: "BFN Incubator UofT",
      tenantSlug: "bfn-uoft",
      initialThreads: [{
        id: "thread-1",
        title: "Low-signal founder profiles",
        latestQuestionText: "Show me the lowest-signal founder profiles",
        latestIntentId: "low_signal_founders",
        latestStatus: "supported",
        latestConfidenceLabel: "high",
        latestMessageAt: "2026-09-20T12:00:00.000Z",
        messageCount: 2,
        saved: false,
        exportCount: 0,
        lastExportedAt: null,
        createdAt: "2026-09-20T12:00:00.000Z",
        updatedAt: "2026-09-20T12:00:00.000Z",
      }],
    }));

    expect(html).toContain("What would you like to know?");
    expect(html).toContain("Ask history");
    expect(html).toContain("New question");
    expect(html).toContain("Show me the lowest-signal founder profiles");
    expect(html).not.toContain("Campaigns");
    expect(html).not.toContain("Directory");
  });

  it("shows the AI-assisted badge only for llm fallback answers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        thread: {
          id: "thread-1",
          title: "Fundraising momentum",
          latestQuestionText: "Show me Cohort 7 fundraising momentum",
          latestIntentId: "fundraising_momentum",
          latestStatus: "warning",
          latestConfidenceLabel: "medium",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        },
        messages: [],
        latestAssistantMessage: {
          id: "message-1",
          role: "assistant",
          contentText: "Grounded fallback answer",
          questionText: "Show me Cohort 7 fundraising momentum",
          resolvedIntentId: "fundraising_momentum",
          answerStatus: "warning",
          confidenceLabel: "medium",
          confidenceScore: 0.62,
          scopeSummary: "Across current cohort evidence",
          freshnessLabel: "Snapshot refreshed within the hour",
          freshnessGeneratedAt: "2026-09-20T12:00:00.000Z",
          latencyMs: 180,
          exportData: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
          answerPayload: {
            questionText: "Show me Cohort 7 fundraising momentum",
            intentId: "fundraising_momentum",
            status: "warning",
            title: "Fundraising momentum",
            scopeSummary: "Across current cohort evidence",
            freshness: {
              generatedAt: "2026-09-20T12:00:00.000Z",
              label: "Snapshot refreshed within the hour",
              warning: null,
            },
            confidence: {
              label: "medium",
              score: 0.62,
              rationale: "Grounded in a bounded evidence pack only.",
            },
            blocks: [
              { kind: "paragraph", text: "Grounded fallback answer.", citationIds: [] },
              { kind: "paragraph", text: "Still limited by missing normalized fundraising telemetry.", citationIds: [] },
            ],
            executionSteps: [],
            citations: [],
            artifacts: [],
            actions: [],
            generation: {
              mode: "llm_fallback",
              provider: "openai",
              model: "gpt-4o-mini",
              auditId: "audit-1",
            },
            exportData: null,
          },
        },
      }),
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          id: "thread-1",
          title: "Fundraising momentum",
          latestQuestionText: "Show me Cohort 7 fundraising momentum",
          latestIntentId: "fundraising_momentum",
          latestStatus: "warning",
          latestConfidenceLabel: "medium",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        }],
      }));
    });

    const threadButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Show me Cohort 7 fundraising momentum")
    ));
    expect(threadButton).toBeTruthy();

    await act(async () => {
      threadButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(container.textContent).toContain("AI-assisted");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the reviewed-agent badge and specialist trace for agentic answers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        thread: {
          id: "thread-2",
          title: "Ambiguous founder support question",
          latestQuestionText: "Which founders have stale profiles and need mentor recommendations?",
          latestIntentId: "stale_founders",
          latestStatus: "warning",
          latestConfidenceLabel: "medium",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        },
        messages: [],
        latestAssistantMessage: {
          id: "message-2",
          role: "assistant",
          contentText: "Reviewed agent answer",
          questionText: "Which founders have stale profiles and need mentor recommendations?",
          resolvedIntentId: "stale_founders",
          answerStatus: "warning",
          confidenceLabel: "medium",
          confidenceScore: 0.62,
          scopeSummary: "Grounded in 3 retrieved evidence refs",
          freshnessLabel: "Snapshot refreshed within the hour",
          freshnessGeneratedAt: "2026-09-20T12:00:00.000Z",
          latencyMs: 240,
          exportData: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
          answerPayload: {
            questionText: "Which founders have stale profiles and need mentor recommendations?",
            intentId: "stale_founders",
            status: "warning",
            title: "Ambiguous founder support question",
            scopeSummary: "Grounded in 3 retrieved evidence refs",
            freshness: {
              generatedAt: "2026-09-20T12:00:00.000Z",
              label: "Snapshot refreshed within the hour",
              warning: null,
            },
            confidence: {
              label: "medium",
              score: 0.62,
              rationale: "Reviewed over bounded evidence only.",
            },
            blocks: [
              { kind: "paragraph", text: "Two founders appear stale in the current snapshot.", citationIds: ["founder:1"] },
              { kind: "paragraph", text: "One of those cases also cites mentor-fit context.", citationIds: ["mentor:1"] },
            ],
            executionSteps: [
              { id: "planner", label: "Planned a reviewed Ask run", detail: null, countLabel: "1 retrieval pass" },
            ],
            citations: [
              {
                id: "founder:1",
                kind: "founder",
                title: "Northline Carbon Labs",
                summary: "Cohort 7 founder profile with stale signals.",
                href: "/t/portal/northline-carbon-labs",
                portalId: "portal-1",
                mentorId: null,
              },
              {
                id: "mentor:1",
                kind: "mentor",
                title: "Jordan Taylor",
                summary: "Industrial GTM mentor with relevant expertise.",
                href: null,
                portalId: null,
                mentorId: "mentor-1",
              },
            ],
            artifacts: [],
            actions: [],
            generation: {
              mode: "agentic_reviewed",
              provider: "openai",
              model: "gpt-4o-mini",
              auditId: "audit-2",
            },
            agentTrace: {
              routingReason: "The question spans multiple supported Ask intent families.",
              steps: [
                {
                  id: "planner",
                  specialist: "planner",
                  label: "Planned a reviewed Ask run over bounded read-only tools",
                  detail: "openai:gpt-4o-mini",
                  toolName: null,
                  countLabel: "1 retrieval pass",
                  provider: "openai",
                  model: "gpt-4o-mini",
                  auditId: "audit-1",
                  durationMs: 120,
                },
                {
                  id: "retrieval-1",
                  specialist: "retrieval",
                  label: "Searched bounded snapshot evidence",
                  detail: "stale founders mentor recommendations",
                  toolName: "search_snapshot",
                  countLabel: "3 refs",
                  provider: null,
                  model: null,
                  auditId: null,
                  durationMs: null,
                },
              ],
            },
            exportData: null,
          },
        },
      }),
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          id: "thread-2",
          title: "Ambiguous founder support question",
          latestQuestionText: "Which founders have stale profiles and need mentor recommendations?",
          latestIntentId: "stale_founders",
          latestStatus: "warning",
          latestConfidenceLabel: "medium",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        }],
      }));
    });

    const threadButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Which founders have stale profiles and need mentor recommendations?")
    ));
    expect(threadButton).toBeTruthy();

    await act(async () => {
      threadButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(container.textContent).toContain("Reviewed agent");
    expect(container.textContent).toContain("Planner");
    expect(container.textContent).toContain("Retrieval");
    expect(container.textContent).toContain("search_snapshot");
    expect(container.querySelector('a[href="/t/portal/northline-carbon-labs"]')).toBeTruthy();

    await act(async () => {
      root.unmount();
    });
  });

  it("runs Ask action-native request loops directly from the answer actions", async () => {
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/threads/thread-3")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            thread: {
              id: "thread-3",
              title: "Founder summary",
              latestQuestionText: "Give me a quick status summary for Ember Finance.",
              latestIntentId: "named_founder_summary",
              latestStatus: "supported",
              latestConfidenceLabel: "high",
              latestMessageAt: "2026-09-20T12:00:00.000Z",
              messageCount: 2,
              saved: false,
              exportCount: 0,
              lastExportedAt: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
            },
            messages: [],
            latestAssistantMessage: {
              id: "message-3",
              role: "assistant",
              contentText: "Founder summary",
              questionText: "Give me a quick status summary for Ember Finance.",
              resolvedIntentId: "named_founder_summary",
              answerStatus: "supported",
              confidenceLabel: "high",
              confidenceScore: 0.88,
              scopeSummary: "Founder summary for Ember Finance",
              freshnessLabel: "Snapshot refreshed within the hour",
              freshnessGeneratedAt: "2026-09-20T12:00:00.000Z",
              latencyMs: 180,
              exportData: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
              answerPayload: {
                questionText: "Give me a quick status summary for Ember Finance.",
                intentId: "named_founder_summary",
                status: "supported",
                title: "Founder summary",
                scopeSummary: "Founder summary for Ember Finance",
                freshness: {
                  generatedAt: "2026-09-20T12:00:00.000Z",
                  label: "Snapshot refreshed within the hour",
                  warning: null,
                },
                confidence: {
                  label: "high",
                  score: 0.88,
                  rationale: "Grounded in the latest founder snapshot.",
                },
                blocks: [
                  { kind: "paragraph", text: "Ember Finance needs one more profile refresh before the next intro pass.", citationIds: [] },
                ],
                executionSteps: [],
                citations: [],
                artifacts: [],
                actions: [
                  {
                    id: "send-request",
                    label: "Send email + portal request",
                    invoke: {
                      kind: "send_request_loop",
                      requestTemplate: "profile_refresh",
                      channel: "email",
                      targetPortalIds: ["portal-ember"],
                      questionText: "Give me a quick status summary for Ember Finance.",
                      scopeLabel: "Ember Finance",
                    },
                    confirmMessage: "Send the request now?",
                    pendingLabel: "Sending email + portal request...",
                    successLabel: "Queued email + portal request",
                    tone: "primary",
                  },
                ],
                generation: {
                  mode: "deterministic",
                  provider: null,
                  model: null,
                  auditId: null,
                },
                exportData: null,
              },
            },
          }),
        });
      }

      if (href.includes("/api/accelerator/ask/actions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ok: true,
            message: "Queued email + portal profile refresh request for 1 founder.",
          }),
        });
      }

      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          id: "thread-3",
          title: "Founder summary",
          latestQuestionText: "Give me a quick status summary for Ember Finance.",
          latestIntentId: "named_founder_summary",
          latestStatus: "supported",
          latestConfidenceLabel: "high",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        }],
      }));
    });

    const threadButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Give me a quick status summary for Ember Finance.")
    ));
    expect(threadButton).toBeTruthy();

    await act(async () => {
      threadButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const actionButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Send email + portal request")
    ));
    expect(actionButton).toBeTruthy();

    await act(async () => {
      actionButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(confirmMock).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/ask/actions", expect.objectContaining({
      method: "POST",
    }));
    expect(container.textContent).toContain("Queued email + portal profile refresh request for 1 founder.");

    await act(async () => {
      root.unmount();
    });
  });

  it("copies draft intro text when Ask returns an executable intro draft action", async () => {
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: writeTextMock,
      },
    });

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/threads/thread-4")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            thread: {
              id: "thread-4",
              title: "Founder intro",
              latestQuestionText: "Who should Eden Brooks at Ember Finance meet next?",
              latestIntentId: "founder_intro_opportunities",
              latestStatus: "supported",
              latestConfidenceLabel: "high",
              latestMessageAt: "2026-09-20T12:00:00.000Z",
              messageCount: 2,
              saved: false,
              exportCount: 0,
              lastExportedAt: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
            },
            messages: [],
            latestAssistantMessage: {
              id: "message-4",
              role: "assistant",
              contentText: "Harbor Ops looks like the strongest intro candidate.",
              questionText: "Who should Eden Brooks at Ember Finance meet next?",
              resolvedIntentId: "founder_intro_opportunities",
              answerStatus: "supported",
              confidenceLabel: "high",
              confidenceScore: 0.9,
              scopeSummary: "Top intro pair",
              freshnessLabel: "Snapshot refreshed within the hour",
              freshnessGeneratedAt: "2026-09-20T12:00:00.000Z",
              latencyMs: 160,
              exportData: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
              answerPayload: {
                questionText: "Who should Eden Brooks at Ember Finance meet next?",
                intentId: "founder_intro_opportunities",
                status: "supported",
                title: "Founder intro",
                scopeSummary: "Top intro pair",
                freshness: {
                  generatedAt: "2026-09-20T12:00:00.000Z",
                  label: "Snapshot refreshed within the hour",
                  warning: null,
                },
                confidence: {
                  label: "high",
                  score: 0.9,
                  rationale: "Grounded in the live founder-matching graph.",
                },
                blocks: [
                  { kind: "paragraph", text: "Harbor Ops looks like the strongest intro candidate.", citationIds: [] },
                ],
                executionSteps: [],
                citations: [],
                artifacts: [],
                actions: [
                  {
                    id: "draft-intro",
                    label: "Draft intro",
                    invoke: {
                      kind: "draft_intro",
                      sourcePortalId: "portal-ember",
                      targetPortalId: "portal-harbor",
                      sourceLabel: "Ember Finance",
                      targetLabel: "Harbor Ops",
                      rationale: "Ember Finance and Harbor Ops show clear two-way value on pricing and enterprise pilots.",
                      questionText: "Who should Eden Brooks at Ember Finance meet next?",
                    },
                    confirmMessage: "Draft a founder intro between Ember Finance and Harbor Ops?",
                    pendingLabel: "Drafting intro...",
                    successLabel: "Copied intro draft",
                    tone: "primary",
                  },
                ],
                generation: {
                  mode: "deterministic",
                  provider: null,
                  model: null,
                  auditId: null,
                },
                exportData: null,
              },
            },
          }),
        });
      }

      if (href.includes("/api/accelerator/ask/actions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ok: true,
            message: "Copied intro draft for Ember Finance and Harbor Ops.",
            copyText: "Subject: Intro: Ember Finance <> Harbor Ops",
          }),
        });
      }

      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          id: "thread-4",
          title: "Founder intro",
          latestQuestionText: "Who should Eden Brooks at Ember Finance meet next?",
          latestIntentId: "founder_intro_opportunities",
          latestStatus: "supported",
          latestConfidenceLabel: "high",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        }],
      }));
    });

    const threadButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Who should Eden Brooks at Ember Finance meet next?")
    ));
    expect(threadButton).toBeTruthy();

    await act(async () => {
      threadButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const actionButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Draft intro")
    ));
    expect(actionButton).toBeTruthy();

    await act(async () => {
      actionButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(confirmMock).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/ask/actions", expect.objectContaining({
      method: "POST",
    }));
    expect(writeTextMock).toHaveBeenCalledWith("Subject: Intro: Ember Finance <> Harbor Ops");
    expect(container.textContent).toContain("Copied intro draft for Ember Finance and Harbor Ops.");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders live stream progress, then commits the final Ask answer on completion", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    const finalAnswer = buildAnswerPayload("agentic_reviewed");
    const finalDetail = buildThreadDetail(finalAnswer);
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: finalAnswer.questionText,
              threadId: null,
            },
          },
          {
            delayMs: 10,
            event: {
              type: "snapshot_loaded",
              founderCount: 12,
              mentorCount: 4,
              freshnessLabel: "Snapshot refreshed within the hour",
              generatedAt: "2026-09-20T12:00:00.000Z",
            },
          },
          {
            delayMs: 20,
            event: {
              type: "step_started",
              step: {
                id: "planner",
                specialist: "planner",
                label: "Planning the Ask run",
                detail: "openai:gpt-4o-mini",
                countLabel: "1 retrieval pass",
              },
            },
          },
          {
            delayMs: 40,
            event: {
              type: "answer_block",
              index: 0,
              block: finalAnswer.blocks[0],
            },
          },
          {
            delayMs: 70,
            event: {
              type: "step_completed",
              step: {
                id: "planner",
                specialist: "planner",
                label: "Planning the Ask run",
                detail: "openai:gpt-4o-mini",
                countLabel: "1 retrieval pass",
              },
            },
          },
          {
            delayMs: 90,
            event: {
              type: "actions",
              actions: finalAnswer.actions,
            },
          },
          {
            delayMs: 600,
            event: {
              type: "complete",
              detail: finalDetail,
              latencyMs: 220,
            },
          },
        ]));
      }
      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    const input = container.querySelector('input[placeholder*="Ask anything"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await act(async () => {
      if (input) {
        setInputValue(input, finalAnswer.questionText);
      }
    });

    await act(async () => {
      input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 30));
    });

    expect(container.textContent).toContain("Live run");
    expect(container.textContent).toContain("Loaded the current operator snapshot");

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 90));
    });

    expect(container.textContent).toContain("Planning the Ask run");
    expect(container.textContent).toContain("Northline");

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 560));
    });

    expect(container.textContent).not.toContain("Live run");
    expect(container.textContent).toContain("High confidence");
    expect(container.textContent).toContain("Open directory");

    await act(async () => {
      root.unmount();
    });
  });

  it("auto-submits a results-workspace handoff when the ask page loads", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    const finalAnswer = buildAnswerPayload("deterministic");
    const finalDetail = buildThreadDetail(finalAnswer);
    const handoffId = createAskDraftHandoff({
      prompt: finalAnswer.questionText,
      source: "results-workspace",
      storage: window.sessionStorage,
    });

    useSearchParamsMock.mockReturnValue(new URLSearchParams(`handoff=${handoffId}`));
    window.history.replaceState({}, "", `/bfn-uoft/dashboard/ask?handoff=${handoffId}`);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: finalAnswer.questionText,
              threadId: null,
            },
          },
          {
            delayMs: 10,
            event: {
              type: "snapshot_loaded",
              founderCount: 12,
              mentorCount: 4,
              freshnessLabel: "Snapshot refreshed within the hour",
              generatedAt: "2026-09-20T12:00:00.000Z",
            },
          },
          {
            delayMs: 25,
            event: {
              type: "complete",
              detail: finalDetail,
              latencyMs: 220,
            },
          },
        ]));
      }
      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 700));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/ask/query/stream",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          tenantSlug: "bfn-uoft",
          questionText: finalAnswer.questionText,
          threadId: null,
        }),
      }),
    );
    expect(container.textContent).toContain("Open directory");
    expect(window.sessionStorage.length).toBe(0);
    expect(window.location.search).toBe("?thread=thread-live");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps the handoff prompt when the first auto-submit attempts fail", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    const handoffId = createAskDraftHandoff({
      prompt: "Which founders need support next?",
      source: "results-workspace",
      storage: window.sessionStorage,
    });

    useSearchParamsMock.mockReturnValue(new URLSearchParams(`handoff=${handoffId}`));
    window.history.replaceState({}, "", `/bfn-uoft/dashboard/ask?handoff=${handoffId}`);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: "Which founders need support next?",
              threadId: null,
            },
          },
          {
            delayMs: 10,
            event: {
              type: "error",
              message: "Ask stream failed.",
            },
          },
        ]));
      }
      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 700));
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(window.sessionStorage.length).toBe(1);
    expect(window.location.search).toBe(`?handoff=${handoffId}`);
    expect(container.textContent).toContain("Ask stream failed.");

    await act(async () => {
      root.unmount();
    });
  });

  it("loads a thread from the explicit expand query param", async () => {
    const finalAnswer = buildAnswerPayload("agentic_reviewed");
    const finalDetail = buildThreadDetail(finalAnswer);

    useSearchParamsMock.mockReturnValue(new URLSearchParams("thread=thread-live"));
    window.history.replaceState({}, "", "/bfn-uoft/dashboard/ask?thread=thread-live");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => finalDetail,
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 30));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/ask/threads/thread-live?tenantSlug=bfn-uoft",
      expect.objectContaining({
        method: "GET",
      }),
    );
    expect(container.textContent).toContain("Open directory");
    expect(window.location.search).toBe("?thread=thread-live");

    await act(async () => {
      root.unmount();
    });
  });

  it("retries a transient thread load failure for the same deep link", async () => {
    const finalAnswer = buildAnswerPayload("agentic_reviewed");
    const finalDetail = buildThreadDetail(finalAnswer);

    useSearchParamsMock.mockReturnValue(new URLSearchParams("thread=thread-live"));
    window.history.replaceState({}, "", "/bfn-uoft/dashboard/ask?thread=thread-live");

    let callCount = 0;
    const fetchMock = vi.fn().mockImplementation(() => {
      callCount += 1;
      if (callCount === 1) {
        return Promise.resolve({
          ok: false,
          json: async () => ({ error: "Temporary outage" }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => finalDetail,
      });
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain("Open directory");
    expect(window.location.search).toBe("?thread=thread-live");

    await act(async () => {
      root.unmount();
    });
  });

  it("syncs the URL when a thread is opened from Ask history", async () => {
    const finalAnswer = buildAnswerPayload("agentic_reviewed");
    const finalDetail = buildThreadDetail(finalAnswer);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => finalDetail,
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          ...finalDetail.thread,
          latestStatus: "warning",
        }],
      }));
    });

    const historyButton = Array.from(container.querySelectorAll("button")).find((element) => (
      element.textContent?.includes(finalDetail.thread.latestQuestionText ?? "")
    ));
    expect(historyButton).toBeTruthy();

    await act(async () => {
      historyButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 30));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/ask/threads/thread-live?tenantSlug=bfn-uoft",
      expect.objectContaining({
        method: "GET",
      }),
    );
    expect(window.location.search).toBe("?thread=thread-live");

    await act(async () => {
      root.unmount();
    });
  });

  it("surfaces a mid-stream Ask error without persisting partial output", async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: "Which founders need support next?",
              threadId: null,
            },
          },
          {
            delayMs: 10,
            event: {
              type: "snapshot_loaded",
              founderCount: 12,
              mentorCount: 4,
              freshnessLabel: "Snapshot refreshed within the hour",
              generatedAt: "2026-09-20T12:00:00.000Z",
            },
          },
          {
            delayMs: 25,
            event: {
              type: "error",
              message: "Ask stream failed.",
            },
          },
        ]));
      }
      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [],
      }));
    });

    const input = container.querySelector('input[placeholder*="Ask anything"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await act(async () => {
      if (input) {
        setInputValue(input, "Which founders need support next?");
      }
      input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    });

    expect(container.textContent).toContain("Ask stream failed.");
    expect(container.textContent).toContain("What would you like to know?");

    await act(async () => {
      root.unmount();
    });
  });

  it("deletes an Ask thread and resets the active view", async () => {
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/threads/thread-delete") && init?.method === "GET") {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            thread: {
              id: "thread-delete",
              title: "Founder support overview",
              latestQuestionText: "Which founders need support next?",
              latestIntentId: "stale_founders",
              latestStatus: "warning",
              latestConfidenceLabel: "high",
              latestMessageAt: "2026-09-20T12:00:00.000Z",
              messageCount: 2,
              saved: false,
              exportCount: 0,
              lastExportedAt: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
            },
            messages: [],
            latestAssistantMessage: {
              id: "message-delete",
              role: "assistant",
              contentText: "Northline Carbon Labs needs help with mentor follow-up.",
              questionText: "Which founders need support next?",
              resolvedIntentId: "stale_founders",
              answerStatus: "warning",
              confidenceLabel: "high",
              confidenceScore: 0.88,
              scopeSummary: "Across the current operator snapshot",
              freshnessLabel: "Snapshot refreshed within the hour",
              freshnessGeneratedAt: "2026-09-20T12:00:00.000Z",
              latencyMs: 180,
              exportData: null,
              createdAt: "2026-09-20T12:00:00.000Z",
              updatedAt: "2026-09-20T12:00:00.000Z",
              answerPayload: buildAnswerPayload("agentic_reviewed"),
            },
          }),
        });
      }

      if (href.includes("/api/accelerator/ask/threads/thread-delete") && init?.method === "DELETE") {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            ok: true,
            threadId: "thread-delete",
          }),
        });
      }

      throw new Error(`Unexpected fetch call: ${href}`);
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorAskPage, {
        tenantName: "BFN Incubator UofT",
        tenantSlug: "bfn-uoft",
        initialThreads: [{
          id: "thread-delete",
          title: "Founder support overview",
          latestQuestionText: "Which founders need support next?",
          latestIntentId: "stale_founders",
          latestStatus: "warning",
          latestConfidenceLabel: "high",
          latestMessageAt: "2026-09-20T12:00:00.000Z",
          messageCount: 2,
          saved: false,
          exportCount: 0,
          lastExportedAt: null,
          createdAt: "2026-09-20T12:00:00.000Z",
          updatedAt: "2026-09-20T12:00:00.000Z",
        }],
      }));
    });

    const threadButton = Array.from(container.querySelectorAll("button")).find((element) => (
      (element.textContent ?? "").includes("Which founders need support next?")
    ));
    expect(threadButton).toBeTruthy();

    await act(async () => {
      threadButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(container.textContent).toContain("Reviewed agent");

    const deleteButton = container.querySelector('button[aria-label="Delete thread"]');
    expect(deleteButton).toBeTruthy();

    await act(async () => {
      deleteButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(confirmMock).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/ask/threads/thread-delete?tenantSlug=bfn-uoft",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(container.textContent).toContain("What would you like to know?");
    expect(container.textContent).not.toContain("Which founders need support next?");

    await act(async () => {
      root.unmount();
    });
  });
});
