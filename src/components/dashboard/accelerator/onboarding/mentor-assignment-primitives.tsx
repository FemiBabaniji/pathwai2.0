import { Loader2, X } from "lucide-react";
import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";

export function availabilityMeta(availability: OperatorWorkspaceMentor["availability"]) {
  if (availability === "paused") {
    return {
      background: "#fff8eb",
      color: "#9a6700",
      label: "Paused",
    };
  }

  if (availability === "limited") {
    return {
      background: "#eff6ff",
      color: "#1d4ed8",
      label: "Pending",
    };
  }

  return {
    background: "#f0fdf4",
    color: "#166534",
    label: "Active",
  };
}

export function MetricCard({
  label,
  tone = "default",
  value,
}: {
  label: string;
  tone?: "default" | "success" | "warning";
  value: string;
}) {
  const colors = tone === "success"
    ? { background: "#f0fdf4", color: "#166534" }
    : tone === "warning"
      ? { background: "#fff8eb", color: "#9a6700" }
      : { background: "#f8fafc", color: "#0f172a" };

  return (
    <div
      style={{
        borderRadius: 18,
        background: colors.background,
        padding: "14px 16px",
      }}
    >
      <div
        style={{
          color: "#64748b",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 8,
          color: colors.color,
          fontSize: 28,
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
    </div>
  );
}

export function AssignmentPill({
  busy,
  label,
  onRemove,
}: {
  busy?: boolean;
  label: string;
  onRemove?: () => void;
}) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        borderRadius: 999,
        border: "1px solid #d6d3d1",
        background: "#ffffff",
        color: "#111827",
        padding: "7px 12px",
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      {label}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Remove ${label}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
            background: "transparent",
            color: "#64748b",
            cursor: busy ? "wait" : "pointer",
            padding: 0,
          }}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
        </button>
      ) : null}
    </span>
  );
}
