// @vitest-environment jsdom

import * as React from "react";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultsRequestUpdateDrawer } from "@/components/dashboard/accelerator/results/ResultsRequestUpdateDrawer";
import { ResultsRequestUpdateDropdown } from "@/components/dashboard/accelerator/results/ResultsRequestUpdateDropdown";
import { buildResultsRequestOptions } from "@/components/dashboard/accelerator/results/results-request-update-ui";
import { useResultsRequestUpdate } from "@/components/dashboard/accelerator/results/useResultsRequestUpdate";
import type { ResultRow } from "@/components/dashboard/accelerator/results/results-workspace-model";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import { createAcceleratorNotificationBlockDraft } from "@/lib/accelerator/notifications/notification-block-primitives";

const { deliverAcceleratorNotificationBlock } = vi.hoisted(() => ({
  deliverAcceleratorNotificationBlock: vi.fn(),
}));

function PortalSelectTriggerMock({
  children,
}: {
  children?: React.ReactNode;
}) {
  return createElement(React.Fragment, {}, children);
}

function PortalSelectContentMock({
  children,
}: {
  children?: React.ReactNode;
}) {
  return createElement(React.Fragment, {}, children);
}

function PortalSelectItemMock({
  children,
}: {
  children?: React.ReactNode;
}) {
  return createElement(React.Fragment, {}, children);
}

vi.mock("@/lib/accelerator/notifications/notification-block-delivery", () => ({
  deliverAcceleratorNotificationBlock,
}));

vi.mock("@/components/portal-system/PortalDropdownPrimitives", () => ({
  PortalSelect: ({ children, onValueChange, value }: Record<string, unknown>) => {
    const childArray = React.Children.toArray(children);
    const trigger = childArray.find((child) => React.isValidElement(child) && child.type === PortalSelectTriggerMock);
    const content = childArray.find((child) => React.isValidElement(child) && child.type === PortalSelectContentMock);
    const options = React.isValidElement(content) ? React.Children.toArray(content.props.children) : [];
    const ariaLabel = React.isValidElement(trigger) && typeof trigger.props["aria-label"] === "string"
      ? trigger.props["aria-label"]
      : "Select";
    return createElement(
      "label",
      {},
      createElement(
        "select",
        {
          "aria-label": ariaLabel,
          onChange: (event: Event) => onValueChange?.((event.target as HTMLSelectElement).value),
          value,
        },
        options.map((option) => (
          React.isValidElement(option)
            ? createElement("option", { key: option.props.value, value: option.props.value }, option.props.children as React.ReactNode)
            : null
        )),
      ),
    );
  },
  PortalSelectContent: PortalSelectContentMock,
  PortalSelectItem: PortalSelectItemMock,
  PortalSelectTrigger: PortalSelectTriggerMock,
  PortalDropdownTrigger: ({ children, icon, trailing, ...props }: Record<string, unknown>) => (
    createElement(
      "button",
      props,
      icon as React.ReactNode,
      children as React.ReactNode,
      trailing as React.ReactNode,
    )
  ),
}));

vi.mock("@/components/dashboard/accelerator/questionnaires/QuestionnairePrimitiveSurface", () => ({
  QuestionnairePrimitiveSurface: ({ children }: { children: React.ReactNode }) => createElement("div", {}, children),
}));

vi.mock("@/components/ui/portal-stack-dropdown", () => ({
  PortalStackDropdown: ({ initial, onOpenChange, open, trigger, views }: Record<string, unknown>) => {
    const [viewId] = React.useState(initial as string);
    const handleOpenChange = onOpenChange as ((nextOpen: boolean) => void) | undefined;
    const triggerNode = React.isValidElement(trigger)
      ? React.cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, {
        onClick: () => handleOpenChange?.(!(open as boolean)),
      })
      : trigger;
    const activeView = (views as Record<string, { render: (context: Record<string, unknown>) => React.ReactNode }>)[viewId];
    return createElement("div", {}, triggerNode as React.ReactNode, open ? activeView.render({
      close: () => handleOpenChange?.(false),
      isActive: true,
      pop: vi.fn(),
      push: vi.fn(),
      reset: vi.fn(),
    }) as React.ReactNode : null);
  },
  PortalStackOption: ({ description, label, onClick }: Record<string, unknown>) => (
    createElement("button", { onClick, type: "button" }, label as React.ReactNode, " ", description as React.ReactNode)
  ),
}));

function buildMatch(overrides: Partial<AcceleratorNetworkDirectoryMatch["profile"]> & {
  founderName: string;
  id: string;
  slug: string;
  startupName: string;
}): AcceleratorNetworkDirectoryMatch {
  const {
    founderName,
    id,
    slug,
    startupName,
    ...rest
  } = overrides;

  return {
    profile: {
      id,
      slug,
      founderName,
      founderRole: "Founder",
      founderLocation: "Toronto",
      founderBio: "Founder profile",
      startupName,
      headline: "Company headline",
      stage: "MVP",
      industries: ["Health Tech"],
      cohort: "BFN 2026",
      openTo: ["Peer Mentorship"],
      supportAreas: ["Fundraising"],
      mentorExpertise: [],
      expertiseOffered: ["Product Strategy"],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      goals: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      updatedAt: "2026-05-04T12:00:00.000Z",
      publishedAt: "2026-05-04T12:00:00.000Z",
      ...rest,
    },
    score: 0.92,
    reasons: ["Strong shared context"],
    relationshipSummary: "Strong shared context",
    matchedSignals: [],
    inferenceMode: "rules",
    inferenceProvider: null,
    confidence: null,
    inferenceModel: null,
  };
}

async function click(element: Element | null | undefined) {
  if (!element) throw new Error("Expected clickable element.");
  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

async function changeFieldValue(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null | undefined,
  value: string,
) {
  if (!element) throw new Error("Expected editable field.");
  await act(async () => {
    const descriptor = Object.getOwnPropertyDescriptor(element.constructor.prototype, "value");
    descriptor?.set?.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function pressEnter(
  element: HTMLInputElement | HTMLTextAreaElement | null | undefined,
) {
  if (!element) throw new Error("Expected field to submit.");
  await act(async () => {
    element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }));
  });
}

describe("results request update UI", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    document.body.innerHTML = "";
    deliverAcceleratorNotificationBlock.mockReset();
    vi.clearAllMocks();
  });

  it("builds the three questionnaire-backed request block options", () => {
    const options = buildResultsRequestOptions();
    const documentBlock = options[1]?.previewBlock;
    if (!documentBlock || documentBlock.kind !== "upload") {
      throw new Error("Expected document request option to use an upload block.");
    }

    expect(options.map((option) => option.type)).toEqual(["question", "image", "request"]);
    expect(options.map((option) => option.previewBlock.kind)).toEqual(["question", "upload", "request"]);
    expect(documentBlock.acceptedFileTypes).toEqual([
      "pdf",
      "doc",
      "docx",
      "ppt",
      "pptx",
      "xls",
      "xlsx",
      "csv",
    ]);
  });

  it("opens the dropdown with request types first and returns the selected ingestion model", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onSelectRequest = vi.fn();

    await act(async () => {
      root.render(createElement(ResultsRequestUpdateDropdown, {
        onSelectRequest,
        options: buildResultsRequestOptions(),
      }));
    });

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Request update")
    )));

    expect(container.textContent).toContain("Question");
    expect(container.textContent).toContain("Document");
    expect(container.textContent).toContain("Request");

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Document")
    )));

    expect(onSelectRequest).toHaveBeenCalledWith(expect.objectContaining({
      label: "Document",
      type: "image",
    }));

    await act(async () => {
      root.unmount();
    });
  });

  it("renders the shared request drawer and sends selected founders in visible order", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onSend = vi.fn();

    await act(async () => {
      root.render(createElement(ResultsRequestUpdateDrawer, {
        activeRequest: buildResultsRequestOptions()[2],
        candidates: [
          { id: "portal-1", label: "Naomi Clarke", meta: "Sora Health", orderKey: "1:portal-1" },
          { id: "portal-2", label: "Nadia Cho", meta: "Northline Carbon", orderKey: "2:portal-2" },
        ],
        draft: createAcceleratorNotificationBlockDraft("request"),
        open: true,
        selectedIds: new Set(["portal-2", "portal-1"]),
        sending: false,
        onClose: vi.fn(),
        onDraftChange: vi.fn(),
        onSelectedIdsChange: vi.fn(),
        onSend,
      }));
    });

    expect(container.textContent).toContain("2 selected");
    expect(container.textContent).toContain("Request");
    expect(readFieldValue(container, "Member-facing request title")).toBe("Request");
    expect(readFieldValue(container, "Requested response field")).toBe("Request detail");
    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Send request")
    )));

    expect(onSend).toHaveBeenCalledWith(["portal-1", "portal-2"]);

    await act(async () => {
      root.unmount();
    });
  });

  it("focuses the primary editor when the operator clicks the question block shell", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(ResultsRequestUpdateDrawer, {
        activeRequest: buildResultsRequestOptions()[0],
        candidates: [
          { id: "portal-1", label: "Naomi Clarke", meta: "Sora Health", orderKey: "1:portal-1" },
        ],
        draft: createAcceleratorNotificationBlockDraft("question"),
        open: true,
        selectedIds: new Set(["portal-1"]),
        sending: false,
        onClose: vi.fn(),
        onDraftChange: vi.fn(),
        onSelectedIdsChange: vi.fn(),
        onSend: vi.fn(),
      }));
    });

    const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>('[aria-label="Member-facing question"]');
    const block = container.querySelector(".block");
    if (!field || !block) {
      throw new Error("Expected question drawer editor to render.");
    }

    field.blur();
    await click(block);

    expect(document.activeElement).toBe(field);

    await act(async () => {
      root.unmount();
    });
  });

  it("lets the operator switch a question block to multiple choice and edit its options", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    function Harness() {
      const [draft, setDraft] = React.useState(createAcceleratorNotificationBlockDraft("question"));
      return createElement(ResultsRequestUpdateDrawer, {
        activeRequest: buildResultsRequestOptions()[0],
        candidates: [
          { id: "portal-1", label: "Naomi Clarke", meta: "Sora Health", orderKey: "1:portal-1" },
        ],
        draft,
        open: true,
        selectedIds: new Set(["portal-1"]),
        sending: false,
        onClose: vi.fn(),
        onDraftChange: setDraft,
        onSelectedIdsChange: vi.fn(),
        onSend: vi.fn(),
      });
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    await changeFieldValue(
      container.querySelector<HTMLSelectElement>('[aria-label="Type"]'),
      "multi",
    );

    expect(container.textContent).toContain("Options");
    expect(container.textContent).toContain("Option 1");
    expect(container.textContent).toContain("Option 2");

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.trim() === "Option 1"
    )));
    await changeFieldValue(
      container.querySelector<HTMLInputElement>('[aria-label="Option label"]'),
      "Revenue growth",
    );
    await pressEnter(container.querySelector<HTMLInputElement>('[aria-label="Option label"]'));

    expect(container.textContent).toContain("Revenue growth");

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Add option")
    )));
    await changeFieldValue(
      container.querySelector<HTMLInputElement>('[aria-label="Option label"]'),
      "Hiring",
    );
    await pressEnter(container.querySelector<HTMLInputElement>('[aria-label="Option label"]'));

    expect(container.textContent).toContain("Hiring");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps the selected answer type while the operator edits the question and options", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    function Harness() {
      const [draft, setDraft] = React.useState(createAcceleratorNotificationBlockDraft("question"));
      return createElement(ResultsRequestUpdateDrawer, {
        activeRequest: buildResultsRequestOptions()[0],
        candidates: [
          { id: "portal-1", label: "Naomi Clarke", meta: "Sora Health", orderKey: "1:portal-1" },
        ],
        draft,
        open: true,
        selectedIds: new Set(["portal-1"]),
        sending: false,
        onClose: vi.fn(),
        onDraftChange: setDraft,
        onSelectedIdsChange: vi.fn(),
        onSend: vi.fn(),
      });
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    const answerTypeSelect = container.querySelector<HTMLSelectElement>('[aria-label="Type"]');
    await changeFieldValue(answerTypeSelect, "select");
    expect(answerTypeSelect?.value).toBe("select");

    await changeFieldValue(
      container.querySelector<HTMLTextAreaElement>('[aria-label="Member-facing question"]'),
      "Which milestone matters most right now?",
    );

    expect(answerTypeSelect?.value).toBe("select");

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.trim() === "Option 1"
    )));
    await changeFieldValue(
      container.querySelector<HTMLInputElement>('[aria-label="Option label"]'),
      "Yes",
    );
    await pressEnter(container.querySelector<HTMLInputElement>('[aria-label="Option label"]'));

    await click(Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.trim() === "Option 2"
    )));
    await changeFieldValue(
      container.querySelector<HTMLInputElement>('[aria-label="Option label"]'),
      "No",
    );
    await pressEnter(container.querySelector<HTMLInputElement>('[aria-label="Option label"]'));

    expect(container.textContent).toContain("Yes");
    expect(container.textContent).toContain("No");
    expect(answerTypeSelect?.value).toBe("select");
    expect(container.textContent).toContain("Founders pick one option from the list.");

    await act(async () => {
      root.unmount();
    });
  });

  it("seeds selection from the active result founder and delivers a singular notification block", async () => {
    deliverAcceleratorNotificationBlock.mockResolvedValue({ route: "portal_request", slug: "results-single-block-question" });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onShowToast = vi.fn();
    const directoryMatches = [buildMatch({
      founderName: "Naomi Clarke",
      id: "portal-1",
      slug: "sora-health",
      startupName: "Sora Health",
    })];
    const resultRows: ResultRow[] = [{
      founderName: "Naomi Clarke",
      founderSubline: "Founder · Sora Health",
      formDate: "2026-05-04T12:00:00.000Z",
      formTitle: "Monthly update",
      id: "result-1",
      latestAt: "2026-05-04T12:00:00.000Z",
      openHref: null,
      portalId: "portal-1",
      startupName: "Sora Health",
      status: "complete",
      statusDetail: "Ready",
      summary: "Fresh traction data",
      summaryAccent: false,
    }];

    function Harness() {
      const state = useResultsRequestUpdate({
        activeSelectedDirectoryId: null,
        activeSelectedResultId: "result-1",
        activeView: "results",
        directoryMatches,
        onShowToast,
        resultRows,
        tenantSlug: "bfn-uoft",
      });

      return createElement("div", {}, [
        createElement("button", {
          key: "open",
          onClick: () => state.handleRequestSelect(state.options[0]!),
          type: "button",
        }, "Open"),
        createElement("div", { key: "count" }, `${state.selectedIds.size} selected`),
        createElement("button", {
          key: "send",
          onClick: () => state.handleSendRequest(Array.from(state.selectedIds)),
          type: "button",
        }, "Send"),
      ]);
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    await click(Array.from(container.querySelectorAll("button")).find((button) => button.textContent === "Open"));
    expect(container.textContent).toContain("1 selected");

    await click(Array.from(container.querySelectorAll("button")).find((button) => button.textContent === "Send"));

    expect(deliverAcceleratorNotificationBlock).toHaveBeenCalledWith({
      draft: expect.objectContaining({
        type: "question",
        block: expect.objectContaining({
          id: "question_block",
          kind: "question",
          metadata: {
            questionType: "question",
            answerType: "text",
          },
        }),
      }),
      sourceReference: "results_notification_block:question",
      targetPortalIds: ["portal-1"],
      tenantSlug: "bfn-uoft",
    });
    expect(onShowToast).toHaveBeenCalledWith("Question sent to 1 founder");

    await act(async () => {
      root.unmount();
    });
  });
});

function readFieldValue(container: HTMLElement, ariaLabel: string) {
  const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${ariaLabel}"]`);
  if (!field) throw new Error(`Expected field "${ariaLabel}" to exist.`);
  return field.value;
}
