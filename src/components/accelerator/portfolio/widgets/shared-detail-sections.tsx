"use client";

import type { CSSProperties, ReactNode } from "react";
import { PathwaiFrame } from "@/components/pathwai";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type {
  PortfolioDetailSection,
  PortfolioWidgetGapSignal,
} from "@/lib/accelerator/portfolio";

function signalTone(
  signal: PortfolioWidgetGapSignal,
  theme: ReturnType<typeof useAcceleratorPortalSkin>["theme"],
): CSSProperties {
  if (signal.severity === "high") {
    return {
      border: `1px solid ${theme.border.subtle}`,
      background: "#f3e2d5",
      color: "#7a4a35",
    };
  }

  if (signal.severity === "medium") {
    return {
      border: `1px solid ${theme.border.subtle}`,
      background: theme.palette.amberSoft,
      color: theme.palette.plum,
    };
  }

  return {
    border: `1px solid ${theme.border.subtle}`,
    background: theme.palette.sageSoft,
    color: theme.palette.sage,
  };
}

export function DetailSections({
  sections,
  editingNotes,
  provenanceNotes,
  gapSignals,
  aside,
}: {
  sections: readonly PortfolioDetailSection[];
  editingNotes?: readonly string[];
  provenanceNotes?: readonly string[];
  gapSignals?: readonly PortfolioWidgetGapSignal[];
  aside?: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <DetailSectionList sections={sections} />
      <DetailAsideColumn
        aside={aside}
        editingNotes={editingNotes}
        gapSignals={gapSignals}
        provenanceNotes={provenanceNotes}
      />
    </div>
  );
}

function DetailSectionList({ sections }: { sections: readonly PortfolioDetailSection[] }) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {sections.map((section) => (
        <PathwaiFrame
          key={section.label}
          tone="surface"
          theme={theme}
          style={{
            padding: "16px 18px",
            border: "none",
            background: theme.palette.surface,
            boxShadow: "none",
            borderRadius: 18,
          }}
        >
          <div
            style={{
              color: theme.palette.textSoft,
              fontFamily: "var(--font-inter)",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            {section.label}
          </div>
          <DetailSectionSourceLabel sourceLabel={section.sourceLabel} />
          <DetailSectionValues section={section} />
        </PathwaiFrame>
      ))}
    </div>
  );
}

function DetailSectionSourceLabel({ sourceLabel }: { sourceLabel?: string | null }) {
  const { theme } = useAcceleratorPortalSkin();
  if (!sourceLabel) return null;

  return (
    <div
      style={{
        marginTop: 6,
        color: theme.palette.textSoft,
        fontFamily: "var(--font-inter)",
        fontSize: 13,
        fontWeight: 400,
        lineHeight: 1.5,
      }}
    >
      {sourceLabel}
    </div>
  );
}

function DetailSectionValues({ section }: { section: PortfolioDetailSection }) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
      {section.values.map((value) => (
        <PathwaiFrame
          key={value}
          tone={section.tone === "muted" ? "muted" : "soft"}
          theme={theme}
          style={{
            padding: "10px 12px",
            color: section.tone === "muted" ? theme.palette.textMuted : theme.palette.text,
            fontFamily: "var(--font-inter)",
            fontSize: 14,
            fontWeight: 400,
            lineHeight: 1.56,
            border: `1px solid ${theme.border.subtle}`,
            boxShadow: "none",
          }}
        >
          {value}
        </PathwaiFrame>
      ))}
    </div>
  );
}

function DetailAsideColumn({
  aside,
  editingNotes,
  gapSignals,
  provenanceNotes,
}: {
  aside?: ReactNode;
  editingNotes?: readonly string[];
  gapSignals?: readonly PortfolioWidgetGapSignal[];
  provenanceNotes?: readonly string[];
}) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {aside}
      <GuidanceNotes gapSignals={gapSignals} />
      <TextNotes label="Editing notes" notes={editingNotes} />
      <TextNotes label="Provenance notes" muted notes={provenanceNotes} />
    </div>
  );
}

function GuidanceNotes({ gapSignals }: { gapSignals?: readonly PortfolioWidgetGapSignal[] }) {
  const { theme } = useAcceleratorPortalSkin();
  if (!gapSignals?.length) return null;

  return (
    <DetailNotesPanel label="Guidance">
      {gapSignals.map((signal) => (
        <div
          key={`${signal.dimension}:${signal.reason}`}
          style={{
            borderRadius: 12,
            padding: "10px 12px",
            fontFamily: "var(--font-inter)",
            fontSize: 13,
            fontWeight: 400,
            lineHeight: 1.58,
            ...signalTone(signal, theme),
          }}
        >
          <div className="font-semibold">{signal.reason}</div>
          <div className="mt-1">{signal.suggestedAction}</div>
        </div>
      ))}
    </DetailNotesPanel>
  );
}

function TextNotes({
  label,
  muted,
  notes,
}: {
  label: string;
  muted?: boolean;
  notes?: readonly string[];
}) {
  if (!notes) return null;

  return (
    <DetailNotesPanel label={label}>
      {notes.map((note) => (
        <DetailNote key={note} muted={muted} note={note} />
      ))}
    </DetailNotesPanel>
  );
}

function DetailNotesPanel({ children, label }: { children: ReactNode; label: string }) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <PathwaiFrame
      tone="surface"
      theme={theme}
      style={{
        padding: "16px 18px",
        border: `1px solid ${theme.border.subtle}`,
        background: theme.palette.surface,
        boxShadow: "none",
      }}
    >
      <div
        style={{
          color: theme.palette.textSoft,
          fontFamily: "var(--font-inter)",
          fontSize: 11,
          fontWeight: 500,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        {children}
      </div>
    </PathwaiFrame>
  );
}

function DetailNote({ muted, note }: { muted?: boolean; note: string }) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <PathwaiFrame
      tone={muted ? "muted" : "soft"}
      theme={theme}
      style={{
        padding: "10px 12px",
        color: muted ? theme.palette.textMuted : theme.palette.text,
        fontFamily: "var(--font-inter)",
        fontSize: 14,
        fontWeight: 400,
        lineHeight: 1.56,
        border: `1px solid ${theme.border.subtle}`,
        boxShadow: "none",
      }}
    >
      {note}
    </PathwaiFrame>
  );
}
