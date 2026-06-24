"use client";

import { PathwaiTag } from "@/components/pathwai";
import type { OperatorWorkspaceRecord } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildSeverityTagTone,
  buildStatusLabel,
  buildStatusTagTone,
  formatCompactDate,
  formatReasonKindLabel,
} from "./format";
import {
  OperatorWorkspaceCardButton,
  OperatorWorkspaceEmptyState,
  OperatorWorkspaceRefinementMeta,
} from "./PathwaiOperatorWorkspacePrimitives";
import { buildQueueRowStyles } from "./operator-workspace-queue-rail-shared";

export default function OperatorWorkspaceQueueResultsSection(args: {
  activeAttentionLabel: string;
  activeQueueRefinements: readonly string[];
  activeStatusLabel: string;
  filteredRecords: readonly OperatorWorkspaceRecord[];
  hasActiveQueueRefinement: boolean;
  onSelectPortal: (portalId: string) => void;
  resultCountLabel: string;
  selectedPortalId: string | null;
}) {
  return (
    <>
      <div style={{ padding: "12px 16px 0", display: "grid", gap: 10 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "flex-end",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 4 }}>
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>Queue results</div>
            <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 16 }}>
              {args.resultCountLabel}
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "flex-end" }}>
            <PathwaiTag tone="neutral">{args.activeStatusLabel}</PathwaiTag>
            <PathwaiTag tone="neutral">{args.activeAttentionLabel}</PathwaiTag>
          </div>
        </div>
      </div>

      <div style={{ padding: "10px 16px 16px", display: "grid", gap: 0 }}>
        {args.filteredRecords.length > 0 ? (
          <div
            style={{
              display: "grid",
              borderTop: `1px solid ${pathwaiStyle.border.strong}`,
              borderBottom: `1px solid ${pathwaiStyle.border.subtle}`,
            }}
          >
            {args.filteredRecords.map((record, index) => {
              const selected = record.portalId === args.selectedPortalId;
              const topReason = record.attentionReasons[0] ?? null;

              return (
                <OperatorWorkspaceCardButton
                  key={record.portalId}
                  selected={selected}
                  onClick={() => args.onSelectPortal(record.portalId)}
                  style={buildQueueRowStyles({ index, selected })}
                >
                  <div style={{ display: "grid", gap: 12 }}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "auto minmax(0, 1fr) auto",
                        gap: 12,
                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          color: selected ? pathwaiStyle.palette.plum : pathwaiStyle.palette.textSoft,
                          ...T.monoLabel,
                          paddingTop: 2,
                        }}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </div>

                      <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 17 }}>
                          {record.startupName}
                        </div>
                        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                          {record.founderName ?? "Founder profile pending"}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "flex-end" }}>
                        {selected ? <PathwaiTag tone="accent">Active record</PathwaiTag> : null}
                        <PathwaiTag tone={buildStatusTagTone(record.status)}>
                          {buildStatusLabel(record.status)}
                        </PathwaiTag>
                      </div>
                    </div>

                    <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
                      {topReason?.summary ?? "No active attention reasons."}
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      <PathwaiTag tone="neutral">Updated {formatCompactDate(record.lastActivityAt)}</PathwaiTag>
                      <PathwaiTag tone="neutral">{record.readinessLabel ?? "Readiness pending"}</PathwaiTag>
                      {topReason ? (
                        <PathwaiTag tone={buildSeverityTagTone(topReason.severity)}>
                          {formatReasonKindLabel(topReason.kind)}
                        </PathwaiTag>
                      ) : null}
                      {record.pendingProposalCount > 0 ? (
                        <PathwaiTag tone="accent">
                          {record.pendingProposalCount} proposal review{record.pendingProposalCount === 1 ? "" : "s"}
                        </PathwaiTag>
                      ) : null}
                    </div>
                  </div>
                </OperatorWorkspaceCardButton>
              );
            })}
          </div>
        ) : (
          <OperatorWorkspaceEmptyState
            title={args.hasActiveQueueRefinement
              ? "No founders match this queue view."
              : "No founder records are available yet."}
            body={args.hasActiveQueueRefinement
              ? "Clear or loosen the active search and filters to bring the attention queue back into view."
              : "New founder records will appear here once the cohort snapshot includes operator-ready profiles."}
            meta={args.activeQueueRefinements.length > 0 ? (
              <OperatorWorkspaceRefinementMeta labels={args.activeQueueRefinements} />
            ) : undefined}
          />
        )}
      </div>
    </>
  );
}
