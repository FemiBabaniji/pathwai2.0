import type {
  AskAnswerBlock,
  AskExecutionStep,
  AskStreamStep,
  AskAction,
  AskArtifact,
} from "@/lib/accelerator/ask";

export type LiveAskStep = AskStreamStep & {
  status: "active" | "done" | "pending";
};

export type LiveAskRun = {
  actions: readonly AskAction[];
  artifacts: readonly AskArtifact[];
  blocks: readonly AskAnswerBlock[];
  founderCount: number | null;
  freshnessLabel: string | null;
  mentorCount: number | null;
  questionText: string;
  steps: readonly LiveAskStep[];
};

export function upsertLiveStep(
  current: readonly LiveAskStep[],
  step: AskStreamStep,
  status: LiveAskStep["status"],
) {
  const index = current.findIndex((entry) => entry.id === step.id);
  const nextStep = {
    ...step,
    status,
  } satisfies LiveAskStep;

  if (index === -1) {
    return [...current, nextStep];
  }

  const next = [...current];
  next[index] = {
    ...next[index],
    ...nextStep,
  };
  return next;
}

function readMobileStepDetail(detail: string | null | undefined) {
  if (!detail) return null;
  const trimmed = detail.trim();
  if (!trimmed) return null;
  if (trimmed.length > 24) return null;
  if (/\s{2,}/.test(trimmed)) return null;
  if (trimmed.includes(" . ")) return null;
  if (/[,:;]/.test(trimmed) && !trimmed.includes("_")) return null;
  return trimmed;
}

export function buildMobileStepView(
  step: (AskExecutionStep | AskStreamStep) & { status?: "active" | "done" | "pending" },
) {
  if ("specialist" in step && step.specialist) {
    if (step.specialist === "planner") {
      return {
        label: "Planned a reviewed Ask run over bounded read-only tools",
        detail: readMobileStepDetail(step.toolName ?? step.detail),
        countLabel: step.countLabel ?? null,
      };
    }

    if (step.specialist === "retrieval") {
      return {
        label: "Searched normalized snapshot evidence",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    }

    if (step.specialist === "reasoning") {
      return {
        label: "Checked evidence sufficiency and resolved grounded themes",
        detail: readMobileStepDetail(step.toolName ?? step.detail),
        countLabel: step.countLabel ?? null,
      };
    }

    return {
      label: step.status === "active"
        ? "Composing the operator-facing answer from approved evidence"
        : "Composed the operator-facing answer from approved evidence",
      detail: readMobileStepDetail(step.toolName ?? step.detail),
      countLabel: step.countLabel ?? null,
    };
  }

  switch (step.id) {
    case "snapshot":
      return {
        label: "Loaded the current operator snapshot",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "scope":
      return {
        label: "Loaded the relevant operator snapshot",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "filter":
      return {
        label: "Filtered matching records from the current snapshot",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "group":
      return {
        label: "Grouped the strongest matching records",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "rank":
    case "sort":
      return {
        label: "Ranked the strongest matching records",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "match":
      return {
        label: "Matched the query to the relevant record",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "summary":
      return {
        label: "Read the supporting details in the operator snapshot",
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
    case "deterministic-build":
      return {
        label: step.label.startsWith("Built")
          ? "Built the curated Ask answer from the current operator snapshot"
          : "Building the curated Ask answer from the current operator snapshot",
        detail: null,
        countLabel: step.countLabel ?? null,
      };
    default:
      return {
        label: step.label,
        detail: readMobileStepDetail(step.detail),
        countLabel: step.countLabel ?? null,
      };
  }
}

export function readMobileThinkingCopy(args: {
  freshnessLabel: string | null;
  steps: readonly LiveAskStep[];
}) {
  const visibleSteps = args.steps.filter((step) => step.id !== "snapshot");
  if (visibleSteps.length === 0) {
    return args.freshnessLabel ? "Cross-referencing milestones" : "Reading founders";
  }
  return "Ranking by relevance";
}

export function buildCitationNumberMap(blocks: readonly AskAnswerBlock[]) {
  const next = new Map<string, number>();
  blocks.forEach((block) => {
    block.citationIds?.forEach((citationId) => {
      if (!next.has(citationId)) {
        next.set(citationId, next.size + 1);
      }
    });
  });
  return next;
}
