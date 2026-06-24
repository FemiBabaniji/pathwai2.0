export type WorkflowSignalWaitOutcome = {
  currentStep: string;
  signaled: boolean;
};

export function resolveWorkflowSignalWaitOutcome(args: {
  lastSignal: string | null;
  timerStep: string;
}): WorkflowSignalWaitOutcome {
  if (args.lastSignal) {
    return { currentStep: `signal:${args.lastSignal}`, signaled: true };
  }
  return { currentStep: `${args.timerStep}:timeout`, signaled: false };
}

export function shouldBackoffForSignal(args: {
  signalName: string;
  signals: ReadonlySet<string>;
}) {
  return args.signals.has(args.signalName);
}
