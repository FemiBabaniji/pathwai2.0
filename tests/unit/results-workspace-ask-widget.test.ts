// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultsWorkspaceAskWidget } from "@/components/dashboard/accelerator/results/ResultsWorkspaceAskWidget";

const { useRouterMock } = vi.hoisted(() => ({
  useRouterMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: useRouterMock,
}));

function buildAnswerPayload() {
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
      mode: "agentic_reviewed" as const,
      provider: "openai",
      model: "gpt-4.1",
      auditId: "audit-1",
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

describe("results workspace ask widget", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    useRouterMock.mockReturnValue({
      push: vi.fn(),
      replace: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("keeps Ask inline on submit and only navigates when expand is clicked", async () => {
    const answerPayload = buildAnswerPayload();
    const threadDetail = buildThreadDetail(answerPayload);
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
    };
    useRouterMock.mockReturnValue(router);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: answerPayload.questionText,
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
            delayMs: 35,
            event: {
              type: "answer_block",
              block: answerPayload.blocks[0],
              index: 0,
            },
          },
          {
            delayMs: 55,
            event: {
              type: "complete",
              detail: threadDetail,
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
      root.render(createElement(ResultsWorkspaceAskWidget, {
        askHref: "/bfn-uoft/dashboard/ask",
        founderCount: 48,
        railCollapsed: true,
        submissionCount: 1,
        suggestedPrompts: ["Which founders need support next?"],
        tenantSlug: "bfn-uoft",
        toastMessage: null,
      }));
    });

    const openButton = Array.from(container.querySelectorAll("button")).find((element) => element.textContent?.includes("Ask"));
    expect(openButton).toBeTruthy();

    await act(async () => {
      openButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const input = container.querySelector('input[placeholder*="Ask about any founder"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await act(async () => {
      if (input) {
        setInputValue(input, answerPayload.questionText);
      }
    });

    await act(async () => {
      input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 20));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accelerator/ask/query/stream",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          tenantSlug: "bfn-uoft",
          questionText: answerPayload.questionText,
          threadId: null,
        }),
      }),
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(container.textContent ?? "").toMatch(/Live run|High confidence/);

    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 120));
    });

    expect(router.push).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Northline Carbon Labs needs help with mentor follow-up.");
    expect(container.textContent).toContain("Open directory");
    expect(container.textContent).toContain("Answers stay in this floating bar unless you expand.");

    const expandButton = Array.from(container.querySelectorAll("button")).find((element) => element.textContent?.includes("Expand"));
    expect(expandButton).toBeTruthy();

    await act(async () => {
      expandButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(router.push).toHaveBeenCalledWith("/bfn-uoft/dashboard/ask?thread=thread-live");

    await act(async () => {
      root.unmount();
    });
  });

  it("returns from a submitted inline answer back to the chat prompts", async () => {
    const answerPayload = buildAnswerPayload();
    const threadDetail = buildThreadDetail(answerPayload);
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const href = String(input);
      if (href.includes("/api/accelerator/ask/query/stream")) {
        return Promise.resolve(buildStreamResponse([
          {
            delayMs: 0,
            event: {
              type: "start",
              questionText: answerPayload.questionText,
              threadId: null,
            },
          },
          {
            delayMs: 5,
            event: {
              type: "complete",
              detail: threadDetail,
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
      root.render(createElement(ResultsWorkspaceAskWidget, {
        askHref: "/bfn-uoft/dashboard/ask",
        founderCount: 48,
        railCollapsed: true,
        submissionCount: 1,
        suggestedPrompts: ["Which founders need support next?"],
        tenantSlug: "bfn-uoft",
        toastMessage: null,
      }));
    });

    const openButton = Array.from(container.querySelectorAll("button")).find((element) => element.textContent?.includes("Ask"));
    expect(openButton).toBeTruthy();

    await act(async () => {
      openButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const input = container.querySelector('input[placeholder*="Ask about any founder"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await act(async () => {
      if (input) {
        setInputValue(input, answerPayload.questionText);
      }
    });

    await act(async () => {
      input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 40));
    });

    expect(container.textContent).toContain("Northline Carbon Labs needs help with mentor follow-up.");
    const backButton = container.querySelector('button[aria-label="Back to chats"]');
    expect(backButton).toBeTruthy();

    await act(async () => {
      backButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(container.textContent).not.toContain("Northline Carbon Labs needs help with mentor follow-up.");
    expect(container.textContent).toContain("Suggested");
    expect(container.textContent).toContain("Which founders need support next?");
    expect(container.querySelector('input[placeholder*="Ask about any founder"]')).toBeTruthy();

    await act(async () => {
      root.unmount();
    });
  });

  it("aborts the inline stream before expanding into the full Ask page", async () => {
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
    };
    useRouterMock.mockReturnValue(router);

    let capturedSignal: AbortSignal | null = null;
    const fetchMock = vi.fn().mockImplementation((_input: RequestInfo | URL, init?: RequestInit) => {
      capturedSignal = init?.signal ?? null;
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
          delayMs: 20,
          event: {
            type: "snapshot_loaded",
            founderCount: 12,
            mentorCount: 4,
            freshnessLabel: "Snapshot refreshed within the hour",
            generatedAt: "2026-09-20T12:00:00.000Z",
          },
        },
        {
          delayMs: 500,
          event: {
            type: "complete",
            detail: buildThreadDetail(buildAnswerPayload()),
            latencyMs: 220,
          },
        },
      ]));
    });

    vi.stubGlobal("fetch", fetchMock);

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ResultsWorkspaceAskWidget, {
        askHref: "/bfn-uoft/dashboard/ask",
        founderCount: 48,
        railCollapsed: true,
        submissionCount: 1,
        suggestedPrompts: ["Which founders need support next?"],
        tenantSlug: "bfn-uoft",
        toastMessage: null,
      }));
    });

    const openButton = Array.from(container.querySelectorAll("button")).find((element) => element.textContent?.includes("Ask"));
    expect(openButton).toBeTruthy();

    await act(async () => {
      openButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    const input = container.querySelector('input[placeholder*="Ask about any founder"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await act(async () => {
      if (input) {
        setInputValue(input, "Which founders need support next?");
      }
    });

    await act(async () => {
      input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 35));
    });

    const expandButton = Array.from(container.querySelectorAll("button")).find((element) => element.textContent?.includes("Expand"));
    expect(expandButton).toBeTruthy();

    await act(async () => {
      expandButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });

    expect(Boolean(capturedSignal && capturedSignal.aborted)).toBe(true);
    expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/bfn-uoft\/dashboard\/ask\?handoff=/));

    await act(async () => {
      root.unmount();
    });
  });
});
