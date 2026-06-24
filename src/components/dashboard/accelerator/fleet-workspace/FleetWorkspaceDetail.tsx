"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PathwaiButton,
  PathwaiButtonRow,
  PathwaiFrame,
  PathwaiTag,
} from "@/components/pathwai";
import { buildAcceleratorPortalHref } from "@/lib/accelerator/preview";
import type {
  AcceleratorFleetWorkspaceFleet,
  AcceleratorFleetWorkspacePortal,
} from "@/lib/accelerator/fleet-workspace/types";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildReadinessTagTone,
  formatActivityTimestamp,
  formatTemplatePinCount,
  formatTimestamp,
} from "./format";

export function FleetWorkspaceDetail(args: {
  canManagePortals?: boolean;
  selectedFleet: AcceleratorFleetWorkspaceFleet | null;
  tenantSlug?: string | null;
  visiblePortals: AcceleratorFleetWorkspacePortal[];
}) {
  const isAlumniFleet = args.selectedFleet?.semanticRole === "alumni_archive" || args.selectedFleet?.slug === "alumni";
  const metadata = args.selectedFleet
    ? [
        { label: "Program", value: args.selectedFleet.program ?? "Pending" },
        { label: "Cohort", value: args.selectedFleet.cohort ?? "Pending" },
        { label: "Startups", value: String(args.selectedFleet.portalCount) },
        { label: "Template pins", value: String(args.selectedFleet.templateVersionIds.length || 1) },
      ]
    : [
        { label: "Program", value: "Unassigned" },
        { label: "Cohort", value: "Unassigned" },
        { label: "Startups", value: String(args.visiblePortals.length) },
        { label: "Template pins", value: "1" },
      ];

  return (
    <div className="overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white shadow-[0_1px_0_rgba(27,27,24,0.02),0_4px_16px_rgba(27,27,24,0.04)]">
      <div className="border-b border-[rgba(27,27,24,0.08)] px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              {isAlumniFleet ? "Alumni archive" : "Fleet detail"}
            </div>
            <div className="mt-1 text-[22px] font-medium tracking-[-0.025em] text-[#1B1B18] sm:text-[26px]">
              {args.selectedFleet ? args.selectedFleet.name : "Unassigned portfolios"}
            </div>
            <div className="mt-2 max-w-[620px] text-[13px] leading-[1.6] text-[#87857C]">
              {args.selectedFleet
                ? isAlumniFleet
                  ? "Graduated startups live here after leaving the active cohort roster."
                  : `${formatTemplatePinCount(args.selectedFleet.templateVersionIds.length)} visible in this cohort.`
                : "Portfolios without an assigned cohort still keep template lineage and readiness visible."}
            </div>
          </div>

          {args.selectedFleet ? (
            <PathwaiTag tone="neutral">
              {args.selectedFleet.portalCount} startups
            </PathwaiTag>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 border-b border-[rgba(27,27,24,0.08)] px-4 py-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-5">
        {metadata.map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 py-3"
          >
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              {item.label}
            </div>
            <div className="mt-1 text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 py-4 sm:px-5">
        {args.visiblePortals.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(27,27,24,0.12)] bg-[#FBFBFA] px-4 py-4">
            <div className="text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
              {isAlumniFleet ? "No startups have graduated into alumni yet." : "No startup portfolios are assigned to this fleet yet."}
            </div>
            <div className="mt-1 text-[12.5px] leading-[1.6] text-[#87857C]">
              {isAlumniFleet
                ? "Use the graduate action on an active cohort record to move its portal into the alumni archive."
                : "New accelerator portals will appear here as soon as they are assigned to this cohort."}
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            {args.visiblePortals.map((portal) => (
              <FleetWorkspacePortfolioCard
                canGraduate={Boolean(args.canManagePortals && args.tenantSlug && !isAlumniFleet)}
                key={portal.id}
                portal={portal}
                tenantSlug={args.tenantSlug ?? null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FleetWorkspacePortfolioCard(args: {
  canGraduate: boolean;
  portal: AcceleratorFleetWorkspacePortal;
  tenantSlug: string | null;
}) {
  const router = useRouter();
  const { portal } = args;
  const [graduationError, setGraduationError] = useState<string | null>(null);
  const [graduating, setGraduating] = useState(false);
  const metadata = [
    { label: "Template", value: portal.templateName ?? "Startup Portfolio" },
    { label: "Version", value: portal.templateVersionId ?? "Unpinned" },
    { label: "Stage", value: portal.stage ?? "Unspecified" },
    { label: "Updated", value: formatTimestamp(portal.updatedAt) },
  ];

  async function handleGraduateToAlumni() {
    if (!args.tenantSlug) {
      setGraduationError("Tenant context is missing for this graduation action.");
      return;
    }

    if (typeof window !== "undefined" && !window.confirm(`Move ${portal.name} to the Alumni fleet?`)) {
      return;
    }

    setGraduating(true);
    setGraduationError(null);

    try {
      const response = await fetch(`/api/accelerator/portals/${portal.id}/graduate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantSlug: args.tenantSlug,
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to graduate startup into alumni.");
      }

      router.refresh();
    } catch (error) {
      setGraduationError(error instanceof Error ? error.message : "Failed to graduate startup into alumni.");
    } finally {
      setGraduating(false);
    }
  }

  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] p-[14px] shadow-[0_1px_0_rgba(27,27,24,0.02)]">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 8, minWidth: 0, flex: 1 }}>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 18 }}>
            {portal.name}
          </div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, maxWidth: 760 }}>
            {portal.oneLiner ?? "Startup summary pending intake completion."}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <PathwaiTag tone={buildReadinessTagTone(portal.readinessLabel)}>
            {portal.readinessLabel}
            {portal.readinessScore !== null ? ` · ${portal.readinessScore}%` : ""}
          </PathwaiTag>
          <PathwaiTag tone={portal.published ? "success" : "warning"}>
            {portal.published ? "Published" : "Draft"}
          </PathwaiTag>
        </div>
      </div>

      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(132px, 1fr))", marginTop: 14 }}>
        {metadata.map((item) => (
          <div
            key={`${portal.id}-${item.label}`}
            style={{
              minWidth: 120,
              display: "grid",
              gap: 4,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid rgba(27,27,24,0.08)",
              background: "#FFFFFF",
            }}
          >
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
              {item.label}
            </div>
            <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {portal.recentFounderActivity.length > 0 ? (
        <div
          style={{
            marginTop: 14,
            padding: "12px",
            display: "grid",
            gap: 8,
            borderRadius: 10,
            border: "1px solid rgba(27,27,24,0.08)",
            background: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
              Recent founder updates
            </div>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
              {formatActivityTimestamp(portal.lastFounderActivityAt)}
            </div>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {portal.recentFounderActivity.map((activity, index) => (
              <div
                key={`${portal.id}-${activity.eventType}-${activity.at ?? "recent"}-${index}`}
                style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}
              >
                {activity.summary}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 14 }}>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, maxWidth: 620 }}>
          {portal.recentFounderActivity.length > 0
            ? "Operator view now includes the founder's latest saved profile changes."
            : "No founder-side updates have been recorded yet."}
        </div>

        <PathwaiButtonRow gap={8} align="flex-start">
          <PathwaiButton
            href={buildAcceleratorPortalHref({
              portalSlug: portal.slug,
            })}
            colorway="surface"
            size="compact"
          >
            Open founder portal
          </PathwaiButton>
          {args.canGraduate ? (
            <PathwaiButton
              colorway="accent"
              disabled={graduating}
              onClick={() => void handleGraduateToAlumni()}
              size="compact"
            >
              {graduating ? "Graduating..." : "Graduate to Alumni"}
            </PathwaiButton>
          ) : null}
        </PathwaiButtonRow>
      </div>

      {graduationError ? (
        <PathwaiFrame tone="warningSoft" style={{ padding: "12px", marginTop: 12 }}>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
            {graduationError}
          </div>
        </PathwaiFrame>
      ) : null}
    </div>
  );
}
