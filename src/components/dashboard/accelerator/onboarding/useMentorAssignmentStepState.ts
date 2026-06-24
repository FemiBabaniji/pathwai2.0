"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  AcceleratorOnboardingFounderRosterRecord,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
} from "@/lib/accelerator/operator-workspace";
import {
  buildMentorAssignmentRecord,
  createMentorAssignmentRequest,
  deleteMentorAssignmentRequest,
  groupMentorAssignmentsByPortalId,
  sortMentorAssignments,
} from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";

export type MentorAssignmentStepProps = {
  continueHref: string;
  continueLabel: string;
  founders: readonly AcceleratorOnboardingFounderRosterRecord[];
  id?: string;
  isComplete: boolean;
  mentors: readonly OperatorWorkspaceMentor[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
  onAssignmentsChange?: (assignments: readonly OperatorWorkspaceMentorAssignment[]) => void;
  onAssignmentsRefresh?: () => Promise<void>;
  tenantName: string;
};

export type MentorAssignmentCandidate = OperatorWorkspaceMentor & {
  assignmentCount: number;
};

export function useMentorAssignmentStepState({
  founders,
  mentorAssignments,
  mentors,
  onAssignmentsChange,
  onAssignmentsRefresh,
}: Pick<
  MentorAssignmentStepProps,
  "founders" | "mentorAssignments" | "mentors" | "onAssignmentsChange" | "onAssignmentsRefresh"
>) {
  const [coverageFilter, setCoverageFilter] = useState<"needs_coverage" | "all">(() => (
    founders.some((founder) => founder.assignmentCount === 0) ? "needs_coverage" : "all"
  ));
  const [selectedFounderId, setSelectedFounderId] = useState<string | null>(null);
  const [selectedMentorId, setSelectedMentorId] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const assignmentsByPortalId = useMemo(
    () => groupMentorAssignmentsByPortalId(mentorAssignments),
    [mentorAssignments],
  );
  const mentorMap = useMemo(
    () => new Map(mentors.map((mentor) => [mentor.mentorId, mentor] as const)),
    [mentors],
  );
  const foundersNeedingCoverage = useMemo(
    () => founders.filter((founder) => (assignmentsByPortalId.get(founder.portalId)?.length ?? 0) === 0),
    [assignmentsByPortalId, founders],
  );
  const visibleFounders = coverageFilter === "needs_coverage" ? foundersNeedingCoverage : founders;
  const selectedFounder = useMemo(() => (
    selectedFounderId
      ? founders.find((founder) => founder.portalId === selectedFounderId) ?? null
      : null
  ), [founders, selectedFounderId]);
  const selectedAssignments = useMemo(() => (
    selectedFounder
      ? assignmentsByPortalId.get(selectedFounder.portalId) ?? []
      : []
  ), [assignmentsByPortalId, selectedFounder]);

  const availableMentors = useMemo(() => {
    const assignmentCounts = new Map<string, number>();
    for (const assignment of mentorAssignments) {
      assignmentCounts.set(assignment.mentorId, (assignmentCounts.get(assignment.mentorId) ?? 0) + 1);
    }

    const selectedMentorIds = new Set(selectedAssignments.map((assignment) => assignment.mentorId));
    return mentors
      .map((mentor) => ({
        ...mentor,
        assignmentCount: assignmentCounts.get(mentor.mentorId) ?? 0,
      }))
      .filter((mentor) => !selectedMentorIds.has(mentor.mentorId))
      .sort((left, right) => (
        left.assignmentCount - right.assignmentCount
        || left.mentorName.localeCompare(right.mentorName)
        || left.mentorId.localeCompare(right.mentorId)
      ));
  }, [mentorAssignments, mentors, selectedAssignments]);

  const activeMentorCount = useMemo(
    () => mentors.filter((mentor) => mentor.availability === "available").length,
    [mentors],
  );

  useEffect(() => {
    if (coverageFilter === "needs_coverage" && visibleFounders.length === 0 && founders.length > 0) {
      setCoverageFilter("all");
    }
  }, [coverageFilter, founders.length, visibleFounders.length]);

  useEffect(() => {
    if (visibleFounders.length === 0) {
      setSelectedFounderId(null);
      return;
    }

    if (!selectedFounderId || !visibleFounders.some((founder) => founder.portalId === selectedFounderId)) {
      setSelectedFounderId(visibleFounders[0]?.portalId ?? null);
    }
  }, [selectedFounderId, visibleFounders]);

  useEffect(() => {
    setSelectedMentorId("");
  }, [selectedFounderId, mentorAssignments.length]);

  async function handleAssignMentor() {
    if (!selectedFounder || !selectedMentorId) return;

    const requestKey = `assign:${selectedFounder.portalId}:${selectedMentorId}`;
    setBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const payload = await createMentorAssignmentRequest({
        mentorId: selectedMentorId,
        portalId: selectedFounder.portalId,
      });
      const mentor = mentorMap.get(selectedMentorId);
      if (!mentor) {
        throw new Error("Unable to resolve the selected mentor.");
      }

      const nextAssignments = sortMentorAssignments([
        ...mentorAssignments.filter((entry) => !(
          entry.portalId === selectedFounder.portalId
          && entry.mentorId === selectedMentorId
        )),
        buildMentorAssignmentRecord({
          apiAssignment: payload.assignment,
          founder: selectedFounder,
          mentor,
        }),
      ]);

      onAssignmentsChange?.(nextAssignments);
      setSelectedMentorId("");
      setStatusMessage(
        payload.mentorAccessError
          ? `Mentor assigned to ${selectedFounder.founderName ?? selectedFounder.startupName}. Workspace invite needs attention.`
          : payload.mentorAccess?.status === "invite_pending"
            ? `Mentor assigned to ${selectedFounder.founderName ?? selectedFounder.startupName}. Workspace invite sent.`
            : `Mentor assigned to ${selectedFounder.founderName ?? selectedFounder.startupName}.`,
      );

      if (onAssignmentsRefresh) {
        void onAssignmentsRefresh().catch(() => {
          setErrorMessage("Assignment saved, but live onboarding totals could not refresh yet.");
        });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to assign mentor.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveAssignment(assignment: OperatorWorkspaceMentorAssignment) {
    const requestKey = `remove:${assignment.portalId}:${assignment.mentorId}`;
    setBusyKey(requestKey);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      await deleteMentorAssignmentRequest({
        mentorId: assignment.mentorId,
        portalId: assignment.portalId,
      });

      const nextAssignments = sortMentorAssignments(
        mentorAssignments.filter((entry) => !(
          entry.portalId === assignment.portalId
          && entry.mentorId === assignment.mentorId
        )),
      );
      onAssignmentsChange?.(nextAssignments);
      setStatusMessage(`Removed ${assignment.mentorName} from ${assignment.founderName ?? assignment.startupName}.`);

      if (onAssignmentsRefresh) {
        void onAssignmentsRefresh().catch(() => {
          setErrorMessage("Assignment removed, but live onboarding totals could not refresh yet.");
        });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to remove mentor assignment.");
    } finally {
      setBusyKey(null);
    }
  }

  return {
    activeMentorCount,
    assignmentsByPortalId,
    availableMentors,
    busyKey,
    coverageFilter,
    errorMessage,
    foundersNeedingCoverage,
    handleAssignMentor,
    handleRemoveAssignment,
    selectedAssignments,
    selectedFounder,
    selectedFounderId,
    selectedMentorId,
    setCoverageFilter,
    setSelectedFounderId,
    setSelectedMentorId,
    statusMessage,
    visibleFounders,
  };
}
