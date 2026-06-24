"use client";

import { useState } from "react";
import { AcceleratorMobileNavigationTrigger } from "@/components/dashboard/accelerator/sidebar/AcceleratorMobileNavigationTrigger";
import { useAcceleratorWorkspaceNavigation } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceNavigationContext";
import {
  PathwaiButton,
  PathwaiButtonRow,
  PathwaiFrame,
  PathwaiKicker,
  PathwaiTag,
  PathwaiSectionHeader,
  PathwaiStatsStrip,
} from "@/components/pathwai";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildTenantHealthTagTone,
  formatDurationHours,
  formatDurationMinutes,
  formatPercentage,
  formatScore,
  formatTimestamp,
} from "./format";

function formatCountLabel(value: number, singular: string, plural = `${singular}s`) {
  return `${value} ${value === 1 ? singular : plural}`;
}

function buildJobLagLabel(snapshot: OperatorWorkspaceSnapshot) {
  const summary = snapshot.tenantHealthSummary?.jobLag;
  if (!summary) return "Job lag · Pending";
  if (summary.failedCount > 0 || summary.deadLetterCount > 0) {
    return `Job lag · ${formatCountLabel(summary.failedCount + summary.deadLetterCount, "failure")}`;
  }
  if (summary.stuckCount > 0) {
    return `Job lag · ${formatCountLabel(summary.stuckCount, "stuck job")}`;
  }
  if (summary.overdueCount > 0) {
    return `Job lag · ${formatDurationMinutes(summary.maxLagMinutes)} behind`;
  }
  return "Job lag · Current";
}

function buildProjectionDriftLabel(snapshot: OperatorWorkspaceSnapshot) {
  const summary = snapshot.tenantHealthSummary?.projectionDrift;
  if (!summary) return "Projection drift · Pending";
  if (summary.gapMinutes !== null && summary.gapMinutes > 0) {
    return `Projection drift · ${formatDurationMinutes(summary.gapMinutes)} behind`;
  }
  if (!summary.projectionGeneratedAt) {
    return "Projection drift · Pending";
  }
  return "Projection drift · Current";
}

function buildDocumentIndexLabel(snapshot: OperatorWorkspaceSnapshot) {
  const summary = snapshot.tenantHealthSummary?.documentIndexing;
  if (!summary) return "Doc indexing · Pending";
  if (summary.errorCount > 0) {
    return `Doc indexing · ${formatCountLabel(summary.errorCount, "error")}`;
  }
  if (summary.pendingCount + summary.processingCount > 0) {
    return `Doc indexing · ${formatCountLabel(summary.pendingCount + summary.processingCount, "active doc")}`;
  }
  if (summary.readyCount > 0) {
    return `Doc indexing · ${formatCountLabel(summary.readyCount, "ready doc")}`;
  }
  return "Doc indexing · No docs";
}

export function OperatorWorkspaceHeader(args: {
  directoryHref?: string | null;
  fleetHref?: string | null;
  onOpenNavigation?: () => void;
  showNavigationTrigger?: boolean;
  surfaceMode?: "workspace" | "operator_console";
  snapshot: OperatorWorkspaceSnapshot;
}) {
  const [systemOpen, setSystemOpen] = useState(false);
  const navigation = useAcceleratorWorkspaceNavigation();
  const analyticsSummary = args.snapshot.analyticsSummary;
  const connectionSummary = args.snapshot.connectionSummary;
  const tenantHealthSummary = args.snapshot.tenantHealthSummary ?? null;
  const rolloutSummary = args.snapshot.rolloutSummary;
  const attentionCount = args.snapshot.records.filter((record) => record.status === "needs_attention" || record.status === "blocked").length;
  const pausedFeatureCount = rolloutSummary
    ? Object.values(rolloutSummary.rollout.features).filter((feature) => !feature.enabled).length
    : 0;
  const runningExperimentCount = rolloutSummary
    ? rolloutSummary.rollout.experimentControls.filter((control) => control.status === "running").length
    : 0;
  const networkHealthEnabled = rolloutSummary?.rollout.features.network_health_dashboard.enabled ?? true;
  const analyticsSummaryLine = analyticsSummary
    ? `Analytics refreshed ${formatTimestamp(analyticsSummary.generatedAt)}.`
    : "Analytics snapshot pending.";
  const systemSummary = [
    `${args.snapshot.records.length} founder record${args.snapshot.records.length === 1 ? "" : "s"}`,
    `${attentionCount} need${attentionCount === 1 ? "s" : ""} attention`,
    connectionSummary ? `${connectionSummary.health.overallStatus.replace(/_/g, " ")} journey state` : null,
    pausedFeatureCount > 0 ? `${pausedFeatureCount} feature pause${pausedFeatureCount === 1 ? "" : "s"}` : "No feature pauses",
    analyticsSummaryLine,
  ].filter(Boolean).join(" · ");
  const isOperatorConsole = args.surfaceMode === "operator_console";
  const showNavigationTrigger = args.showNavigationTrigger ?? navigation?.showNavigationTrigger ?? false;
  const resolvedOpenNavigation = args.onOpenNavigation ?? navigation?.onOpenNavigation;

  return (
    <PathwaiFrame
      tone="surface"
      style={{
        padding: "18px",
        display: "grid",
        gap: 14,
      }}
    >
      <div style={{ display: "grid", gap: 14 }}>
        {showNavigationTrigger && resolvedOpenNavigation ? (
          <div style={{ display: "flex" }}>
            <AcceleratorMobileNavigationTrigger onClick={resolvedOpenNavigation} />
          </div>
        ) : null}

        <PathwaiSectionHeader
          eyebrow={isOperatorConsole ? "Campaigns and mentor operations" : "Founder operator workspace"}
          title={args.snapshot.tenantName}
          body={isOperatorConsole
            ? "Faizah's operator surface stays intentionally narrow: campaigns and mentor tagging live here, while founder discovery stays in the member directory."
            : "One internal surface for profile quality, proposal review, founder follow-up, and tenant-controller recommendations. Queue logic stays in the shared operator snapshot instead of being rebuilt in the UI."}
          bodyMaxWidth={480}
          titleSize="clamp(24px, 2.5vw, 34px)"
        />

        <PathwaiButtonRow gap={8}>
          {args.directoryHref ? (
            <PathwaiButton href={args.directoryHref} colorway="accent" size="compact">
              {isOperatorConsole ? "Open member directory" : "Open directory"}
            </PathwaiButton>
          ) : null}
          {args.fleetHref && !isOperatorConsole ? (
            <PathwaiButton href={args.fleetHref} colorway="surface" size="compact">
              Cohort fleet view
            </PathwaiButton>
          ) : null}
        </PathwaiButtonRow>

        {isOperatorConsole ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <PathwaiTag tone="accent">Campaign batches</PathwaiTag>
            <PathwaiTag tone="neutral">Mentor registry</PathwaiTag>
            <PathwaiTag tone="neutral">Queue-driven assignment</PathwaiTag>
            <PathwaiTag tone="neutral">Directory stays separate</PathwaiTag>
          </div>
        ) : null}
      </div>

      <PathwaiFrame
        tone={systemOpen ? "accentSoft" : "soft"}
        style={{
          padding: "14px 16px",
          display: "grid",
          gap: systemOpen ? 16 : 10,
        }}
      >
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
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>System</div>
            <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, maxWidth: 760 }}>
              {systemSummary}
            </div>
          </div>
          <PathwaiButton
            colorway={systemOpen ? "dark" : "surface"}
            onClick={() => setSystemOpen((open) => !open)}
            size="compact"
          >
            {systemOpen ? "Hide system" : "Show system"}
          </PathwaiButton>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <PathwaiTag tone="neutral">Founder records · {args.snapshot.records.length}</PathwaiTag>
          <PathwaiTag tone={attentionCount > 0 ? "warning" : "success"}>Needs attention · {attentionCount}</PathwaiTag>
          <PathwaiTag tone="neutral">Review tasks · {args.snapshot.reviewTasks.length}</PathwaiTag>
          <PathwaiTag tone="neutral">Campaign segments · {args.snapshot.campaignSegments.length}</PathwaiTag>
          {connectionSummary ? (
            <PathwaiTag tone={connectionSummary.health.blockedCount > 0 ? "warning" : "neutral"}>
              Pending founder responses · {connectionSummary.pendingFounderResponseCount}
            </PathwaiTag>
          ) : null}
          {tenantHealthSummary ? (
            <>
              <PathwaiTag tone={buildTenantHealthTagTone(tenantHealthSummary.jobLag.status)}>
                {buildJobLagLabel(args.snapshot)}
              </PathwaiTag>
              <PathwaiTag tone={buildTenantHealthTagTone(tenantHealthSummary.projectionDrift.status)}>
                {buildProjectionDriftLabel(args.snapshot)}
              </PathwaiTag>
              <PathwaiTag tone={buildTenantHealthTagTone(tenantHealthSummary.documentIndexing.status)}>
                {buildDocumentIndexLabel(args.snapshot)}
              </PathwaiTag>
            </>
          ) : null}
        </div>

        {systemOpen ? (
          <div style={{ display: "grid", gap: 16 }}>
            {args.snapshot.productConfig ? (
              <PathwaiStatsStrip
                items={[
                  { label: "Tenant preset", value: args.snapshot.productConfig.presetKey.replace(/_/g, " ") },
                  { label: "Widget set", value: args.snapshot.productConfig.widgetSetKey },
                  { label: "Intake profile", value: args.snapshot.productConfig.intakeMappingProfileKey },
                  { label: "Notification preset", value: args.snapshot.productConfig.notificationPresetKey },
                ]}
              />
            ) : null}

            {rolloutSummary ? (
              <PathwaiStatsStrip
                items={[
                  { label: "Rollout state", value: rolloutSummary.rollout.rolloutState.replace(/_/g, " ") },
                  { label: "Feature pauses", value: String(pausedFeatureCount) },
                  { label: "Automation rules", value: String(rolloutSummary.automationRules.length) },
                  { label: "Running experiments", value: String(runningExperimentCount) },
                ]}
              />
            ) : null}

            {connectionSummary ? (
              <PathwaiStatsStrip
                items={[
                  { label: "Journey status", value: connectionSummary.health.overallStatus.replace(/_/g, " ") },
                  { label: "Blocked loops", value: String(connectionSummary.health.blockedCount) },
                  { label: "Pending async", value: String(connectionSummary.health.pendingAsyncCount) },
                  { label: "Delivery issues", value: String(connectionSummary.blockedDeliveryCount) },
                ]}
              />
            ) : null}

            {tenantHealthSummary ? (
              <div style={{ display: "grid", gap: 16 }}>
                <PathwaiKicker
                  label="Tenant health and staleness"
                  detail={`Operator-facing runtime health generated ${formatTimestamp(tenantHealthSummary.generatedAt)}.`}
                  labelStyle={{ color: "rgba(22, 19, 22, 0.46)", ...T.monoLabel }}
                  detailStyle={{ color: "rgba(22, 19, 22, 0.66)", ...T.cardBody }}
                />
                <PathwaiStatsStrip
                  items={[
                    { label: "Overall", value: tenantHealthSummary.overallStatus.replace(/_/g, " ") },
                    { label: "Background jobs", value: tenantHealthSummary.jobLag.status.replace(/_/g, " ") },
                    { label: "Projection drift", value: tenantHealthSummary.projectionDrift.status.replace(/_/g, " ") },
                    { label: "Doc indexing", value: tenantHealthSummary.documentIndexing.status.replace(/_/g, " ") },
                  ]}
                />
                <PathwaiStatsStrip
                  items={[
                    { label: "Overdue jobs", value: String(tenantHealthSummary.jobLag.overdueCount) },
                    { label: "Worst lag", value: formatDurationMinutes(tenantHealthSummary.jobLag.maxLagMinutes) },
                    { label: "Projection gap", value: formatDurationMinutes(tenantHealthSummary.projectionDrift.gapMinutes) },
                    { label: "Ready docs", value: String(tenantHealthSummary.documentIndexing.readyCount) },
                  ]}
                />
                <PathwaiStatsStrip
                  items={[
                    { label: "Stuck jobs", value: String(tenantHealthSummary.jobLag.stuckCount) },
                    { label: "Doc backlog", value: String(tenantHealthSummary.documentIndexing.pendingCount + tenantHealthSummary.documentIndexing.processingCount) },
                    { label: "Doc errors", value: String(tenantHealthSummary.documentIndexing.errorCount) },
                    { label: "Last indexed doc", value: formatTimestamp(tenantHealthSummary.documentIndexing.latestProcessedAt) },
                  ]}
                />
                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ color: "rgba(22, 19, 22, 0.72)", ...T.cardBody }}>
                    Background jobs: {formatCountLabel(tenantHealthSummary.jobLag.pendingCount, "pending job")}, {formatCountLabel(tenantHealthSummary.jobLag.overdueCount, "overdue job")}, {formatCountLabel(tenantHealthSummary.jobLag.stuckCount, "stuck job")}, and {formatCountLabel(tenantHealthSummary.jobLag.failedCount + tenantHealthSummary.jobLag.deadLetterCount, "failed job")} still need worker attention.
                  </div>
                  <div style={{ color: "rgba(22, 19, 22, 0.72)", ...T.cardBody }}>
                    Projection drift: {tenantHealthSummary.projectionDrift.gapMinutes !== null
                      ? `${formatDurationMinutes(tenantHealthSummary.projectionDrift.gapMinutes)} between the persisted tenant index and the latest published runtime.`
                      : tenantHealthSummary.projectionDrift.projectionGeneratedAt
                        ? `Projection refreshed ${formatTimestamp(tenantHealthSummary.projectionDrift.projectionGeneratedAt)}.`
                        : "Tenant projection has not been generated yet."}
                  </div>
                  <div style={{ color: "rgba(22, 19, 22, 0.72)", ...T.cardBody }}>
                    Document indexing: {formatCountLabel(tenantHealthSummary.documentIndexing.readyCount, "ready doc")}, {formatCountLabel(tenantHealthSummary.documentIndexing.pendingCount + tenantHealthSummary.documentIndexing.processingCount, "active doc")}, and {formatCountLabel(tenantHealthSummary.documentIndexing.errorCount, "errored doc")} in the founder document index.
                  </div>
                </div>
              </div>
            ) : null}

            <div style={{ display: "grid", gap: 16 }}>
              <PathwaiKicker
                label="Analytics health snapshot"
                detail={analyticsSummary
                  ? `Durable tenant metrics generated ${formatTimestamp(analyticsSummary.generatedAt)}.`
                  : "A persisted cohort health snapshot will appear here after the analytics refresh job runs."}
                labelStyle={{ color: "rgba(22, 19, 22, 0.46)", ...T.monoLabel }}
                detailStyle={{ color: "rgba(22, 19, 22, 0.66)", ...T.cardBody }}
              />

              {analyticsSummary && networkHealthEnabled ? (
                <>
                  <PathwaiStatsStrip
                    items={[
                      { label: "Cohort health score", value: formatScore(analyticsSummary.cohortHealthScore) },
                      { label: "Completed portals", value: String(analyticsSummary.completedPortalCount) },
                      { label: "Network-ready founders", value: String(analyticsSummary.networkReadyCount) },
                      { label: "Stale profiles", value: String(analyticsSummary.staleProfileCount) },
                    ]}
                  />
                  <PathwaiStatsStrip
                    items={[
                      { label: "Low-signal profiles", value: String(analyticsSummary.lowSignalProfileCount) },
                      { label: "Proposal confirm rate", value: formatPercentage(analyticsSummary.proposalConfirmRate) },
                      { label: "Campaign response rate", value: formatPercentage(analyticsSummary.campaignResponseRate) },
                      { label: "Median time to strong profile", value: formatDurationHours(analyticsSummary.medianTimeToStrongProfileHours) },
                    ]}
                  />
                </>
              ) : !networkHealthEnabled ? (
                <div style={{ color: "rgba(22, 19, 22, 0.66)", ...T.cardBody }}>
                  The network health dashboard is paused for this tenant, so rollout-safe analytics stay hidden here.
                </div>
              ) : null}

              {connectionSummary?.health.nextStep ? (
                <div style={{ color: "rgba(22, 19, 22, 0.72)", ...T.cardBody }}>
                  Next system step: {connectionSummary.health.nextStep}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </PathwaiFrame>
    </PathwaiFrame>
  );
}
