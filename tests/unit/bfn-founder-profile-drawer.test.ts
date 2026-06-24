// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  saveWidgetMock,
  useFounderPortalEditingMock,
} = vi.hoisted(() => ({
  saveWidgetMock: vi.fn(),
  useFounderPortalEditingMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

import { BfnFounderProfileReferenceSurface } from "@/components/accelerator/shell/BfnFounderProfileReferenceSurface";
import {
  buildBfnPortfolioRenderModel,
  type BfnPortfolioWidgetRenderEntry,
} from "@/lib/accelerator/portfolio";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";

vi.mock("@/components/accelerator/shell/DiscordAgentDropdown", () => ({
  DiscordAgentDropdown: ({ triggerLabel }: { triggerLabel?: string }) => (
    createElement("button", { type: "button" }, triggerLabel ?? "Discord")
  ),
}));

vi.mock("@/components/accelerator/shell/BfnFounderContentControl", () => ({
  BfnFounderContentControl: () => createElement("button", { type: "button" }, "Requests"),
}));

function findWidget<T extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  id: T,
) {
  return widgets.find((widget): widget is Extract<BfnPortfolioWidgetRenderEntry, { id: T }> => widget.id === id) ?? null;
}

function buildSurfaceProps(args?: {
  clearDocuments?: boolean;
  founderBio?: string;
}) {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = buildBfnSamplePortalDataPack();
  if (args?.clearDocuments) {
    dataPack.documents.deck = null;
    dataPack.documents.resources = [];
  }
  if (typeof args?.founderBio === "string") {
    dataPack.founder.bio = args.founderBio;
  }
  const presentation = buildBfnSamplePortalPresentation(template, dataPack);
  const model = buildBfnPortfolioRenderModel({
    dataPack,
    presentation,
    latestChanges: ["Founder updated Venture summary."],
  });

  return {
    dataPack,
    firstGoalLabel: dataPack.program.goals[0] ?? "",
    props: {
      assistantOpen: false,
      canOpenAssistant: true,
      contact: findWidget(model.widgets, "contact"),
      dataPack,
      directoryHref: "/directory",
      documents: findWidget(model.widgets, "documents"),
      founderIdentity: findWidget(model.widgets, "founder_identity"),
      founderSnapshot: findWidget(model.widgets, "founder_snapshot"),
      latestActivity: findWidget(model.widgets, "latest_activity"),
      metricStrip: findWidget(model.widgets, "metric_strip"),
      onAssistantToggle: vi.fn(),
      onOpenDocumentsWorkspace: vi.fn(),
      onOpenFounderWorkspace: vi.fn(),
      onOpenVentureWorkspace: vi.fn(),
      openTo: findWidget(model.widgets, "open_to"),
      presentation,
      programGoals: findWidget(model.widgets, "program_goals"),
      ventureSummary: findWidget(model.widgets, "venture_summary"),
    },
  };
}

function findDrawerButtonByText(container: HTMLElement, text: string) {
  return Array.from(container.querySelectorAll("aside button")).find((button) => (
    button.textContent?.includes(text)
  )) as HTMLButtonElement | undefined;
}

function buildEditingContextMock(overrides?: Record<string, unknown>) {
  return {
    loading: false,
    available: true,
    canEdit: false,
    reason: null,
    profile: null,
    latestChanges: [],
    activeWidgetId: null,
    savingWidgetId: null,
    aiPending: false,
    uploadProgress: null,
    statusMessage: null,
    pendingContextSubmission: null,
    pendingProposal: null,
    discordAgentConfig: {},
    draftDiscordAgentConfig: {},
    publishedDiscordAgentConfig: {},
    discordAgentConfigDirty: false,
    discordAgentSavePending: false,
    discordAgentPublishPending: false,
    discordLinkPending: false,
    discordAgentPersistenceScope: "session",
    discordAgentLastSavedAt: null,
    discordAgentLastPublishedAt: null,
    requestInbox: [],
    questionnaireSubmissionLog: [],
    changeTimeline: [],
    connection: null,
    tenantRolloutState: null,
    publishStatusMessage: () => undefined,
    isFeatureEnabled: () => false,
    getExperimentVariant: () => null,
    openWidgetEditor: () => undefined,
    closeWidgetEditor: () => undefined,
    isEditingWidget: () => false,
    saveWidget: saveWidgetMock,
    previewContextNote: async () => null,
    finalizeContextNote: async () => null,
    applyAiNote: async () => null,
    submitContext: async () => null,
    submitQuestionnaire: async () => null,
    markRequestOpened: async () => undefined,
    saveQuestionnaireDraft: async () => null,
    uploadContextDocument: async () => null,
    processSavedDocuments: async () => null,
    deleteSavedDocument: async () => null,
    linkDiscordAccount: () => undefined,
    unlinkDiscordAccount: async () => undefined,
    updateDiscordAgentConfigDraft: () => undefined,
    saveDiscordAgentConfigDraft: async () => undefined,
    publishDiscordAgentConfig: async () => undefined,
    resetDiscordAgentConfigDraft: () => undefined,
    reviewProposal: async () => null,
    clearPendingProposal: () => undefined,
    ...overrides,
  };
}

async function click(element: Element | null | undefined) {
  if (!element) {
    throw new Error("Expected clickable element.");
  }

  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function setTextControlValue(
  element: HTMLInputElement | HTMLTextAreaElement | null | undefined,
  nextValue: string,
) {
  if (!element) {
    throw new Error("Expected text control.");
  }

  await act(async () => {
    const prototype = element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const valueSetter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    valueSetter?.call(element, nextValue);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("BFN founder profile reference surface", () => {
  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    saveWidgetMock.mockResolvedValue(undefined);
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock());
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("routes documents and venture entry actions to their workspace callbacks", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Venture"]'));
    expect(props.onOpenVentureWorkspace).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain("Venture brief");

    await click(container.querySelector('button[aria-label="Open Documents"]'));
    expect(props.onOpenDocumentsWorkspace).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain("Public materials shared with the BFN network.");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps the documents card visible with an empty-state CTA when no documents are published", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps({ clearDocuments: true });

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    expect(container.textContent).toContain("No documents shared yet.");
    expect(container.textContent).toContain("Open documents");

    await click(container.querySelector('button[aria-label="Open Documents"]'));
    expect(props.onOpenDocumentsWorkspace).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps document adding out of the profile surface even for admins", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    expect(container.textContent).not.toContain("Add documents");
    expect(container.querySelector('button[aria-label="Open Documents"]')).toBeTruthy();

    await click(container.querySelector('button[aria-label="Open Documents"]'));
    expect(props.onOpenDocumentsWorkspace).toHaveBeenCalledTimes(1);

    await act(async () => {
      root.unmount();
    });
  });

  it("supports nested drawer drilling and closes with back, Escape, and scrim", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props, firstGoalLabel } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Program goals"]'));
    expect(container.textContent).toContain("Cohort milestones for the next phase.");

    await click(findDrawerButtonByText(container, firstGoalLabel));
    expect(container.textContent).toContain("Next target");

    await click(container.querySelector('button[aria-label="Back one level"]'));
    expect(container.textContent).not.toContain("Next target");
    expect(container.textContent).toContain("Cohort milestones for the next phase.");

    await click(findDrawerButtonByText(container, firstGoalLabel));
    expect(container.textContent).toContain("Next target");

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    });
    expect(container.textContent).not.toContain("Next target");
    expect(container.textContent).toContain("Cohort milestones for the next phase.");

    const scrim = Array.from(container.querySelectorAll("div")).find((node) => (
      typeof node.className === "string" && node.className.includes("fixed inset-0 z-[50]")
    ));
    await click(scrim);
    expect(container.textContent).not.toContain("Cohort milestones for the next phase.");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows the full founder bio in the portal card and founder note drawer even when the widget summary is truncated", async () => {
    const longFounderBio = "This founder note is intentionally long so the preview summary in the profile card gets truncated before the drawer opens. The drawer should still show the full biography without dropping the second sentence or the closing thought about what support would help most right now.";
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps({ founderBio: longFounderBio });

    expect(props.founderSnapshot?.defaultState.summary).not.toBe(longFounderBio);
    expect(props.founderSnapshot?.defaultState.summary.endsWith("...")).toBe(true);

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    expect(container.textContent).toContain(longFounderBio);
    expect(container.textContent).not.toContain(props.founderSnapshot?.defaultState.summary ?? "");
    expect(container.textContent).not.toContain(`“${longFounderBio}”`);

    await click(container.querySelector('button[aria-label="Open Founder note"]'));
    expect(container.textContent).toContain(longFounderBio);
    expect(container.textContent).not.toContain(`“${longFounderBio}”`);

    await act(async () => {
      root.unmount();
    });
  });

  it("uses the live founder identity in the sidebar when the editable draft is missing those values", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
      profile: {
        founderName: "",
        founderRole: "",
        founderLocation: "",
        founderBio: "Founder note stays editable.",
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Founder note"]'));
    expect(container.textContent).toContain("Naomi Clarke");
    expect(container.textContent).toContain("Founder & CEO");
    expect(container.textContent).toContain("Toronto, Ontario");
    expect(container.textContent).not.toContain("Add founder name");

    await act(async () => {
      root.unmount();
    });
  });

  it("keeps admin venture editing in the sidebar instead of jumping to the venture workspace", async () => {
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
      profile: {
        founderName: "Aisha Brown",
        founderRole: "Founder & CEO",
        founderLocation: "Toronto",
        founderBio: "Focused on early partner design wins.",
        startupName: "AstraLoop",
        startupOneLiner: "Workflow tooling for compliance-heavy teams.",
        startupStage: "Pre-seed",
        revenueStatus: "Pre-revenue",
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Venture"]'));
    expect(props.onOpenVentureWorkspace).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Venture brief");
    expect(container.textContent).toContain("Open full venture workspace");

    await act(async () => {
      root.unmount();
    });
  });

  it("saves the founder note from the sidebar drawer for admins", async () => {
    const originalFounderNote = "Original founder note for the sidebar editor.";
    const updatedFounderNote = "Updated founder note saved from the sidebar.";
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
      profile: {
        founderName: "Aisha Brown",
        founderRole: "Founder & CEO",
        founderLocation: "Toronto",
        founderBio: originalFounderNote,
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Founder note"]'));
    await click(findDrawerButtonByText(container, originalFounderNote));

    const textarea = container.querySelector("aside textarea");
    if (!(textarea instanceof HTMLTextAreaElement)) {
      throw new Error("Expected founder note textarea.");
    }

    await setTextControlValue(textarea, updatedFounderNote);

    await click(findDrawerButtonByText(container, "Save"));
    expect(saveWidgetMock).toHaveBeenCalledWith({
      widgetId: "founder_snapshot",
      updates: {
        founderBio: updatedFounderNote,
      },
      successMessage: "Founder note updated.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("adds a new inline open-to card below the existing stack and saves the new data-pack entry", async () => {
    const originalOpenTo = "Investors\nMentorship";
    const updatedOpenTo = `${originalOpenTo}\nPilot Customers`;
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
      profile: {
        founderName: "Aisha Brown",
        founderRole: "Founder & CEO",
        founderLocation: "Toronto",
        founderBio: "Focused on early partner design wins.",
        openToSelections: originalOpenTo,
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Open to"]'));
    await click(container.querySelector('button[aria-label="Add intro lane"]'));

    const openToInputs = Array.from(container.querySelectorAll("aside input"));
    const newestInput = openToInputs.at(-1);
    if (!(newestInput instanceof HTMLInputElement)) {
      throw new Error("Expected open-to inline input.");
    }

    expect(openToInputs).toHaveLength(3);
    expect(newestInput.value).toBe("");

    await setTextControlValue(newestInput, "Pilot Customers");

    await click(findDrawerButtonByText(container, "Save"));
    expect(saveWidgetMock).toHaveBeenCalledWith({
      widgetId: "open_to",
      updates: {
        openToSelections: updatedOpenTo,
      },
      successMessage: "Open-to lanes updated.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("adds a new inline program goal card below the existing stack and saves paired goal and milestone values", async () => {
    const originalGoals = "Tighten the pilot growth story\nCreate a repeatable process";
    const originalMilestones = "Sep 2026\nNov 2026";
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: true,
      profile: {
        founderName: "Aisha Brown",
        founderRole: "Founder & CEO",
        founderLocation: "Toronto",
        founderBio: "Focused on early partner design wins.",
        programGoals: originalGoals,
        programMilestones: originalMilestones,
      },
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    await click(container.querySelector('button[aria-label="Open Program goals"]'));
    await click(container.querySelector('button[aria-label="Add program goal"]'));

    const newGoalInput = container.querySelector('aside input[aria-label="Goal 3"]');
    const newTargetInput = container.querySelector('aside input[aria-label="Target 3"]');
    if (!(newGoalInput instanceof HTMLInputElement) || !(newTargetInput instanceof HTMLInputElement)) {
      throw new Error("Expected inline program goal inputs.");
    }

    await setTextControlValue(newGoalInput, "Land two paid pilots");
    await setTextControlValue(newTargetInput, "Jan 2027");

    await click(findDrawerButtonByText(container, "Save"));
    expect(saveWidgetMock).toHaveBeenCalledWith({
      widgetId: "program_goals",
      updates: {
        programGoals: `${originalGoals}\nLand two paid pilots`,
        programMilestones: `${originalMilestones}\nJan 2027`,
      },
      successMessage: "Program goals updated.",
    });

    await act(async () => {
      root.unmount();
    });
  });

  it("shows assigned mentors inside the team card and team drawer for read-only portal viewers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        assignedMentors: [
          {
            mentorId: "mentor-1",
            name: "Ariel Powell",
            headline: "Go-to-market advisor",
            linkedinUrl: "https://linkedin.com/in/ariel-powell",
            industries: ["Retail tech"],
            expertise: ["Go-to-market"],
            strengths: ["Customer discovery"],
            topics: ["Distribution"],
            availability: "available",
            notes: "Best for commercialization questions.",
          },
        ],
        requests: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    useFounderPortalEditingMock.mockReturnValue(buildEditingContextMock({
      canEdit: false,
    }));

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, {
        ...props,
        controllerContext: {
          dispatchUrl: "/api/controller/dispatch",
          packetId: "portal-1",
          portalId: "portal-1",
          portalSlug: "atlas-health",
          tenantSlug: "bfn-uoft",
          runtimeFamily: "accelerator",
          token: null,
          invite: null,
        },
      }));
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Assigned mentor");
    expect(container.textContent).toContain("Ariel Powell");

    await click(container.querySelector('button[aria-label="Open Team"]'));
    expect(container.textContent).toContain("Assigned mentors");
    expect(container.textContent).toContain("Go-to-market advisor");

    await act(async () => {
      root.unmount();
    });
  });

  it("shows a founder-facing review hint when operator overrides exist", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const { props } = buildSurfaceProps();
    props.dataPack.conflictMarkers = [
      {
        kind: "operator_override",
        canonicalPath: "venture.businessModel",
        fieldLabel: "Business model",
        widgetLabel: "Venture summary",
        currentSourceLabel: "AI enrichment",
        updatedAt: "2026-05-09T13:00:00.000Z",
      },
    ];

    await act(async () => {
      root.render(createElement(BfnFounderProfileReferenceSurface, props));
    });

    expect(container.textContent).toContain("Profile update to review");
    expect(container.textContent).toContain("The accelerator team updated one founder-written profile detail.");
    expect(container.textContent).toContain("Updated fields: Business model.");

    await act(async () => {
      root.unmount();
    });
  });
});
