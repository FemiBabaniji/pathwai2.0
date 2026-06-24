"use client";

import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { AskDesktopEmptyState } from "./AskDesktopEmptyState";
import { AskDesktopFinalView } from "./AskDesktopFinalView";
import { AskDesktopLiveView } from "./AskDesktopLiveView";
import { AskDesktopLoadingState } from "./AskLoadingStates";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskDesktopContent(props: {
  controller: AcceleratorAskController;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  const { controller, uiConfig } = props;
  return (
    <>
      {controller.errorMessage ? <div className="mb-5 rounded-[10px] border border-[rgba(176,115,0,0.24)] bg-[#FBF3DF] px-4 py-3 text-[13px] text-[#7A5A00]">{controller.errorMessage}</div> : null}
      {controller.isLoadingThread && !controller.liveRun ? <AskDesktopLoadingState /> : !controller.activeAnswer && !controller.liveRun ? <AskDesktopEmptyState onSelect={(prompt) => void controller.submitQuestion(prompt)} /> : controller.liveRun ? <AskDesktopLiveView controller={controller} processingDescription={uiConfig.ask.processingDescription} /> : <AskDesktopFinalView controller={controller} />}
    </>
  );
}
