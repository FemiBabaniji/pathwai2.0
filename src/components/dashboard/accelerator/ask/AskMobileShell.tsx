"use client";

import { ArrowRight } from "lucide-react";
import { AskComposer } from "./AskComposer";
import { AskMobileContent } from "./AskMobileContent";
import { AskMobileHistorySheet } from "./AskMobileHistorySheet";
import { AskMobileMoreSheet } from "./AskMobileMoreSheet";
import { AskMobileTopbar } from "./AskMobileTopbar";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskMobileShell(props: {
  controller: AcceleratorAskController;
  tenantName: string;
}) {
  const {
    controller,
    tenantName,
  } = props;
  return (
    <div className="min-[721px]:hidden">
      <AskMobileTopbar displayQuestion={controller.displayQuestion} mobileTopbarScrolled={controller.mobileTopbarScrolled} onOpenHistory={() => controller.setMobileHistoryOpen(true)} onOpenMore={() => controller.setMobileMoreOpen(true)} topActionsDisabled={controller.topActionsDisabled} />
      <div className="px-4 pb-[200px] pt-[18px]"><AskMobileContent controller={controller} /></div>
      <div className="fixed inset-x-0 bottom-0 z-[12] bg-[linear-gradient(to_top,#FBFBFA_50%,rgba(251,251,250,0.85)_80%,rgba(251,251,250,0))] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] pt-3 backdrop-blur-[6px]">
        <AskComposer isSubmitting={controller.isSubmitting} onChange={controller.setQuestionText} onSubmit={() => void controller.submitQuestion(controller.questionText)} placeholder={controller.mobilePlaceholder} questionText={controller.questionText} submitIcon={<ArrowRight className="h-[14px] w-[14px]" strokeWidth={2} />} />
      </div>
      {controller.toast ? <div className="fixed bottom-[calc(96px+env(safe-area-inset-bottom,0px))] left-1/2 z-[60] -translate-x-1/2 rounded-[12px] bg-[#1B1B18] px-4 py-2 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]">{controller.toast}</div> : null}
      {(controller.mobileHistoryOpen || controller.mobileMoreOpen) ? <button type="button" onClick={controller.closeMobileSheets} className="fixed inset-0 z-[100] bg-[rgba(20,20,18,0.4)] backdrop-blur-[4px]" /> : null}
      <AskMobileHistorySheet
        controller={controller}
        isOpen={controller.mobileHistoryOpen}
        tenantName={tenantName}
      />
      <AskMobileMoreSheet controller={controller} isOpen={controller.mobileMoreOpen} />
    </div>
  );
}
