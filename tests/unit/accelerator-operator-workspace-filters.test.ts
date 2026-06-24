import { describe, expect, it } from "vitest";
import type { OperatorWorkspaceRecord } from "@/lib/accelerator/operator-workspace";
import {
  buildAttentionFilterOptions,
  buildStatusFilterOptions,
} from "@/components/dashboard/accelerator/operator-workspace/format";

function buildRecord(args: {
  attentionReasons: OperatorWorkspaceRecord["attentionReasons"];
  founderName: string;
  founderEmail: string;
  portalId: string;
  startupName: string;
  status: OperatorWorkspaceRecord["status"];
}): OperatorWorkspaceRecord {
  return {
    portalId: args.portalId,
    portalSlug: args.portalId,
    founderName: args.founderName,
    startupName: args.startupName,
    founderEmail: args.founderEmail,
    status: args.status,
    lastActivityAt: "2026-05-12T12:00:00.000Z",
    readinessScore: 80,
    readinessLabel: "Network-ready",
    attentionReasons: args.attentionReasons,
    pendingProposalCount: 0,
  };
}

describe("accelerator operator workspace filter counts", () => {
  const records: OperatorWorkspaceRecord[] = [
    buildRecord({
      portalId: "atlas",
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
      founderEmail: "alicia@atlas.example.com",
      status: "needs_attention",
      attentionReasons: [
        {
          kind: "sparse_profile",
          severity: "high",
          summary: "Atlas profile is sparse.",
          detectedAt: "2026-05-12T12:00:00.000Z",
        },
      ],
    }),
    buildRecord({
      portalId: "sparrow",
      startupName: "Sparrow Labs",
      founderName: "Sara Pope",
      founderEmail: "sara@sparrow.example.com",
      status: "blocked",
      attentionReasons: [
        {
          kind: "proposal_review_needed",
          severity: "medium",
          summary: "Proposal review is pending.",
          detectedAt: "2026-05-12T12:00:00.000Z",
        },
      ],
    }),
  ];

  it("makes status counts query-aware within the active attention facet", () => {
    const filters = buildStatusFilterOptions({
      records,
      searchQuery: "atlas",
      attentionFilter: "all",
    });

    expect(filters.map((filter) => [filter.id, filter.count])).toEqual([
      ["all", 1],
      ["blocked", 0],
      ["in_review", 0],
      ["needs_attention", 1],
      ["healthy", 0],
    ]);
  });

  it("makes attention counts query-aware within the active status facet", () => {
    const filters = buildAttentionFilterOptions({
      records,
      searchQuery: "sara",
      statusFilter: "blocked",
      selectedFilter: "all",
    });

    expect(filters.map((filter) => [filter.id, filter.count])).toEqual([
      ["all", 1],
      ["proposal_review_needed", 1],
      ["sparse_profile", 0],
    ]);
  });
});
