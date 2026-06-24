import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AskIntentResolution } from "../types";
import { planAskAnswer } from "./planner";
import { withDeterministicGeneration } from "./core";
import { withAskAnswerScope } from "../scope";

export function buildAskAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  return withAskAnswerScope({
    answer: withDeterministicGeneration(planAskAnswer(args.resolution)(args)),
    snapshot: args.snapshot,
    resolution: args.resolution,
  });
}
