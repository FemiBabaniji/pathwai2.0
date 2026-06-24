import { describe, expect, it } from "vitest";
import { summarizePortfolioViewerRedactions } from "@/lib/accelerator/portfolio/viewer-state";

describe("accelerator viewer state", () => {
  it("uses neutral redaction wording in assistant-facing summaries", () => {
    expect(summarizePortfolioViewerRedactions([
      {
        path: "contact.email",
        reason: "founder_private",
        requiredScopes: ["admin:legal_disclosure"],
      },
      {
        path: "networkIntent.supportQuestions",
        reason: "operator_only",
        requiredScopes: ["operator:internal_notes"],
      },
      {
        path: "contact.email",
        reason: "founder_private",
        requiredScopes: ["admin:legal_disclosure"],
      },
    ])).toMatchInlineSnapshot(
      `"2 access-restricted portfolio fields omitted from this viewer context."`,
    );
  });
});
