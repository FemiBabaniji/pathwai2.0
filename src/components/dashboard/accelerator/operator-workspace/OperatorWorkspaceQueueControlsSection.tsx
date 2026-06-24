"use client";

import { PathwaiButton, PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspaceInput } from "./PathwaiOperatorWorkspacePrimitives";
import type { FilterOption } from "./operator-workspace-queue-rail-shared";

function QueueControlGroup<T extends string>(args: {
  filters: readonly FilterOption<T>[];
  label: string;
  onFilterChange: (value: T) => void;
  selectedFilter: T;
}) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>{args.label}</div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(132px, 1fr))",
          gap: 8,
        }}
      >
        {args.filters.map((filter) => {
          const disabled = filter.count === 0 && args.selectedFilter !== filter.id;

          return (
            <PathwaiButton
              key={filter.id}
              block
              justify="space-between"
              colorway={args.selectedFilter === filter.id ? "accent" : "surface"}
              size="compact"
              disabled={disabled}
              onClick={() => args.onFilterChange(filter.id)}
              style={disabled ? { opacity: 0.56, cursor: "not-allowed" } : undefined}
            >
              {filter.label} · {filter.count}
            </PathwaiButton>
          );
        })}
      </div>
    </div>
  );
}

export default function OperatorWorkspaceQueueControlsSection<TAttention extends string, TStatus extends string>(args: {
  attentionFilter: TAttention;
  attentionFilters: readonly FilterOption<TAttention>[];
  filteredRecordCount: number;
  onAttentionFilterChange: (value: TAttention) => void;
  onSearchQueryChange: (value: string) => void;
  onStatusFilterChange: (value: TStatus) => void;
  searchQuery: string;
  statusFilter: TStatus;
  statusFilters: readonly FilterOption<TStatus>[];
}) {
  return (
    <div
      style={{
        padding: "18px 16px 14px",
        display: "grid",
        gap: 14,
        borderBottom: `1px solid ${pathwaiStyle.border.subtle}`,
      }}
    >
      <div style={{ display: "grid", gap: 12 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "flex-start",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                color: pathwaiStyle.palette.text,
                ...T.sectionTitle,
                fontSize: "clamp(20px, 1.6vw, 24px)",
                lineHeight: 1.04,
                textWrap: "balance",
              }}
            >
              Cohort attention queue
            </h2>
            <p
              style={{
                margin: 0,
                color: pathwaiStyle.palette.textMuted,
                ...T.cardBody,
                maxWidth: 360,
              }}
            >
              Search the cohort, narrow attention states, and open the next founder record needing operator action.
            </p>
          </div>
          <PathwaiTag tone={args.filteredRecordCount > 0 ? "accent" : "neutral"}>
            {args.filteredRecordCount} results
          </PathwaiTag>
        </div>

        <label style={{ display: "grid", gap: 8 }}>
          <span style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
            Search queue
          </span>
          <OperatorWorkspaceInput
            value={args.searchQuery}
            onChange={(event) => args.onSearchQueryChange(event.target.value)}
            placeholder="Search by founder, startup, or reason"
            style={{
              background: pathwaiStyle.palette.surface,
              borderColor: pathwaiStyle.border.strong,
            }}
          />
        </label>
      </div>

      <div
        style={{
          display: "grid",
          gap: 10,
          paddingTop: 10,
          borderTop: `1px solid ${pathwaiStyle.border.subtle}`,
        }}
      >
        <QueueControlGroup
          label="Status filters"
          filters={args.statusFilters}
          selectedFilter={args.statusFilter}
          onFilterChange={args.onStatusFilterChange}
        />
        <QueueControlGroup
          label="Attention filters"
          filters={args.attentionFilters}
          selectedFilter={args.attentionFilter}
          onFilterChange={args.onAttentionFilterChange}
        />
      </div>
    </div>
  );
}
