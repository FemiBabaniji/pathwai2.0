import { describe, expect, it } from "vitest";
import {
  DEFAULT_BFN_COMPOSER_LAYOUT,
  normalizeBfnComposerLayout,
  readDefaultBfnComposerLayout,
} from "@/components/accelerator/shell/bfn-composer-layout";

describe("BFN composer layout", () => {
  it("ships documents in the canonical default layout after open-to", () => {
    expect(DEFAULT_BFN_COMPOSER_LAYOUT).toEqual({
      left: ["founder_snapshot", "program_goals"],
      right: ["metric_strip", "venture_summary", "open_to", "documents"],
    });
  });

  it("upgrades the legacy stored default layout to the new documents-aware default", () => {
    expect(normalizeBfnComposerLayout({
      left: ["founder_snapshot", "program_goals"],
      right: ["metric_strip", "venture_summary", "open_to"],
    })).toEqual(DEFAULT_BFN_COMPOSER_LAYOUT);
  });

  it("preserves intentional sparse custom layouts without forcing documents in", () => {
    expect(normalizeBfnComposerLayout({
      left: [],
      right: ["metric_strip", "open_to"],
    })).toEqual({
      left: [],
      right: ["metric_strip", "open_to"],
    });
  });

  it("derives the same reusable default layout for non-BFN accelerator widget sets", () => {
    expect(readDefaultBfnComposerLayout("accelerator_portfolio_v1")).toEqual(DEFAULT_BFN_COMPOSER_LAYOUT);
  });
});
