export type ProgramGoalCardFallbackGoal = {
  label: string;
  progress: number;
  target: string;
};

export type ProgramGoalCardPrimitiveData = {
  id: string;
  label: string;
  progress: number;
  target: string;
};

export function parseProgramGoalCardLines(value: string) {
  return value
    .split(/\n+/g)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function serializeProgramGoalCardLines(values: readonly string[]) {
  return values
    .map((entry) => entry.trim())
    .filter(Boolean)
    .join("\n");
}

function fallbackProgress(
  fallbackGoals: readonly ProgramGoalCardFallbackGoal[] | undefined,
  index: number,
) {
  return fallbackGoals?.[index]?.progress ?? Math.max(28, 82 - (index * 16));
}

export function buildProgramGoalCardPrimitivesFromRows(
  rows: readonly ProgramGoalCardFallbackGoal[],
) {
  return rows.map((row, index) => ({
    id: `program-goal-${index}`,
    label: row.label,
    progress: row.progress,
    target: row.target,
  })) satisfies ProgramGoalCardPrimitiveData[];
}

export function buildProgramGoalCardPrimitivesFromValues(args: {
  fallbackGoals?: readonly ProgramGoalCardFallbackGoal[];
  goalValue: null | string;
  milestoneValue: null | string;
}) {
  if (args.goalValue == null && args.milestoneValue == null) {
    return buildProgramGoalCardPrimitivesFromRows(args.fallbackGoals ?? []);
  }

  const labels = parseProgramGoalCardLines(args.goalValue ?? "");
  const milestones = parseProgramGoalCardLines(args.milestoneValue ?? "");
  const count = Math.max(labels.length, milestones.length);

  if (count === 0) {
    return [];
  }

  return Array.from({ length: count }, (_, index) => ({
    id: `program-goal-${index}`,
    label: labels[index] ?? "",
    progress: fallbackProgress(args.fallbackGoals, index),
    target: milestones[index] ?? "",
  })) satisfies ProgramGoalCardPrimitiveData[];
}

export function serializeProgramGoalCardLabels(
  cards: readonly Pick<ProgramGoalCardPrimitiveData, "label">[],
) {
  return serializeProgramGoalCardLines(cards.map((card) => card.label));
}

export function serializeProgramGoalCardTargets(
  cards: readonly Pick<ProgramGoalCardPrimitiveData, "target">[],
) {
  return serializeProgramGoalCardLines(cards.map((card) => card.target));
}
