"use client";

import { AskMobileEmptyState } from "./AskMobileEmptyState";
import { AskMobileFinalView } from "./AskMobileFinalView";
import { AskMobileLiveView } from "./AskMobileLiveView";
import { AskMobileLoadingState } from "./AskLoadingStates";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskMobileContent({ controller }: { controller: AcceleratorAskController }) {
  return (
    <>
      {controller.errorMessage ? <div className="mb-4 rounded-[14px] border border-[rgba(176,115,0,0.24)] bg-[#FBF3DF] px-4 py-3 text-[13px] text-[#7A5A00]">{controller.errorMessage}</div> : null}
      {controller.isLoadingThread && !controller.liveRun ? <AskMobileLoadingState /> : !controller.activeAnswer && !controller.liveRun ? <AskMobileEmptyState onSelect={(prompt) => void controller.submitQuestion(prompt)} /> : controller.liveRun ? <AskMobileLiveView controller={controller} /> : <AskMobileFinalView controller={controller} />}
    </>
  );
}
