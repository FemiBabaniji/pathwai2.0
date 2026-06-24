import type { Dispatch, SetStateAction } from "react";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import {
  buildMentorAssignmentRecord,
  sortMentorAssignments,
} from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";
import type {
  SettingsAssignment,
  SettingsMentor,
  SettingsMentorAccess,
  SettingsPageProps,
} from "./settings-page-types";

type SetState<T> = Dispatch<SetStateAction<T>>;

export function useAcceleratorAdminReviewActions({
  founderMap,
  mentorMap,
  setAssignments,
  setErrorMessage,
  setIntakeReviewBusyPortalId,
  setIntakeReviews,
  setMentorAccess,
  setMentorRecommendationBusyId,
  setMentorRecommendations,
  setStatusMessage,
}: {
  founderMap: ReadonlyMap<string, NonNullable<SettingsPageProps["founders"]>[number]>;
  mentorMap: ReadonlyMap<string, SettingsMentor>;
  setAssignments: SetState<SettingsAssignment[]>;
  setErrorMessage: SetState<string | null>;
  setIntakeReviewBusyPortalId: SetState<string | null>;
  setIntakeReviews: SetState<AcceleratorPortalIntakeReviewRecord[]>;
  setMentorAccess: SetState<SettingsMentorAccess[]>;
  setMentorRecommendationBusyId: SetState<string | null>;
  setMentorRecommendations: SetState<AcceleratorMentorAssignmentRecommendationRecord[]>;
  setStatusMessage: SetState<string | null>;
}) {
  async function handleUpdateIntakeReview(args: {
    portalId: string;
    action: "approved" | "needs_changes" | "rejected" | "reopen";
    note?: string | null;
  }) {
    setIntakeReviewBusyPortalId(args.portalId);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/accelerator/intake-reviews/${args.portalId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: args.action, note: args.note ?? null }),
      });
      const payload = await response.json().catch(() => null) as {
        error?: string;
        review?: AcceleratorPortalIntakeReviewRecord;
        mentorRecommendation?: AcceleratorMentorAssignmentRecommendationRecord | null;
      } | null;
      if (!response.ok || !payload?.review) {
        throw new Error(payload?.error ?? "Failed to update intake review.");
      }

      setIntakeReviews((current) => {
        const next = current.filter((review) => review.portalId !== payload.review!.portalId);
        next.unshift(payload.review!);
        return next;
      });
      if (payload.mentorRecommendation) {
        setMentorRecommendations((current) => {
          const next = current.filter((recommendation) => recommendation.id !== payload.mentorRecommendation!.id);
          next.unshift(payload.mentorRecommendation!);
          return next;
        });
      }
      setStatusMessage(
        args.action === "approved"
          ? "Founder intake approved."
          : args.action === "needs_changes"
            ? "Founder intake marked for changes."
            : args.action === "rejected"
              ? "Founder intake rejected."
              : "Founder intake review reopened.",
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to update intake review.");
    } finally {
      setIntakeReviewBusyPortalId(null);
    }
  }

  async function handleResolveMentorRecommendation(args: {
    recommendationId: string;
    action: "accept" | "dismiss";
    mentorId?: string | null;
    note?: string | null;
  }) {
    setMentorRecommendationBusyId(args.recommendationId);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/accelerator/mentor-recommendations/${args.recommendationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: args.action,
          mentorId: args.mentorId ?? null,
          note: args.note ?? null,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        error?: string;
        mentorAccess?: SettingsMentorAccess | null;
        mentorAccessError?: string | null;
        recommendation?: AcceleratorMentorAssignmentRecommendationRecord;
      } | null;
      if (!response.ok || !payload?.recommendation) {
        throw new Error(payload?.error ?? "Failed to resolve mentor recommendation.");
      }

      setMentorRecommendations((current) => current.map((recommendation) => (
        recommendation.id === payload.recommendation!.id ? payload.recommendation! : recommendation
      )));
      applyAcceptedRecommendation(payload.recommendation, mentorMap, founderMap, setAssignments);
      if (payload.mentorAccess) {
        setMentorAccess((current) => {
          const next = current.filter((entry) => entry.mentorId !== payload.mentorAccess!.mentorId);
          next.push(payload.mentorAccess!);
          return next.sort((left, right) => left.mentorId.localeCompare(right.mentorId));
        });
      }
      setStatusMessage(readRecommendationStatusMessage(args.action, payload.mentorAccess, payload.mentorAccessError));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to resolve mentor recommendation.");
    } finally {
      setMentorRecommendationBusyId(null);
    }
  }

  return {
    handleResolveMentorRecommendation,
    handleUpdateIntakeReview,
  };
}

function applyAcceptedRecommendation(
  recommendation: AcceleratorMentorAssignmentRecommendationRecord,
  mentorMap: ReadonlyMap<string, SettingsMentor>,
  founderMap: ReadonlyMap<string, NonNullable<SettingsPageProps["founders"]>[number]>,
  setAssignments: SetState<SettingsAssignment[]>,
) {
  const assignmentId = recommendation.assignmentId;
  const acceptedMentorId = recommendation.acceptedMentorId;
  if (!assignmentId || !acceptedMentorId) return;

  const mentor = mentorMap.get(acceptedMentorId);
  const founder = founderMap.get(recommendation.portalId);
  if (!mentor || !founder) return;

  setAssignments((current) => sortMentorAssignments([
    ...current.filter((assignment) => assignment.id !== assignmentId),
    buildMentorAssignmentRecord({
      apiAssignment: {
        id: assignmentId,
        mentorId: mentor.mentorId,
        notes: recommendation.resolutionNote ?? null,
        portalId: founder.portalId,
        tenantId: mentor.tenantId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      founder,
      mentor,
    }),
  ]));
}

function readRecommendationStatusMessage(
  action: "accept" | "dismiss",
  mentorAccess: SettingsMentorAccess | null | undefined,
  mentorAccessError: string | null | undefined,
) {
  if (action !== "accept") {
    return "Mentor recommendation dismissed.";
  }
  if (mentorAccessError) {
    return "Mentor recommendation accepted. Workspace invite needs attention.";
  }
  if (mentorAccess?.status === "invite_pending") {
    return "Mentor recommendation accepted. Workspace invite sent.";
  }
  return "Mentor recommendation accepted.";
}
