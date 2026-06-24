import { describe, expect, it } from "vitest";
import {
  buildResultsExportCandidates,
  buildResultsExportSeedSelection,
} from "@/components/dashboard/accelerator/results/results-export-selection";
import type { ResultRow } from "@/components/dashboard/accelerator/results/results-workspace-model";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";

function buildRow(overrides: Partial<ResultRow> & Pick<ResultRow, "formTitle" | "portalId">): ResultRow {
  return {
    answerPreview: null,
    answerPrompt: null,
    answerSource: null,
    founderName: "Naomi Clarke",
    founderSubline: "Naomi Clarke · MVP",
    formDate: "2026-05-15T12:00:00.000Z",
    id: `campaign:${overrides.portalId}`,
    latestAt: "2026-05-15T12:00:00.000Z",
    openHref: null,
    startupName: "Sora Health",
    status: "complete",
    statusDetail: "Complete",
    summary: "Submitted the latest profile update.",
    summaryAccent: true,
    ...overrides,
  };
}

function buildMatch(overrides: {
  founderName: string;
  id: string;
  startupName: string;
}): AcceleratorNetworkDirectoryMatch {
  return {
    confidence: null,
    inferenceMode: "rules",
    inferenceModel: null,
    inferenceProvider: null,
    matchedSignals: [],
    profile: {
      cohort: "BFN 2026",
      currentTools: [],
      expertiseOffered: [],
      founderBio: null,
      founderLocation: null,
      founderName: overrides.founderName,
      founderRole: "Founder",
      goals: [],
      growthAreas: [],
      headline: "Clinical workflow tools for care teams",
      id: overrides.id,
      imageUrl: null,
      industries: ["Health Tech"],
      links: [],
      mentorExpertise: [],
      openTo: [],
      peerTopics: [],
      publishedAt: "2026-05-15T12:00:00.000Z",
      qualitiesSought: [],
      slug: overrides.startupName.toLowerCase().replace(/\s+/g, "-"),
      stage: "MVP",
      startupName: overrides.startupName,
      strengths: [],
      supportAreas: [],
      updatedAt: "2026-05-15T12:00:00.000Z",
    },
    reasons: [],
    relationshipSummary: null,
    score: 0,
  };
}

describe("results export selection", () => {
  it("lists founders and startups from results rows without request titles", () => {
    const candidates = buildResultsExportCandidates({
      activeView: "results",
      directoryMatches: [buildMatch({
        founderName: "Naomi Clarke",
        id: "portal-sora",
        startupName: "Sora Health",
      })],
      resultRows: [
        buildRow({ formTitle: "Upload pitch deck", portalId: "portal-sora" }),
        buildRow({ formTitle: "Question", portalId: "portal-sora" }),
      ],
    });

    expect(candidates).toEqual([{
      id: "portal-sora",
      label: "Naomi Clarke",
      meta: "Sora Health · MVP",
      orderKey: "1:portal-sora",
    }]);
    expect(`${candidates[0].label} ${candidates[0].meta}`).not.toContain("Upload pitch deck");
    expect(`${candidates[0].label} ${candidates[0].meta}`).not.toContain("Question");
  });

  it("seeds the active results row by founder portal id", () => {
    const selection = buildResultsExportSeedSelection({
      activeSelectedDirectoryId: null,
      activeSelectedResultId: "campaign:portal-sora",
      activeView: "results",
      directoryMatches: [],
      resultRows: [buildRow({ formTitle: "Upload pitch deck", portalId: "portal-sora" })],
    });

    expect([...selection]).toEqual(["portal-sora"]);
  });
});
