// @vitest-environment jsdom

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MentorAssignmentStep from "@/components/dashboard/accelerator/onboarding/MentorAssignmentStep";
import type {
  AcceleratorOnboardingFounderRosterRecord,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
} from "@/lib/accelerator/operator-workspace";

const FOUNDERS: readonly AcceleratorOnboardingFounderRosterRecord[] = [
  {
    portalId: "portal-atlas",
    founderName: "Naomi Clarke",
    founderEmail: "naomi@example.com",
    startupName: "Atlas Health",
    stage: "MVP",
    status: "healthy",
    readinessLabel: "Network-ready",
    assignmentCount: 0,
    assignedMentorNames: [],
  },
  {
    portalId: "portal-river",
    founderName: "Jordan Rivers",
    founderEmail: "jordan@example.com",
    startupName: "River Labs",
    stage: "Pilot",
    status: "healthy",
    readinessLabel: "Network-ready",
    assignmentCount: 0,
    assignedMentorNames: [],
  },
];

const MENTORS: readonly OperatorWorkspaceMentor[] = [
  {
    mentorId: "mentor-1",
    tenantId: "tenant-1",
    mentorName: "Mina Patel",
    headline: "Go-to-market mentor",
    email: "mina@example.com",
    linkedinUrl: null,
    industries: [],
    expertise: [],
    strengths: [],
    topics: [],
    compatibleStages: [],
    availability: "available",
    capacity: null,
    notes: null,
    createdAt: "2026-05-03T12:00:00.000Z",
    updatedAt: "2026-05-03T12:00:00.000Z",
    assignmentCount: 0,
    assignedPortalIds: [],
  },
];

function clickButtonByText(container: HTMLElement, text: string) {
  const button = Array.from(container.querySelectorAll("button")).find((candidate) => (
    candidate.textContent?.includes(text) || candidate.getAttribute("aria-label")?.includes(text)
  ));
  expect(button).toBeTruthy();
  button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function Harness({
  initialAssignments,
  onAssignmentsRefresh,
}: {
  initialAssignments: readonly OperatorWorkspaceMentorAssignment[];
  onAssignmentsRefresh: () => Promise<void>;
}) {
  const [assignments, setAssignments] = useState(initialAssignments);
  const founders = FOUNDERS.map((founder) => {
    const founderAssignments = assignments.filter((assignment) => assignment.portalId === founder.portalId);
    return {
      ...founder,
      assignmentCount: founderAssignments.length,
      assignedMentorNames: founderAssignments.map((assignment) => assignment.mentorName),
    };
  });

  return createElement(MentorAssignmentStep, {
    continueHref: "/dashboard/directory",
    continueLabel: "Open directory ->",
    founders,
    isComplete: assignments.length > 0,
    mentors: MENTORS,
    mentorAssignments: assignments,
    onAssignmentsChange: (nextAssignments) => setAssignments([...nextAssignments]),
    onAssignmentsRefresh,
    tenantName: "BFN UofT",
  });
}

describe("MentorAssignmentStep", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("completes a first live assignment and keeps remaining unassigned founders visible in the finish state", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        assignment: {
          id: "assignment-1",
          tenantId: "tenant-1",
          mentorId: "mentor-1",
          portalId: "portal-atlas",
          notes: null,
          createdAt: "2026-05-03T12:10:00.000Z",
          updatedAt: "2026-05-03T12:10:00.000Z",
        },
      }),
    });
    const onAssignmentsRefresh = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(createElement(Harness, {
        initialAssignments: [],
        onAssignmentsRefresh,
      }));
    });

    await act(async () => {
      clickButtonByText(container, "Mina Patel");
    });

    await act(async () => {
      clickButtonByText(container, "Assign mentor");
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/mentors/assignments", expect.objectContaining({
      method: "POST",
    }));
    expect(onAssignmentsRefresh).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Mentor assigned to Naomi Clarke.");
    expect(container.textContent).toContain("1 founder still needs mentor coverage.");
    expect(container.textContent).toContain("Open directory ->");
  });

  it("removes an assignment from onboarding using the shared live API path", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    const onAssignmentsRefresh = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(createElement(Harness, {
        initialAssignments: [
          {
            id: "assignment-1",
            tenantId: "tenant-1",
            mentorId: "mentor-1",
            mentorName: "Mina Patel",
            portalId: "portal-atlas",
            founderName: "Naomi Clarke",
            startupName: "Atlas Health",
            notes: null,
            createdAt: "2026-05-03T12:10:00.000Z",
            updatedAt: "2026-05-03T12:10:00.000Z",
          },
        ],
        onAssignmentsRefresh,
      }));
    });

    await act(async () => {
      clickButtonByText(container, "All founders");
    });

    await act(async () => {
      clickButtonByText(container, "Naomi Clarke");
    });

    await act(async () => {
      clickButtonByText(container, "Remove Mina Patel");
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/accelerator/mentors/assignments", expect.objectContaining({
      method: "DELETE",
    }));
    expect(onAssignmentsRefresh).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Removed Mina Patel from Naomi Clarke.");
    expect(container.textContent).not.toContain("Open directory ->");
  });
});
