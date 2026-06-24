import { ArrowRight, Check, Loader2 } from "lucide-react";
import { AssignmentPill, availabilityMeta } from "@/components/dashboard/accelerator/onboarding/mentor-assignment-primitives";
import type { AcceleratorOnboardingFounderRosterRecord, OperatorWorkspaceMentorAssignment } from "@/lib/accelerator/operator-workspace";
import type { MentorAssignmentCandidate } from "@/components/dashboard/accelerator/onboarding/useMentorAssignmentStepState";

type Props = {
  availableMentors: readonly MentorAssignmentCandidate[];
  busyKey: string | null;
  foundersCount: number;
  mentorsCount: number;
  onAssign: () => Promise<void>;
  onRemoveAssignment: (assignment: OperatorWorkspaceMentorAssignment) => Promise<void>;
  onSelectMentor: (mentorId: string) => void;
  selectedAssignments: readonly OperatorWorkspaceMentorAssignment[];
  selectedFounder: AcceleratorOnboardingFounderRosterRecord | null;
  selectedMentorId: string;
};
export default function MentorAssignmentDetailPanel({
  availableMentors,
  busyKey,
  foundersCount,
  mentorsCount,
  onAssign,
  onRemoveAssignment,
  onSelectMentor,
  selectedAssignments,
  selectedFounder,
  selectedMentorId,
}: Props) {
  if (!selectedFounder) {
    return (
      <section
        style={{
          borderRadius: 22,
          border: "1px solid #e7e5e4",
          background: "#fcfcfd",
          padding: 18,
          display: "grid",
          gap: 16,
        }}
      >
        <div
          style={{
            borderRadius: 18,
            border: "1px dashed #cbd5e1",
            background: "#ffffff",
            padding: 18,
            color: "#475569",
            fontSize: 14,
            lineHeight: 1.7,
          }}
        >
          {foundersCount === 0
            ? "Accepted founders will appear here once Airtable intake has pushed them into the workspace."
            : "Choose a founder first to review coverage and assign a mentor."}
        </div>
      </section>
    );
  }
  const assignRequestKey = `assign:${selectedFounder.portalId}:${selectedMentorId}`;
  return (
    <section
      style={{
        borderRadius: 22,
        border: "1px solid #e7e5e4",
        background: "#fcfcfd",
        padding: 18,
        display: "grid",
        gap: 16,
      }}
    >
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ color: "#111827", fontSize: 18, fontWeight: 700 }}>
          {selectedFounder.founderName ?? selectedFounder.startupName}
        </div>
        <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>
          {selectedFounder.startupName}
          {selectedFounder.stage ? ` • ${selectedFounder.stage}` : ""}
        </div>
        <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
          {selectedFounder.founderEmail ?? "Founder email pending"}
        </div>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ color: "#111827", fontSize: 15, fontWeight: 700 }}>Current mentor coverage</div>
        <div className="flex flex-wrap gap-2">
          {selectedAssignments.length === 0 ? (
            <span style={{ color: "#475569", fontSize: 14 }}>
              No mentors assigned yet.
            </span>
          ) : selectedAssignments.map((assignment) => (
            <AssignmentPill
              key={assignment.id}
              busy={busyKey === `remove:${assignment.portalId}:${assignment.mentorId}`}
              label={assignment.mentorName}
              onRemove={() => void onRemoveAssignment(assignment)}
            />
          ))}
        </div>
      </div>
      <div
        style={{
          borderRadius: 20,
          border: "1px solid #e7e5e4",
          background: "#ffffff",
          padding: 16,
          display: "grid",
          gap: 12,
        }}
      >
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: "#111827", fontSize: 15, fontWeight: 700 }}>
            Choose a mentor
          </div>
          <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
            On mobile this stays stacked under the selected founder. On larger screens it becomes the detail pane.
          </div>
        </div>
        {mentorsCount === 0 ? (
          <div
            style={{
              borderRadius: 18,
              background: "#fff8eb",
              color: "#9a6700",
              padding: 14,
              fontSize: 14,
              lineHeight: 1.7,
            }}
          >
            No mentors are in the registry yet. Add mentors in the previous step, then return here to assign them.
          </div>
        ) : availableMentors.length === 0 ? (
          <div
            style={{
              borderRadius: 18,
              background: "#f8fafc",
              color: "#475569",
              padding: 14,
              fontSize: 14,
              lineHeight: 1.7,
            }}
          >
            Every mentor in the registry is already assigned to this founder.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {availableMentors.map((mentor) => {
              const selected = selectedMentorId === mentor.mentorId;
              const availability = availabilityMeta(mentor.availability);
              return (
                <button
                  key={mentor.mentorId}
                  type="button"
                  onClick={() => onSelectMentor(mentor.mentorId)}
                  style={{
                    textAlign: "left",
                    borderRadius: 18,
                    border: selected ? "1px solid #111827" : "1px solid #e7e5e4",
                    background: selected ? "#111827" : "#ffffff",
                    color: selected ? "#ffffff" : "#111827",
                    padding: 14,
                    display: "grid",
                    gap: 8,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>
                        {mentor.mentorName}
                      </div>
                      <div
                        style={{
                          color: selected ? "rgba(255,255,255,0.8)" : "#64748b",
                          fontSize: 13,
                          lineHeight: 1.6,
                        }}
                      >
                        {mentor.headline ?? mentor.email ?? "Mentor profile pending"}
                      </div>
                    </div>
                    <span
                      style={{
                        borderRadius: 999,
                        background: selected ? "rgba(255,255,255,0.12)" : availability.background,
                        color: selected ? "#ffffff" : availability.color,
                        padding: "6px 10px",
                        fontSize: 12,
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {availability.label}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <span
                      style={{
                        color: selected ? "rgba(255,255,255,0.8)" : "#475569",
                        fontSize: 12,
                      }}
                    >
                      {mentor.assignmentCount} founder{mentor.assignmentCount === 1 ? "" : "s"} currently assigned
                    </span>
                    {selected ? (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        <Check size={14} />
                        Ready to assign
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>Founder-first selection stays consistent across mobile, tablet, and desktop.</div>
          <button
            type="button"
            onClick={() => void onAssign()}
            disabled={!selectedMentorId || busyKey !== null}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[14px] px-4 text-[14px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              border: "none",
              background: "#111827",
            }}
          >
            {busyKey === assignRequestKey
              ? <Loader2 size={16} className="animate-spin" />
              : <ArrowRight size={16} />}
            Assign mentor
          </button>
        </div>
      </div>
    </section>
  );
}
