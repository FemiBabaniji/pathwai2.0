// @vitest-environment jsdom

import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<unknown>) => {
    // The accelerator operator workspace lazy-loads its detail/side-rail
    // panels with `next/dynamic`. In Node/Vitest the async loader can't
    // resolve synchronously during renderToStaticMarkup, so we kick off the
    // loader once, cache the resolved module, and stub the dynamic component
    // with a wrapper that resolves to the cached panel on subsequent renders.
    const fnSource = loader.toString();
    if (dynamicResolvedComponents.has(fnSource)) {
      return dynamicResolvedComponents.get(fnSource);
    }
    void loader().then((mod) => {
      // The loader can resolve to either a module ({ default, NamedExport })
      // or, when the source uses `.then((m) => m.NamedExport)`, directly to a
      // component function. Handle both shapes.
      let candidate: unknown = null;
      if (typeof mod === "function") {
        candidate = mod;
      } else if (mod && typeof mod === "object") {
        const m = mod as { default?: unknown } & Record<string, unknown>;
        candidate = (typeof m.default === "function" ? m.default : null)
          ?? Object.values(m).find((v) => typeof v === "function")
          ?? null;
      }
      if (candidate) {
        dynamicResolvedComponents.set(fnSource, candidate);
      }
    });
    function DynamicTestStub(props: Record<string, unknown>) {
      const Resolved = dynamicResolvedComponents.get(fnSource);
      if (Resolved) {
        return createElement(Resolved as never, props);
      }
      return null;
    }
    DynamicTestStub.displayName = "DynamicTestStub";
    return DynamicTestStub;
  },
}));

const { dynamicResolvedComponents } = vi.hoisted(() => ({
  dynamicResolvedComponents: new Map<string, unknown>(),
}));
import { buildAcceleratorPortalState } from "@/lib/accelerator/projector/build-portal-state";
import type {
  AcceleratorMentorAssignmentRecord,
  AcceleratorMentorRecord,
} from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { STARTUP_PORTFOLIO_TEMPLATE } from "@/lib/accelerator/templates";
import { AcceleratorOperatorWorkspace } from "@/components/dashboard/accelerator/operator-workspace";
import { formatTimestamp } from "@/components/dashboard/accelerator/operator-workspace/format";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
  buildTenantMentorFixtureSet,
} from "./tenant-controller-capabilities.fixtures";

const template = {
  templateId: "template-1",
  versionId: "template-version-1",
  slug: "startup_portfolio" as const,
  ref: "startup_portfolio",
  name: "Startup Portfolio",
  summary: "Startup portfolio page for incubator and accelerator tenants.",
  fleetId: null,
  version: 1,
  draft: STARTUP_PORTFOLIO_TEMPLATE,
};

function buildPortalState(args: {
  startupName: string;
  founderName: string;
  oneLiner: string;
  openTo?: string[];
  supportAreas?: string[];
  portfolioState?: Record<string, unknown>;
}) {
  return {
    ...buildAcceleratorPortalState({
      template,
      engagement: {
        name: args.startupName,
        phase: "intake",
      },
      existingDataPack: {
        founder: {
          name: args.founderName,
          role: "Founder",
        },
        startup: {
          name: args.startupName,
          oneLiner: args.oneLiner,
        },
        networking: {
          openTo: args.openTo ?? [],
          supportAreas: args.supportAreas ?? [],
        },
      },
      tenantBranding: {
        tenantName: "BFN Incubator UofT",
      },
    }),
    portfolioState: args.portfolioState ?? null,
  };
}

function buildMentorRegistryFixture() {
  const mentors = buildTenantMentorFixtureSet();

  return mentors.map((mentor, index) => ({
    id: mentor.mentorId,
    tenantId: mentor.tenantId,
    name: mentor.mentorName,
    headline: mentor.headline,
    email: `${mentor.mentorId}@example.com`,
    linkedinUrl: `https://linkedin.com/in/${mentor.mentorId}`,
    industries: [...mentor.industries],
    expertise: [...mentor.expertise],
    strengths: [...mentor.strengths],
    topics: [...mentor.topics],
    compatibleStages: [...mentor.compatibleStages],
    availability: mentor.availability,
    capacity: mentor.capacity,
    notes: index === 0 ? "Warm intro friendly." : null,
    createdBy: "operator-1",
    updatedBy: "operator-1",
    createdAt: "2026-05-10T12:00:00.000Z",
    updatedAt: "2026-05-12T12:00:00.000Z",
  } satisfies AcceleratorMentorRecord));
}

describe("accelerator operator workspace render", () => {
  beforeAll(async () => {
    // Pre-resolve every dynamic panel imported by the operator workspace shell
    // so the next/dynamic mock can return the cached component synchronously.
    await Promise.all([
      import("@/components/dashboard/accelerator/operator-workspace/RecommendationsPanel"),
      import("@/components/dashboard/accelerator/operator-workspace/ActivityPanel"),
      import("@/components/dashboard/accelerator/operator-workspace/ProposalReviewPanel"),
      import("@/components/dashboard/accelerator/operator-workspace/PortfolioOverviewPanel"),
      import("@/components/dashboard/accelerator/operator-workspace/WorkspaceOnboardingPanel"),
      import("@/components/dashboard/accelerator/operator-workspace/OperatorMentorRegistryPanel"),
      import("@/components/dashboard/accelerator/campaigns/SimplifiedCampaignAdminPage"),
      import("@/components/dashboard/accelerator/campaigns/CampaignLibraryView"),
      import("@/components/dashboard/accelerator/campaigns/CampaignWorkflowEditor"),
    ]);
    // Allow microtasks queued by the next/dynamic mock to populate the
    // resolution registry before tests start rendering.
    await Promise.resolve();
    await Promise.resolve();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  function buildSnapshot(): OperatorWorkspaceSnapshot {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        founderLocation: "Toronto",
        stage: "MVP",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Product Strategy"],
        strengths: ["Community Design"],
        goals: ["Pilot customers"],
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        startupName: "Sparrow Labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        founderLocation: "Montreal",
        industries: ["Health Tech"],
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
      }),
    ]);

    const snapshot = buildOperatorWorkspaceSnapshot({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      onboardingState: {
        tenantId: "tenant-1",
        surface: "tenant",
        startedAt: "2026-05-12T09:00:00.000Z",
        completedAt: null,
        dismissedBannerAt: null,
        completedStepKeys: ["workspace_named"],
        currentStepKey: "branding_set",
        currentStepTitle: "Add your brand",
        steps: [
          {
            key: "workspace_named",
            title: "Name your workspace",
            description: "Give your team a workspace name they'll recognize.",
            done: true,
            cta: { label: "Update name", href: "/dashboard/settings" },
            derivation: "explicit",
          },
          {
            key: "branding_set",
            title: "Add your brand",
            description: "Upload a logo and pick a primary color so portals match your business.",
            done: false,
            cta: { label: "Set branding", href: "/dashboard/settings#branding" },
            derivation: "system_state",
          },
          {
            key: "team_invited",
            title: "Invite your team",
            description: "Bring in 1–3 staff so they can manage portals with you.",
            done: false,
            cta: { label: "Invite teammates", href: "/dashboard/team" },
            derivation: "system_state",
          },
          {
            key: "first_engagement",
            title: "Create your first portal",
            description: "Spin up the engagement your owners will see.",
            done: false,
            cta: { label: "Create portal", href: "/dashboard?createPortal=1" },
            derivation: "system_state",
          },
        ],
        totalSteps: 4,
        completedCount: 1,
        isComplete: false,
        shouldShowBanner: true,
        headline: "Welcome — let's set up your workspace",
        description: "Four quick steps to get to your first portal. You can come back to this anytime.",
        continueHref: "/dashboard",
        continueLabel: "Go to dashboard ->",
        bannerTitle: "Finish setting up your workspace.",
        bannerHref: "/dashboard/onboarding",
      },
      portals: [
        {
          id: "portal-atlas",
          slug: "atlas-health",
          name: "Atlas Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          shareToken: "share-atlas",
          portalState: buildPortalState({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
            oneLiner: "Care navigation for newcomer families",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
          }),
        },
        {
          id: "portal-sparrow",
          slug: "sparrow-labs",
          name: "Sparrow Labs",
          updatedAt: "2026-05-11T12:00:00.000Z",
          shareToken: "share-sparrow",
          portalState: buildPortalState({
            startupName: "Sparrow Labs",
            founderName: "Sara Pope",
            oneLiner: "Clinical coordination support",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
            portfolioState: {
              proposals: [
                {
                  id: "proposal-1",
                  portalId: "portal-sparrow",
                  widgetIds: ["open_to"],
                  sourceSubmissionId: "submission-1",
                  summary: "Refresh networking intent before mentor week.",
                  inputKind: "update",
                  changes: [],
                  status: "proposed",
                  createdAt: "2026-05-11T12:00:00.000Z",
                },
              ],
              latestActivity: [
                {
                  summary: "Founder asked for help refining the networking profile.",
                  at: "2026-05-11T13:00:00.000Z",
                  source: "founder_portal_update",
                  widgetId: "open_to",
                },
              ],
              contextSubmissions: [],
              provenance: {},
            },
          }),
        },
      ],
    });

    const rolloutSummary: NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]> = {
      rollout: {
        tenantId: snapshot.tenantId,
        rolloutState: "enabled",
        features: {
          founder_context_agent: {
            key: "founder_context_agent",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          founder_ai_search: {
            key: "founder_ai_search",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          founder_intro_recommendations: {
            key: "founder_intro_recommendations",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          mentor_matching: {
            key: "mentor_matching",
            enabled: false,
            rolloutState: "enabled",
            source: "default",
            reason: "Disabled in test fixture.",
          },
          operator_recommendation_panel: {
            key: "operator_recommendation_panel",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          proposal_review_v2: {
            key: "proposal_review_v2",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          network_health_dashboard: {
            key: "network_health_dashboard",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
        },
        experimentControls: [],
        updatedAt: "2026-05-12T12:15:00.000Z",
      },
      automationRules: [],
      health: null,
    };

    return {
      ...snapshot,
      analyticsSummary: {
        tenantId: snapshot.tenantId,
        tenantName: snapshot.tenantName,
        generatedAt: "2026-05-12T12:15:00.000Z",
        cohortHealthScore: 84,
        completedPortalCount: 2,
        networkReadyCount: 1,
        staleProfileCount: 1,
        lowSignalProfileCount: 0,
        proposalConfirmRate: 67,
        campaignResponseRate: 50,
        medianTimeToStrongProfileHours: 36,
      },
      rolloutSummary,
    } satisfies OperatorWorkspaceSnapshot;
  }

  it("renders the queue/detail operator workspace from the shared snapshot contract", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-sparrow",
        campaignsHref: "/dashboard/accelerator/campaigns",
        fleetHref: "/dashboard/accelerator/fleet",
      }),
    );

    expect(html).toContain("Founder operator workspace");
    expect(html).toContain("Cohort attention queue");
    expect(html).toContain("System");
    expect(html).toContain("Show system");
    expect(html).toContain("Sparrow Labs");
    expect(html).toContain("Why this founder needs attention");
    expect(html).toContain("Workspace panels");
    expect(html).toContain("Campaign-ready segments");
    expect(html).toContain("Open founder portal");
    expect(html).toContain("/portal/sparrow-labs?token=share-sparrow");
  });

  it("opens the default workspace in workflow-first order with the first visible founder selected", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        headerPlacement: "bottom",
      }),
    );

    expect(html).toContain("Cohort attention queue");
    expect(html).toContain("Sparrow Labs");
    expect(html).not.toContain("Select a founder from the queue to open the operator workspace.");
    expect(html.indexOf("Cohort attention queue")).toBeLessThan(html.indexOf("Show system"));
  });

  it("updates queue counts and empty state from the live search query", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(AcceleratorOperatorWorkspace, {
        snapshot: buildSnapshot(),
        headerPlacement: "bottom",
      }));
    });

    const searchInput = container.querySelector('input[placeholder="Search by founder, startup, or reason"]') as HTMLInputElement | null;
    expect(searchInput).not.toBeNull();
    const blockedFilterButton = Array.from(container.querySelectorAll("button")).find((button) => button.textContent?.includes("Blocked · 0")) as HTMLButtonElement | undefined;
    expect(blockedFilterButton?.disabled).toBe(true);

    await act(async () => {
      if (!searchInput) return;
      const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      valueSetter?.call(searchInput, "zzz-no-match");
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(container.textContent).toContain("0 results");
    expect(container.textContent).toContain("0 founder records in view");
    expect(container.textContent).toContain("All founders · 0");
    expect(container.textContent).toContain("All reasons · 0");
    expect(container.textContent).toContain("No founders match this queue view.");
    expect(container.textContent).toContain("Search: zzz-no-match");
    expect(container.textContent).toContain("Reset queue view");
    expect(container.textContent).not.toContain("Select a founder from the queue to open the operator workspace.");
    expect(container.textContent).not.toContain("Workspace panels");
    expect(container.textContent).not.toContain("Queue backlog");
    expect(container.textContent).not.toContain("Campaign-ready segments");

    await act(async () => {
      root.unmount();
    });
  });

  it("renders the dedicated proposal review panel inside the operator workspace", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-sparrow",
        initialSection: "proposals",
      }),
    );

    expect(html).toContain("Pending proposal review");
    expect(html).toContain("Refresh networking intent before mentor week.");
    expect(html).toContain("Save edit");
    expect(html).toContain("Reject");
    expect(html).toContain("Defer");
  });

  it("builds founder preview links from the resolved portal share token", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-sparrow",
        previewActionLabel: "Open founder preview",
      }),
    );

    expect(html).toContain("/portal/sparrow-labs?token=share-sparrow");
    expect(html).toContain("Open founder preview");
  });

  it("renders workspace-level automation follow-up tasks in the overview backlog", () => {
    const snapshot = buildSnapshot();
    const resolutionUpdatedAt = "2026-05-12T12:10:00.000Z";
    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot: {
          ...snapshot,
          reviewTasks: [
            {
              id: "automation:request-onboarding",
              portalId: null,
              type: "nudge_review",
              title: "Workspace onboarding follow-up",
              summary: "Workspace onboarding is still incomplete.",
              priority: "medium",
              createdAt: "2026-05-12T12:20:00.000Z",
              proposalId: null,
              automationRequestId: "request-onboarding",
              automationStatus: "acknowledged",
              automationTrigger: "onboarding_step_incomplete",
              automationRationale: "Operator onboarding follow-up is eligible under the tenant automation rule.",
              automationResolution: {
                status: "acknowledged",
                actorUserId: "operator-1",
                note: "Acknowledged from the operator workspace side rail.",
                updatedAt: resolutionUpdatedAt,
                historyCount: 1,
              },
            },
            ...snapshot.reviewTasks,
          ],
        },
        initialPortalId: "portal-sparrow",
      }),
    );

    expect(html).toContain("Workspace onboarding follow-up");
    expect(html).toContain("Workspace-level task");
    expect(html).toContain("Acknowledge");
    expect(html).toContain("Complete");
    expect(html).toContain("Dismiss");
    expect(html).toContain("Open onboarding");
    expect(html).toContain(`Acknowledged by operator-1 at ${formatTimestamp(resolutionUpdatedAt)}`);
    expect(html).not.toContain("Tenant rollout controls");
  });

  it("renders a tenant-scoped onboarding panel with the missing step and task rationale", () => {
    const snapshot = buildSnapshot();
    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot: {
          ...snapshot,
          reviewTasks: [
            {
              id: "automation:request-onboarding",
              portalId: null,
              type: "nudge_review",
              title: "Workspace onboarding follow-up",
              summary: "Workspace onboarding is still incomplete.",
              priority: "medium",
              createdAt: "2026-05-12T12:20:00.000Z",
              proposalId: null,
              automationRequestId: "request-onboarding",
              automationStatus: "acknowledged",
              automationTrigger: "onboarding_step_incomplete",
              automationRationale: "Operator onboarding follow-up is eligible under the tenant automation rule.",
              automationResolution: {
                status: "acknowledged",
                actorUserId: "operator-1",
                note: "Acknowledged from the operator workspace side rail.",
                updatedAt: "2026-05-12T12:10:00.000Z",
                historyCount: 1,
              },
            },
          ],
        },
        initialSection: "workspace_onboarding",
        initialPortalId: "portal-sparrow",
      }),
    );

    expect(html).toContain("Workspace onboarding");
    expect(html).toContain("Why this task exists");
    expect(html).toContain("Operator onboarding follow-up is eligible under the tenant automation rule.");
    expect(html).toContain("Next open step");
    expect(html).toContain("Add your brand");
    expect(html).toContain("Set branding");
  });

  it("renders recently resolved workspace automation tasks outside the active backlog", () => {
    const snapshot = buildSnapshot();
    const resolvedAt = "2026-05-12T12:25:00.000Z";
    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot: {
          ...snapshot,
          reviewTasks: snapshot.reviewTasks.filter((task) => task.automationRequestId !== "request-onboarding-dismissed"),
          resolvedReviewTasks: [
            {
              id: "automation:request-onboarding-dismissed",
              portalId: null,
              type: "nudge_review",
              title: "Workspace onboarding follow-up",
              summary: "Workspace onboarding follow-up is no longer needed.",
              priority: "medium",
              createdAt: "2026-05-12T11:30:00.000Z",
              proposalId: null,
              automationRequestId: "request-onboarding-dismissed",
              automationStatus: "dismissed",
              automationTrigger: "onboarding_step_incomplete",
              automationResolution: {
                status: "dismissed",
                actorUserId: "operator-2",
                note: "Duplicate follow-up after manual onboarding review.",
                updatedAt: resolvedAt,
                historyCount: 1,
              },
            },
          ],
        },
        initialPortalId: "portal-sparrow",
      }),
    );

    expect(html).toContain("Resolved workspace tasks");
    expect(html).toContain("Workspace onboarding follow-up is no longer needed.");
    expect(html).toContain(`Dismissed by operator-2 at ${formatTimestamp(resolvedAt)} · Duplicate follow-up after manual onboarding review.`);
  });

  it("renders the embedded campaign studio inside the operator workspace", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialSection: "campaigns",
        campaignsHref: "/dashboard/accelerator/campaigns",
      }),
    );

    expect(html).toContain("Campaigns");
    expect(html).toContain("My campaigns");
    expect(html).toContain("Portal-ready notification");
    expect(html).toContain("Founder communications that keep the network current.");
  });

  it("renders recommendation and match rationale without recomputing them in the UI", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-atlas",
        initialSection: "recommendations",
      }),
    );

    expect(html).toContain("Recommendations and match context");
    expect(html).toContain("Common need cluster: Fundraising");
    expect(html).toContain("Sparrow Labs");
    expect(html).toContain("Match score");
  });

  it("renders the activity panel from event-backed founder and operator history", () => {
    const snapshot = buildSnapshot();

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-sparrow",
        initialSection: "activity",
      }),
    );

    expect(html).toContain("Recent activity highlights");
    expect(html).toContain("Founder asked for help refining the networking profile.");
  });

  it("renders a simplified operator-console mentor registry without bloating the directory surface", () => {
    const mentorRegistry = buildMentorRegistryFixture();
    const mentorAssignments: AcceleratorMentorAssignmentRecord[] = [
      {
        id: "assignment-sparrow-jordan",
        tenantId: "tenant-1",
        mentorId: "mentor-fundraising",
        portalId: "portal-sparrow",
        notes: "Assign for mentor week.",
        assignedBy: "operator-1",
        updatedBy: "operator-1",
        createdAt: "2026-05-12T12:00:00.000Z",
        updatedAt: "2026-05-12T12:05:00.000Z",
      },
    ];
    const snapshot = buildOperatorWorkspaceSnapshot({
      index: buildTenantCapabilityFixtureIndex([
        buildTenantCapabilityRecord({
          portalId: "portal-atlas",
          portalSlug: "atlas-health",
          startupName: "Atlas Health",
          founderName: "Alicia Stone",
          founderEmail: "alicia@atlashealth.example.com",
          founderLocation: "Toronto",
          stage: "MVP",
          industries: ["Health Tech"],
          openTo: ["Investors"],
          supportAreas: ["Fundraising"],
          expertiseOffered: ["Product Strategy"],
          strengths: ["Community Design"],
          goals: ["Pilot customers"],
        }),
        buildTenantCapabilityRecord({
          portalId: "portal-sparrow",
          portalSlug: "sparrow-labs",
          startupName: "Sparrow Labs",
          founderName: "Sara Pope",
          founderEmail: "sara@sparrowlabs.example.com",
          founderLocation: "Montreal",
          stage: "Seed",
          industries: ["Health Tech"],
          openTo: ["Investors"],
          supportAreas: ["Fundraising"],
          mentorExpertise: ["Investor Strategy"],
        }),
      ]),
      portals: [
        {
          id: "portal-atlas",
          slug: "atlas-health",
          name: "Atlas Health",
          updatedAt: "2026-05-10T12:00:00.000Z",
          shareToken: "share-atlas",
          portalState: buildPortalState({
            startupName: "Atlas Health",
            founderName: "Alicia Stone",
            oneLiner: "Care navigation for newcomer families",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
          }),
        },
        {
          id: "portal-sparrow",
          slug: "sparrow-labs",
          name: "Sparrow Labs",
          updatedAt: "2026-05-11T12:00:00.000Z",
          shareToken: "share-sparrow",
          portalState: buildPortalState({
            startupName: "Sparrow Labs",
            founderName: "Sara Pope",
            oneLiner: "Clinical coordination support",
            openTo: ["Investors"],
            supportAreas: ["Fundraising"],
          }),
        },
      ],
      mentors: mentorRegistry,
      mentorAssignments,
    });

    const html = renderToStaticMarkup(
      createElement(AcceleratorOperatorWorkspace, {
        snapshot,
        initialPortalId: "portal-sparrow",
        initialSection: "mentors",
        surfaceMode: "operator_console",
        directoryHref: "/bfn-uoft/directory",
      }),
    );

    expect(html).toContain("Campaigns and mentor operations");
    expect(html).toContain("Open member directory");
    expect(html).toContain("Mentor registry");
    expect(html).toContain("Keep mentors reusable, then tag them to the right founders.");
    expect(html).toContain("Assigned now");
    expect(html).toContain("Jordan Lee");
    expect(html).toContain("Suggested fits");
    expect(html).toContain("Remove assignment");
    expect(html).not.toContain("Cohort fleet view");
  });
});
