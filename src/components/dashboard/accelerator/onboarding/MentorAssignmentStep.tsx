"use client";

import { Users } from "lucide-react";
import AssignmentSummary from "@/components/dashboard/accelerator/onboarding/AssignmentSummary";
import MentorAssignmentDetailPanel from "@/components/dashboard/accelerator/onboarding/MentorAssignmentDetailPanel";
import MentorAssignmentFounderPanel from "@/components/dashboard/accelerator/onboarding/MentorAssignmentFounderPanel";
import MentorAssignmentOverview from "@/components/dashboard/accelerator/onboarding/MentorAssignmentOverview";
import {
  useMentorAssignmentStepState,
  type MentorAssignmentStepProps,
} from "@/components/dashboard/accelerator/onboarding/useMentorAssignmentStepState";

export {
  buildMentorAssignmentRecord,
  createMentorAssignmentRequest,
  deleteMentorAssignmentRequest,
  groupMentorAssignmentsByPortalId,
  sortMentorAssignments,
  type MentorAssignmentApiRecord,
  type MentorAssignmentFounderRecord,
  type MentorAssignmentMentorRecord,
  type MentorAssignmentMutationResponse,
  type MentorAssignmentRecord,
} from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";

export default function MentorAssignmentStep({
  continueHref,
  continueLabel,
  founders,
  id,
  isComplete,
  mentors,
  mentorAssignments,
  onAssignmentsChange,
  onAssignmentsRefresh,
  tenantName,
}: MentorAssignmentStepProps) {
  const state = useMentorAssignmentStepState({
    founders,
    mentorAssignments,
    mentors,
    onAssignmentsChange,
    onAssignmentsRefresh,
  });

  return (
    <section
      id={id}
      style={{
        borderRadius: 28,
        border: "1px solid #e7e5e4",
        background: "#ffffff",
        padding: 24,
        boxShadow: "0 16px 32px rgba(15, 23, 42, 0.05)",
        display: "grid",
        gap: 18,
      }}
    >
      <MentorAssignmentOverview
        activeMentorCount={state.activeMentorCount}
        assignmentCount={mentorAssignments.length}
        errorMessage={state.errorMessage}
        foundersNeedingCoverageCount={state.foundersNeedingCoverage.length}
        mentorCount={mentors.length}
        statusMessage={state.statusMessage}
        tenantName={tenantName}
      />

      <div className="grid gap-5 md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.1fr)_minmax(280px,0.82fr)]" style={{ alignItems: "start" }}>
        <MentorAssignmentFounderPanel
          assignmentsByPortalId={state.assignmentsByPortalId}
          coverageFilter={state.coverageFilter}
          onChangeCoverageFilter={state.setCoverageFilter}
          onSelectFounder={state.setSelectedFounderId}
          selectedFounderId={state.selectedFounderId}
          visibleFounders={state.visibleFounders}
        />

        <MentorAssignmentDetailPanel
          availableMentors={state.availableMentors}
          busyKey={state.busyKey}
          foundersCount={founders.length}
          mentorsCount={mentors.length}
          onAssign={state.handleAssignMentor}
          onRemoveAssignment={state.handleRemoveAssignment}
          onSelectMentor={state.setSelectedMentorId}
          selectedAssignments={state.selectedAssignments}
          selectedFounder={state.selectedFounder}
          selectedMentorId={state.selectedMentorId}
        />

        <div className="md:col-span-2 xl:col-span-1">
          <AssignmentSummary
            continueHref={continueHref}
            continueLabel={continueLabel}
            founders={founders}
            isComplete={isComplete}
            mentors={mentors}
            mentorAssignments={mentorAssignments}
            selectedFounderId={state.selectedFounderId}
          />
        </div>
      </div>

      <div
        style={{
          borderRadius: 18,
          border: "1px solid #e7e5e4",
          background: "#f8fafc",
          padding: 16,
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
        }}
      >
        <Users size={18} style={{ color: "#111827", flexShrink: 0, marginTop: 2 }} />
        <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.7 }}>
          The first assignment unlocks the workspace handoff, but this onboarding step keeps unresolved founders visible so the
          admin can return and finish mentor coverage later without losing the live tenant-scoped assignment state.
        </div>
      </div>
    </section>
  );
}
