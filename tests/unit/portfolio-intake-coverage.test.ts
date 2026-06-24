import { describe, expect, it } from "vitest";
import {
  listPilotWidgetCoverageGaps,
  listUnclassifiedPortfolioIntakeFields,
} from "@/lib/accelerator/portfolio";

describe("portfolio intake coverage", () => {
  it("classifies every required intake field", () => {
    expect(listUnclassifiedPortfolioIntakeFields()).toEqual([]);
  });

  it("marks every phase-1 widget intake field as rendered in the portfolio", () => {
    expect(listPilotWidgetCoverageGaps()).toEqual([]);
  });
});
