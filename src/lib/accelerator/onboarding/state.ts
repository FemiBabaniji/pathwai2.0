import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
  type AcceleratorTerminologyProfileKey,
} from "@/lib/accelerator/productization";
import type { OnboardingState, OnboardingStep } from "@/lib/tenant/onboarding";

export const ACCELERATOR_ONBOARDING_STEP_KEYS = [
  "airtable_intake",
  "cohort_setup",
  "founder_roster",
  "mentor_registry",
  "mentor_assignment",
  "launch_review",
] as const;

export type AcceleratorOnboardingStepKey = (typeof ACCELERATOR_ONBOARDING_STEP_KEYS)[number];

export type AcceleratorOnboardingReadModel = {
  assignmentCount: number;
  founderPortalCount: number;
  hasAcceleratorSettings: boolean;
  mentorCount: number;
  tenantName: string;
  activeAirtableSourceCount: number;
};

function buildStep(args: {
  ctaHref: string;
  ctaLabel: string;
  description: string;
  done: boolean;
  key: AcceleratorOnboardingStepKey;
  title: string;
}): OnboardingStep {
  return {
    key: args.key,
    title: args.title,
    description: args.description,
    done: args.done,
    cta: {
      label: args.ctaLabel,
      href: args.ctaHref,
    },
    derivation: "system_state",
  };
}

export function buildAcceleratorOnboardingState(args: {
  completedAt: string | null;
  completedStepKeys: string[];
  dismissedBannerAt: string | null;
  metadata?: Record<string, unknown> | null;
  readModel: AcceleratorOnboardingReadModel;
  startedAt: string;
  tenantId: string;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
}): OnboardingState {
  const { readModel } = args;
  const terminologyProfile = getAcceleratorTerminologyProfile(args.terminologyProfileKey ?? "default_founder_networking_v1")
    ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!;
  const t = (text: string) => applyAcceleratorTerminologyText({
    profile: terminologyProfile,
    text,
  });

  const airtableReady = readModel.activeAirtableSourceCount > 0;
  const cohortReady = readModel.hasAcceleratorSettings;
  const founderRosterReady = readModel.founderPortalCount > 0;
  const mentorRegistryReady = readModel.mentorCount > 0;
  const mentorAssignmentReady = readModel.assignmentCount > 0;

  const steps: OnboardingStep[] = [
    buildStep({
      key: "airtable_intake",
      title: "Verify Airtable intake",
      description: "Confirm that accepted applicants from Airtable can sync into the workspace without a second manual acceptance step.",
      done: airtableReady,
      ctaLabel: "Review intake settings",
      ctaHref: "/dashboard/accelerator/settings#airtable-intake",
    }),
    buildStep({
      key: "cohort_setup",
      title: "Confirm admin and cohort setup",
      description: t("Confirm the admin identity, program label, publish policy, and mentor-assignment preference that should guide the workspace."),
      done: cohortReady,
      ctaLabel: "Finish setup",
      ctaHref: "/dashboard/onboarding#cohort-setup",
    }),
    buildStep({
      key: "founder_roster",
      title: t("Review accepted founder roster"),
      description: t("Make sure accepted founder records are landing in the workspace and visible in the directory-ready roster."),
      done: founderRosterReady,
      ctaLabel: "Review roster",
      ctaHref: "/dashboard/onboarding#founder-roster",
    }),
    buildStep({
      key: "mentor_registry",
      title: t("Add mentors"),
      description: t("Create the shared mentor registry your team will use for founder support and matching."),
      done: mentorRegistryReady,
      ctaLabel: t("Invite mentors"),
      ctaHref: "/dashboard/onboarding#mentor-registry",
    }),
    buildStep({
      key: "mentor_assignment",
      title: t("Make the first mentor assignment"),
      description: t("Link at least one mentor to a founder so the workspace becomes operational, while keeping any remaining unassigned founders visible for follow-through."),
      done: mentorAssignmentReady,
      ctaLabel: t("Assign mentors"),
      ctaHref: "/dashboard/onboarding#mentor-assignment",
    }),
    buildStep({
      key: "launch_review",
      title: "Workspace ready for operator follow-through",
      description: t("When intake, roster visibility, and a first live mentor assignment are in place, the incubator workspace is ready for day-to-day operations."),
      done: airtableReady && cohortReady && founderRosterReady && mentorRegistryReady && mentorAssignmentReady,
      ctaLabel: "Go to directory",
      ctaHref: "/directory",
    }),
  ];

  const completedCount = steps.filter((step) => step.done).length;
  const isComplete = completedCount === steps.length;
  const currentStep = steps.find((step) => !step.done) ?? null;

  return {
    tenantId: args.tenantId,
    surface: "accelerator",
    startedAt: args.startedAt,
    completedAt: isComplete ? args.completedAt : null,
    dismissedBannerAt: args.dismissedBannerAt,
    completedStepKeys: args.completedStepKeys,
    currentStepKey: currentStep?.key ?? null,
    currentStepTitle: currentStep?.title ?? null,
    steps,
    totalSteps: steps.length,
    completedCount,
    isComplete,
    shouldShowBanner: !isComplete && !args.dismissedBannerAt,
    headline: isComplete ? "Your incubator workspace is ready" : "Welcome — let's set up your incubator workspace",
    description: isComplete
      ? t("Your intake path and first mentor assignment are in place. Jump into the directory, knowing any remaining coverage gaps still stay visible in onboarding and settings.")
      : t("We'll verify Airtable intake, roster readiness, and mentor coverage so accepted applicants flow cleanly into the workspace."),
    continueHref: isComplete ? "/directory" : "/dashboard/onboarding",
    continueLabel: isComplete ? "Open directory ->" : "Continue setup",
    bannerTitle: t("Finish setting up your incubator workspace."),
    bannerHref: "/dashboard/onboarding",
  };
}
