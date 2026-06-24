import { condition, sleep } from "@temporalio/workflow";
import {
  resolveWorkflowSignalWaitOutcome,
  shouldBackoffForSignal,
} from "./workflow-signal-state";

type RuntimeSignalState = {
  currentStep: string;
  signals: readonly string[];
};

type SignalBackoff = {
  signalName: string;
  timerStep: string;
  duration: string;
};

export function createWorkflowRuntimeControls(state: RuntimeSignalState) {
  const received = new Set<string>();

  return {
    recordSignal(name: string) {
      received.add(name);
      state.signals = [...state.signals, name];
    },
    hasSignal(name: string) {
      return received.has(name);
    },
    async waitForSignalOrTimer(timerStep: string, timeout: string) {
      state.currentStep = timerStep;
      const signaled = await condition(() => received.size > 0, timeout);
      const outcome = resolveWorkflowSignalWaitOutcome({
        lastSignal: signaled ? Array.from(received).at(-1) ?? "received" : null,
        timerStep,
      });
      state.currentStep = outcome.currentStep;
      return outcome.signaled;
    },
    async backoffIfSignal(signalName: string, timerStep: string, duration: string) {
      if (!shouldBackoffForSignal({ signalName, signals: received })) return false;
      const previousStep = state.currentStep;
      state.currentStep = timerStep;
      await sleep(duration);
      state.currentStep = previousStep;
      return true;
    },
    async backoffForSignals(backoffs: readonly SignalBackoff[]) {
      const applied: string[] = [];
      for (const backoff of backoffs) {
        if (await this.backoffIfSignal(backoff.signalName, backoff.timerStep, backoff.duration)) {
          applied.push(backoff.signalName);
        }
      }
      return applied;
    },
  };
}
