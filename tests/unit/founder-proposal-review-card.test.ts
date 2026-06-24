// @vitest-environment jsdom

import { act } from "react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  useFounderPortalEditingMock,
  reviewProposalMock,
} = vi.hoisted(() => ({
  useFounderPortalEditingMock: vi.fn(),
  reviewProposalMock: vi.fn(),
}));

vi.mock("@/components/accelerator/shell/FounderPortalEditingContext", () => ({
  useFounderPortalEditing: useFounderPortalEditingMock,
}));

import { FounderProposalReviewCard } from "@/components/accelerator/shell/FounderProposalReviewCard";

describe("FounderProposalReviewCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    reviewProposalMock.mockResolvedValue(null);

    useFounderPortalEditingMock.mockReturnValue({
      pendingProposal: {
        id: "proposal-1",
        portalId: "portal-1",
        widgetIds: ["venture_summary"],
        sourceSubmissionId: "submission-1",
        summary: "Venture summary proposal ready for review.",
        inputKind: "document",
        activitySummary: null,
        changes: [
          {
            draftKey: "startupOneLiner",
            canonicalPath: "venture.oneLiner",
            widgetId: "venture_summary",
            previousValue: "Old one-liner",
            proposedValue: "New one-liner",
          },
        ],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {
          evidence: {
            sourceKind: "document",
            label: "Document evidence",
            title: "Sora Health Seed Deck",
            fileRef: "https://example.com/sora-health-deck.pdf",
            excerpt: "Slide 4: Updated market framing.",
            supportingNote: "Use the new narrative from the deck.",
            extracted: true,
            documentClassificationLabel: "Pitch deck",
          },
        },
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      pendingContextSubmission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "document",
        widgetId: "venture_summary",
        text: "Use the new narrative from the deck.",
        fileRef: "https://example.com/sora-health-deck.pdf",
        metadata: {
          fileName: "sora-health-deck.pdf",
          resolvedContext: {
            title: "Sora Health Seed Deck",
            extracted: true,
          },
        },
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      aiPending: false,
      clearPendingProposal: vi.fn(),
      reviewProposal: reviewProposalMock,
      isFeatureEnabled: vi.fn((feature: string) => feature === "proposal_review_v2"),
      getExperimentVariant: vi.fn(() => null),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders linked evidence above the proposal diff", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(FounderProposalReviewCard));
    });

    expect(container.textContent).toContain("Source evidence");
    expect(container.textContent).toContain("Document evidence");
    expect(container.textContent).toContain("Pitch deck");
    expect(container.textContent).toContain("Sora Health Seed Deck");
    expect(container.textContent).toContain("Slide 4: Updated market framing.");
    expect(container.textContent).toContain("Founder note: Use the new narrative from the deck.");
    expect(container.textContent).toContain("AI used extracted source material from this submission");

    await act(async () => {
      root.unmount();
    });
  });

  it("lets founders confirm only the selected widget group from a multi-widget proposal", async () => {
    useFounderPortalEditingMock.mockReturnValue({
      pendingProposal: {
        id: "proposal-2",
        portalId: "portal-1",
        widgetIds: ["founder_snapshot", "open_to"],
        sourceSubmissionId: "submission-2",
        summary: "2 widget updates are ready for review.",
        inputKind: "update",
        activitySummary: "Founder shared update: New intros needed.",
        changes: [
          {
            draftKey: "founderBio",
            canonicalPath: "snapshot.bio",
            widgetId: "founder_snapshot",
            previousValue: "Old founder bio",
            proposedValue: "New founder bio",
          },
          {
            draftKey: "openToSelections",
            canonicalPath: "networkIntent.openTo",
            widgetId: "open_to",
            previousValue: "Investors",
            proposedValue: "Investors\nStrategic partnerships",
          },
        ],
        status: "proposed",
        provider: "openai",
        model: "gpt-4o-mini",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      pendingContextSubmission: null,
      aiPending: false,
      clearPendingProposal: vi.fn(),
      reviewProposal: reviewProposalMock,
      isFeatureEnabled: vi.fn((feature: string) => feature === "proposal_review_v2"),
      getExperimentVariant: vi.fn(() => null),
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(FounderProposalReviewCard));
    });

    const founderSnapshotCheckbox = container.querySelector('input[aria-label="Confirm Founder snapshot"]') as HTMLInputElement | null;
    expect(founderSnapshotCheckbox).not.toBeNull();

    await act(async () => {
      founderSnapshotCheckbox?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const confirmButton = Array.from(container.querySelectorAll("button")).find((button) => (
      button.textContent?.includes("Confirm 1 widget")
    ));
    expect(confirmButton).toBeTruthy();

    await act(async () => {
      confirmButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(reviewProposalMock).toHaveBeenCalledWith({
      proposalId: "proposal-2",
      action: "confirm",
      selectedWidgetIds: ["open_to"],
      changes: [
        {
          draftKey: "founderBio",
          canonicalPath: "snapshot.bio",
          proposedValue: "New founder bio",
        },
        {
          draftKey: "openToSelections",
          canonicalPath: "networkIntent.openTo",
          proposedValue: "Investors\nStrategic partnerships",
        },
      ],
    });

    await act(async () => {
      root.unmount();
    });
  });
});
