import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  dismissOnboardingBanner,
  getTenantOnboardingState,
  markOnboardingStepComplete,
  resetOnboardingDismissal,
} from "@/lib/tenant/onboarding";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";

type ProgressRow = {
  tenant_id: string;
  started_at: string;
  completed_at: string | null;
  dismissed_banner_at: string | null;
  completed_step_keys: string[];
  metadata?: Record<string, unknown> | null;
};

type SystemSnapshot = {
  tenantName: string;
  tenantSlug: string;
  tenantSettings: Record<string, unknown>;
  tenantMetadata?: Record<string, unknown>;
  invitationCount: number;
  engagementCount: number;
  mentorCount?: number;
  assignmentCount?: number;
  airtableSourceCount?: number;
};

function makeDb(args: {
  progress: ProgressRow | null;
  system: SystemSnapshot;
  onUpdate?: (values: Record<string, unknown>) => void;
}) {
  let progressRow: ProgressRow | null = args.progress;
  return createSupabaseMock((state) => {
    if (state.table === "tenant_onboarding_progress" && state.action === "select") {
      return { data: progressRow };
    }
    if (state.table === "tenants" && state.action === "select") {
      return {
        data: {
          name: args.system.tenantName,
          slug: args.system.tenantSlug,
          settings: args.system.tenantSettings,
          metadata: args.system.tenantMetadata ?? {},
        },
      };
    }
    if (state.table === "tenant_invitations" && state.action === "select") {
      return { count: args.system.invitationCount, data: [] };
    }
    if (state.table === "engagements" && state.action === "select") {
      return { count: args.system.engagementCount, data: [] };
    }
    if (state.table === "accelerator_tenant_mentors" && state.action === "select") {
      return { count: args.system.mentorCount ?? 0, data: [] };
    }
    if (state.table === "accelerator_tenant_mentor_assignments" && state.action === "select") {
      return { count: args.system.assignmentCount ?? 0, data: [] };
    }
    if (state.table === "engagement_observation_sources" && state.action === "select") {
      return { count: args.system.airtableSourceCount ?? 0, data: [] };
    }
    return { data: null };
  }, (state) => {
    if (!progressRow) {
      progressRow = {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T00:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      };
    }

    const rpcArgs = state.args as Record<string, unknown>;
    if (state.fn === "tenant_onboarding_ensure_progress") {
      progressRow.tenant_id = String(rpcArgs.p_tenant_id ?? progressRow.tenant_id);
      return { data: progressRow };
    }

    if (state.fn === "tenant_onboarding_mark_step_complete") {
      const stepKey = String(rpcArgs.p_step_key ?? "");
      if (!progressRow.completed_step_keys.includes(stepKey)) {
        progressRow.completed_step_keys = [...progressRow.completed_step_keys, stepKey];
        args.onUpdate?.({ completed_step_keys: progressRow.completed_step_keys });
      }
      return { data: progressRow };
    }

    if (state.fn === "tenant_onboarding_set_completed_at_if_missing") {
      if (!progressRow.completed_at) {
        progressRow.completed_at = String(rpcArgs.p_completed_at);
        args.onUpdate?.({ completed_at: progressRow.completed_at });
      }
      return { data: progressRow };
    }

    if (state.fn === "tenant_onboarding_set_banner_dismissal") {
      progressRow.dismissed_banner_at = rpcArgs.p_dismissed_banner_at == null
        ? null
        : String(rpcArgs.p_dismissed_banner_at);
      args.onUpdate?.({ dismissed_banner_at: progressRow.dismissed_banner_at });
      return { data: progressRow };
    }

    return { data: null };
  });
}

describe("tenant onboarding lib", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-27T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates a progress row when one does not exist", async () => {
    const db = makeDb({
      progress: null,
      system: {
        tenantName: "",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.completedCount).toBe(0);
    expect(state.isComplete).toBe(false);
    expect(state.shouldShowBanner).toBe(true);

    const ensureCall = findRpcCall(db.rpcCalls, "tenant_onboarding_ensure_progress");
    expect((ensureCall?.args as { p_tenant_id?: string }).p_tenant_id).toBe("tenant-1");
  });

  it("derives team_invited and first_engagement from system state", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 2,
        engagementCount: 1,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.steps.find((s) => s.key === "team_invited")?.done).toBe(true);
    expect(state.steps.find((s) => s.key === "first_engagement")?.done).toBe(true);
    expect(state.steps.find((s) => s.key === "branding_set")?.done).toBe(false);
  });

  it("derives branding_set from tenant.settings.branding fields", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: { branding: { logoUrl: "https://example.com/logo.png" } },
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.steps.find((s) => s.key === "branding_set")?.done).toBe(true);
  });

  it("treats workspace_named as done when tenant.name is set and not the default", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.steps.find((s) => s.key === "workspace_named")?.done).toBe(true);
  });

  it("treats workspace_named as not done for the placeholder name", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Workspace",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.steps.find((s) => s.key === "workspace_named")?.done).toBe(false);
  });

  it("auto-stamps completed_at when all steps become done", async () => {
    const updates: Record<string, unknown>[] = [];
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: ["workspace_named", "branding_set"],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 5,
        engagementCount: 3,
      },
      onUpdate: (values) => { updates.push(values); },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.isComplete).toBe(true);
    expect(state.completedAt).toBeTruthy();
    expect(updates.some((u) => "completed_at" in u && u.completed_at)).toBe(true);
  });

  it("derives accelerator onboarding steps from persisted workspace state", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
        tenantSettings: {
          acceleratorAdmin: {
            programName: "BFN UofT",
            onboarding: {
              compactIntakeCompletedAt: "2026-04-27T09:00:00Z",
            },
          },
        },
        tenantMetadata: {
          vertical: "accelerator",
        },
        invitationCount: 0,
        engagementCount: 4,
        mentorCount: 0,
        assignmentCount: 0,
        airtableSourceCount: 1,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.surface).toBe("accelerator");
    expect(state.steps.map((step) => step.key)).toEqual([
      "airtable_intake",
      "cohort_setup",
      "founder_roster",
      "mentor_registry",
      "mentor_assignment",
      "launch_review",
    ]);
    expect(state.steps.find((step) => step.key === "airtable_intake")?.done).toBe(true);
    expect(state.steps.find((step) => step.key === "cohort_setup")?.done).toBe(true);
    expect(state.steps.find((step) => step.key === "founder_roster")?.done).toBe(true);
    expect(state.steps.find((step) => step.key === "mentor_registry")?.done).toBe(false);
    expect(state.currentStepKey).toBe("mentor_registry");
    expect(state.bannerTitle).toBe("Finish setting up your incubator workspace.");
  });

  it("keeps immigration workspaces on the accelerator onboarding surface while preserving immigration identity", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Global Bridge",
        tenantSlug: "global-bridge",
        tenantSettings: {
          acceleratorAdmin: {
            programName: "Global Bridge",
            onboarding: {
              compactIntakeCompletedAt: "2026-04-27T09:00:00Z",
            },
          },
        },
        tenantMetadata: {
          provisioningType: "immigration_workspace",
          vertical: "immigration",
        },
        invitationCount: 0,
        engagementCount: 4,
        mentorCount: 0,
        assignmentCount: 0,
        airtableSourceCount: 1,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.surface).toBe("accelerator");
    expect(state.steps.map((step) => step.key)).toEqual([
      "airtable_intake",
      "cohort_setup",
      "founder_roster",
      "mentor_registry",
      "mentor_assignment",
      "launch_review",
    ]);
  });

  it("stamps completed_at when accelerator onboarding becomes operationally ready", async () => {
    const updates: Record<string, unknown>[] = [];
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "BFN UofT",
        tenantSlug: "bfn-uoft",
        tenantSettings: {
          acceleratorAdmin: {
            programName: "BFN UofT",
            onboarding: {
              compactIntakeCompletedAt: "2026-04-27T09:00:00Z",
            },
          },
        },
        tenantMetadata: {
          vertical: "accelerator",
        },
        invitationCount: 0,
        engagementCount: 5,
        mentorCount: 3,
        assignmentCount: 2,
        airtableSourceCount: 1,
      },
      onUpdate: (values) => { updates.push(values); },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.isComplete).toBe(true);
    expect(state.completedAt).toBeTruthy();
    expect(state.continueHref).toBe("/directory");
    expect(updates.some((u) => "completed_at" in u && u.completed_at)).toBe(true);
  });

  it("hides the banner once dismissed", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: "2026-04-27T11:00:00Z",
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const state = await getTenantOnboardingState(db as never, { tenantId: "tenant-1" });
    expect(state.shouldShowBanner).toBe(false);
    expect(state.isComplete).toBe(false);
  });

  it("marks an explicit step complete and persists the new key list", async () => {
    let stored: string[] = [];
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
      onUpdate: (values) => {
        if (Array.isArray(values.completed_step_keys)) {
          stored = values.completed_step_keys as string[];
        }
      },
    });

    const state = await markOnboardingStepComplete(db as never, {
      tenantId: "tenant-1",
      stepKey: "branding_set",
    });
    expect(stored).toContain("branding_set");
    expect(state.steps.find((s) => s.key === "branding_set")?.done).toBe(true);
  });

  it("does not duplicate an already-completed step key", async () => {
    let stored: string[] | null = null;
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: ["branding_set"],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
      onUpdate: (values) => {
        if (Array.isArray(values.completed_step_keys)) {
          stored = values.completed_step_keys as string[];
        }
      },
    });

    await markOnboardingStepComplete(db as never, {
      tenantId: "tenant-1",
      stepKey: "branding_set",
    });
    expect(stored).toBeNull();
  });

  it("dismisses and resets the banner", async () => {
    const db = makeDb({
      progress: {
        tenant_id: "tenant-1",
        started_at: "2026-04-27T10:00:00Z",
        completed_at: null,
        dismissed_banner_at: null,
        completed_step_keys: [],
      },
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    const dismissed = await dismissOnboardingBanner(db as never, {
      tenantId: "tenant-1",
      userId: "user-1",
    });
    expect(dismissed.shouldShowBanner).toBe(false);

    const reset = await resetOnboardingDismissal(db as never, { tenantId: "tenant-1" });
    expect(reset.shouldShowBanner).toBe(true);
  });

  it("rejects an unknown step key", async () => {
    const db = makeDb({
      progress: null,
      system: {
        tenantName: "Santiago Ops",
        tenantSlug: "santiago",
        tenantSettings: {},
        invitationCount: 0,
        engagementCount: 0,
      },
    });

    await expect(
      markOnboardingStepComplete(db as never, {
        tenantId: "tenant-1",
        stepKey: "not_a_real_step" as never,
      }),
    ).rejects.toThrow(/Unknown onboarding step/);
  });
});
