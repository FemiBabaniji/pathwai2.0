import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS } from "@/lib/public-runtime/shared/observability";
import { renderPublicRuntimeSupportDashboardsMarkdown } from "@/lib/public-runtime/shared/support-dashboards-markdown";
import { PUBLIC_PORTAL_SUPPORT_DASHBOARDS } from "@/lib/public-runtime/shared/support-dashboards";

describe("public runtime support dashboards", () => {
  it("keeps the human-facing support dashboards doc synced to the source of truth", () => {
    const docPath = path.join(process.cwd(), "docs/architecture/PUBLIC_RUNTIME_SUPPORT_DASHBOARDS.md");
    const actual = fs.readFileSync(docPath, "utf8");

    expect(actual).toBe(renderPublicRuntimeSupportDashboardsMarkdown());
  });

  it("requires every dashboard to carry the standard observability dimensions", () => {
    const requiredDimensions = [...PUBLIC_PORTAL_OBSERVABILITY_DIMENSIONS];

    for (const dashboard of PUBLIC_PORTAL_SUPPORT_DASHBOARDS) {
      expect([...dashboard.requiredDimensions]).toEqual(requiredDimensions);
      for (const field of requiredDimensions) {
        expect(dashboard.groupBy).toContain(field);
      }
      expect(dashboard.eventFilter.length).toBeGreaterThan(0);
      expect(dashboard.panels.length).toBeGreaterThan(0);
    }
  });

  it("pins the canonical support dashboards", () => {
    expect(PUBLIC_PORTAL_SUPPORT_DASHBOARDS.map((entry) => entry.id)).toEqual([
      "wrong_family_hits",
      "legacy_seam_hits",
      "redirect_counts",
      "descriptor_mismatches",
      "document_policy_denials",
      "document_processing_failures",
      "document_latency_breaches",
    ]);
  });
});
