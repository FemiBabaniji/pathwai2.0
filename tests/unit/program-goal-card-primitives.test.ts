import { describe, expect, it } from "vitest";

import {
  buildProgramGoalCardPrimitivesFromRows,
  buildProgramGoalCardPrimitivesFromValues,
  serializeProgramGoalCardLabels,
  serializeProgramGoalCardTargets,
} from "@/lib/accelerator/program-goal-card-primitives";

describe("program goal card primitives", () => {
  it("builds reusable card data from fallback goal rows", () => {
    const cards = buildProgramGoalCardPrimitivesFromRows([
      {
        label: "Tighten the pilot story",
        progress: 64,
        target: "Sep 2026",
      },
    ]);

    expect(cards).toEqual([
      {
        id: "program-goal-0",
        label: "Tighten the pilot story",
        progress: 64,
        target: "Sep 2026",
      },
    ]);
  });

  it("pairs edited goal labels and milestone targets while preserving fallback progress", () => {
    const cards = buildProgramGoalCardPrimitivesFromValues({
      fallbackGoals: [
        {
          label: "Tighten the pilot story",
          progress: 64,
          target: "Sep 2026",
        },
      ],
      goalValue: "Tighten the pilot story\nCreate a repeatable process",
      milestoneValue: "Sep 2026\nNov 2026",
    });

    expect(cards).toEqual([
      {
        id: "program-goal-0",
        label: "Tighten the pilot story",
        progress: 64,
        target: "Sep 2026",
      },
      {
        id: "program-goal-1",
        label: "Create a repeatable process",
        progress: 66,
        target: "Nov 2026",
      },
    ]);
    expect(serializeProgramGoalCardLabels(cards)).toBe("Tighten the pilot story\nCreate a repeatable process");
    expect(serializeProgramGoalCardTargets(cards)).toBe("Sep 2026\nNov 2026");
  });
});
