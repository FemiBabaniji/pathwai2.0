import type { EngagementSummary } from "@/types/engagement";
import { buildFleetRows, formatRelative } from "./fleet";
import type { HomeReadModel } from "./types";

export function buildHomeReadModel(engagements: EngagementSummary[]): HomeReadModel {
  const fleetRows = buildFleetRows(engagements);
  const reviewCount = engagements.reduce((sum, engagement) => sum + (engagement.pendingReviewCount ?? 0), 0);
  const sourceGapCount = fleetRows.filter((row) => row.sourceState === "missing").length;
  const stalePortalCount = fleetRows.filter((row) => row.outputFlags.isStale).length;
  const automationExceptionCount = fleetRows.filter(
    (row) => row.outputState === "at_risk" && row.outputFlags.isStale,
  ).length;
  const atRiskCount = fleetRows.filter((row) => row.outputState === "at_risk").length;
  const needsUpdateCount = fleetRows.filter((row) => row.outputState === "needs_update").length;
  const readyCount = fleetRows.filter((row) => row.outputState === "ready").length;
  const liveCount = fleetRows.filter((row) => row.outputState === "live").length;
  const activeCount = atRiskCount + needsUpdateCount + readyCount + liveCount;
  const currentSourceCount = fleetRows.filter((row) => row.sourceState !== "missing").length;
  const livePortalCount = liveCount;
  const draftPortalCount = readyCount + fleetRows.filter((row) => row.portalState === "draft" && row.outputState !== "ready").length;
  const blockedPortalCount = atRiskCount;
  const roomTypeSummary = ([
    {
      roomType: "sales" as const,
      label: "Sales Rooms",
      insight: "Buyer activity and proposal blockers.",
    },
    {
      roomType: "onboarding" as const,
      label: "Onboarding Rooms",
      insight: "Kickoff gaps and setup readiness.",
    },
    {
      roomType: "engagement" as const,
      label: "Engagement Rooms",
      insight: "Stale updates and delivery drift.",
    },
    {
      roomType: "renewal" as const,
      label: "Renewal Rooms",
      insight: "Renewal timing and recent activity.",
    },
  ]).map((item) => {
    const rows = fleetRows.filter((row) => row.roomType === item.roomType);
    return {
      ...item,
      activeCount: rows.length,
      atRiskCount: rows.filter((row) => row.outputState === "at_risk").length,
      readyCount: rows.filter((row) => row.outputState === "ready").length,
      liveCount: rows.filter((row) => row.outputState === "live").length,
      triageCount: rows.filter((row) => row.outputFlags.hasBlockedSources || row.outputFlags.hasValidationErrors).length,
      href: `/dashboard/fleet/${item.roomType}`,
    };
  });
  const priorityRoomType = roomTypeSummary
    .slice()
    .sort((left, right) => {
      if (right.atRiskCount !== left.atRiskCount) return right.atRiskCount - left.atRiskCount;
      if (right.readyCount !== left.readyCount) return right.readyCount - left.readyCount;
      return right.activeCount - left.activeCount;
    })[0];

  const mode =
    engagements.length === 0
      ? "setup"
      : atRiskCount > 0 || needsUpdateCount > 0 || reviewCount > 0
        ? "degraded"
        : "operational";

  const readiness =
    mode === "setup"
      ? {
          status: "not_ready" as const,
          title: "Create your first engagement",
          detail: "Connect a source, create an engagement, and publish the first client portal so the dashboard has real work to track.",
          href: "/dashboard/fleet/owners",
          actionLabel: "Open fleets",
        }
      : mode === "degraded"
        ? {
            status: "degraded" as const,
          title: `Operational with ${atRiskCount} items at risk`,
          detail: "A few client engagements need attention before everything feels current again.",
          href: priorityRoomType ? priorityRoomType.href : "/dashboard/fleet",
          actionLabel: "Fix now",
        }
      : {
            status: "operational" as const,
            title: "Operational",
            detail: "Your active client engagements look current.",
            href: "/dashboard/fleet",
            actionLabel: "Open fleet",
          };

  const bestNextMove =
    mode === "setup"
      ? {
          label: "02 Best Next Move",
          title: "Connect a source and create the first engagement",
          detail: "The dashboard becomes useful as soon as one live engagement is connected, reviewed, and published for a client.",
          href: "/dashboard/fleet/owners",
          cta: "Open fleets",
        }
      : reviewCount > 0
        ? {
            label: "02 Best Next Move",
            title: `Resolve ${reviewCount} items needing review`,
            detail: "These are the updates most likely to hold up a deliverable or delay what your client sees next.",
            href: priorityRoomType ? priorityRoomType.href : "/dashboard/fleet",
            cta: "Open fleet",
          }
        : atRiskCount > 0
          ? {
              label: "02 Best Next Move",
              title: `Fix ${atRiskCount} at-risk client portals`,
              detail: "These portals have blocked sources, critical review debt, or validation problems that make the client-facing state unsafe.",
              href: priorityRoomType ? priorityRoomType.href : "/dashboard/fleet",
              cta: "Review at-risk portals",
            }
          : readyCount > 0
            ? {
                label: "02 Best Next Move",
                title: `Publish ${readyCount} ready portal updates`,
                detail: "These drafts are prepared and should be reviewed for publish so clients see the latest approved state.",
                href: priorityRoomType ? priorityRoomType.href : "/dashboard/fleet",
                cta: "Review drafts",
              }
          : sourceGapCount > 0
          ? {
              label: "02 Best Next Move",
              title: `Bring ${sourceGapCount} client portals live`,
              detail: "Several engagements are still missing a connected source or published portal, so clients are not seeing current work yet.",
              href: "/dashboard/intake",
              cta: "Open intake",
            }
          : {
              label: "02 Best Next Move",
              title: "Review active client engagements",
              detail: "Your workspace is live. Use the fleet view to stay ahead of anything a client might notice before you do.",
              href: priorityRoomType ? priorityRoomType.href : "/dashboard/fleet",
              cta: "Open fleet",
            };

  const snapshotRows = [...fleetRows]
    .sort((left, right) => {
      const riskScore = { High: 3, Medium: 2, Low: 1 };
      if (riskScore[left.risk] !== riskScore[right.risk]) {
        return riskScore[right.risk] - riskScore[left.risk];
      }
      return new Date(right.engagement.lastActivityAt ?? 0).getTime() - new Date(left.engagement.lastActivityAt ?? 0).getTime();
    })
    .slice(0, 6);

  const recentChanges = [...engagements]
    .sort((left, right) => new Date(right.lastActivityAt ?? 0).getTime() - new Date(left.lastActivityAt ?? 0).getTime())
    .slice(0, 4)
    .map((engagement) => ({
      engagementId: engagement.id,
      clientName: engagement.clientName,
      engagementName: engagement.name,
      phaseLabel: engagement.phase.replace(/_/g, " "),
      relativeTime: formatRelative(engagement.lastActivityAt),
    }));

  return {
    mode,
    readiness,
    actions: {
      reviewCount,
      sourceGapCount,
      stalePortalCount,
      automationExceptionCount,
      atRiskCount,
      needsUpdateCount,
      readyCount,
      liveCount,
    },
    bestNextMove,
    outputSummary: {
      atRiskCount,
      needsUpdateCount,
      readyCount,
      liveCount,
    },
    roomTypeSummary,
    currentSourceCount,
    activeCount,
    livePortalCount,
    draftPortalCount,
    blockedPortalCount,
    snapshotRows,
    recentChanges,
  };
}
