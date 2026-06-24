import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";
import { availabilityMeta } from "./mentor-assignment-primitives";

export function MentorRegistryEmptyState() {
  return (
    <div
      style={{
        borderRadius: 20,
        border: "1px dashed #cbd5e1",
        background: "#f8fafc",
        padding: 18,
        color: "#475569",
        fontSize: 14,
        lineHeight: 1.7,
      }}
    >
      No mentors are in the registry yet. Add at least one mentor here so the cohort can move into assignment.
    </div>
  );
}

export function MentorRegistryMentorCard({ mentor }: { mentor: OperatorWorkspaceMentor }) {
  const status = availabilityMeta(mentor.availability);

  return (
    <article
      style={{
        borderRadius: 22,
        border: "1px solid #e7e5e4",
        background: "#fcfcfd",
        padding: 18,
        display: "grid",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 40,
              height: 40,
              borderRadius: 14,
              background: "#eef4fb",
              color: "#002A5C",
              fontSize: 13,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {buildInitials(mentor.mentorName)}
          </span>
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ color: "#111827", fontSize: 16, fontWeight: 700 }}>
              {mentor.mentorName}
            </div>
            <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>
              {mentor.email ?? "Email pending"}
            </div>
          </div>
        </div>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            borderRadius: 999,
            background: status.background,
            color: status.color,
            padding: "6px 12px",
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          {status.label}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MentorRegistryMetaBlock
          label="Profile"
          title={mentor.headline ?? "Mentor profile pending"}
          detail={mentor.compatibleStages.length > 0 ? mentor.compatibleStages.join(", ") : "Stage preferences pending"}
        />
        <MentorRegistryMetaBlock
          label="Coverage"
          title={`${mentor.assignmentCount} founder${mentor.assignmentCount === 1 ? "" : "s"} assigned`}
          detail={`Added ${formatDateLabel(mentor.updatedAt ?? mentor.createdAt)}`}
          suppressHydrationWarning
        />
      </div>
    </article>
  );
}

function MentorRegistryMetaBlock({
  detail,
  label,
  suppressHydrationWarning = false,
  title,
}: {
  detail: string;
  label: string;
  suppressHydrationWarning?: boolean;
  title: string;
}) {
  return (
    <div>
      <div style={{ color: "#64748b", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ marginTop: 6, color: "#111827", fontSize: 14, fontWeight: 600 }}>
        {title}
      </div>
      <div suppressHydrationWarning={suppressHydrationWarning} style={{ marginTop: 4, color: "#475569", fontSize: 13 }}>
        {detail}
      </div>
    </div>
  );
}

function buildInitials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (words.length === 0) return "MT";
  return words.map((word) => word[0]?.toUpperCase() ?? "").join("");
}

function formatDateLabel(value: string | null) {
  if (!value) return "Just now";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Just now";
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
