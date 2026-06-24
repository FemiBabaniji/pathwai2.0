// @vitest-environment jsdom

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AdminSetupHub from "@/components/dashboard/accelerator/onboarding/AdminSetupHub";
import { buildAcceleratorOnboardingState } from "@/lib/accelerator/onboarding/state";

function renderHtml(element: ReturnType<typeof createElement>) {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(element);
  return container;
}

function buildState() {
  return buildAcceleratorOnboardingState({
    tenantId: "tenant-1",
    startedAt: "2026-05-03T12:00:00.000Z",
    completedAt: null,
    dismissedBannerAt: null,
    completedStepKeys: [],
    metadata: {},
    readModel: {
      tenantName: "BFN UofT",
      hasAcceleratorSettings: true,
      activeAirtableSourceCount: 0,
      founderPortalCount: 0,
      mentorCount: 0,
      assignmentCount: 0,
    },
  });
}

describe("accelerator onboarding hub", () => {
  it("renders the operator setup workspace with tabs and the selected internal panel", () => {
    const state = buildState();
    const container = renderHtml(
      createElement(AdminSetupHub, {
        onMarkDone: () => {},
        state,
        tenantName: "BFN UofT",
      }),
    );

    expect(container.textContent).toContain("Onboarding");
    expect(container.textContent).toContain("Verify Airtable intake");
    expect(container.textContent).toContain("Review accepted founder roster");
    expect(container.textContent).toContain("Make the first mentor assignment");
    expect(container.textContent).toContain("Move through one focused setup task at a time.");
    expect(container.textContent).toContain("Next");
    expect(container.textContent).toContain("Done");
    expect(container.textContent).toContain("Blocked");
    expect(container.querySelector('[aria-current="step"]')?.textContent).toContain("Verify Airtable intake");
  });

  it("surfaces the next onboarding step inside the hub overview", () => {
    const state = buildState();
    const hub = renderHtml(
      createElement(AdminSetupHub, {
        onMarkDone: () => {},
        state,
        tenantName: "BFN UofT",
      }),
    );

    expect(state.currentStepTitle).toBe("Verify Airtable intake");
    expect(hub.textContent).toContain("Verify Airtable intake");
    expect(hub.querySelector('[aria-current="step"]')?.textContent).toContain("Verify Airtable intake");
  });
});
