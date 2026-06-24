"use client";

import { Bookmark, Copy, Download, RotateCcw, Trash2 } from "lucide-react";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskMobileMoreSheet(props: {
  controller: AcceleratorAskController;
  isOpen: boolean;
}) {
  const { controller, isOpen } = props;
  return (
    <aside className={`fixed inset-x-0 bottom-0 z-[101] flex max-h-[80dvh] flex-col rounded-t-[20px] bg-[#FBFBFA] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_32px_rgba(0,0,0,0.12)] transition-transform ${isOpen ? "translate-y-0" : "translate-y-full"}`}>
      <div className="grid place-items-center px-4 pb-1 pt-[10px]"><div className="h-[5px] w-9 rounded-full bg-[#B6B3A8]/50" /></div>
      <div className="border-b border-[rgba(27,27,24,0.08)] px-[18px] pb-[14px] pt-[6px] text-[16px] font-semibold tracking-[-0.012em] text-[#1B1B18]">Thread actions</div>
      <div className="px-2 py-[6px]">
        <button type="button" onClick={() => { controller.closeMobileSheets(); void controller.toggleSave(); }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left text-[14px] font-medium text-[#1B1B18] active:bg-[#F1F0EC]">
          <Bookmark className="h-4 w-4 text-[#87857C]" strokeWidth={1.7} />
          {controller.activeThread?.thread.saved ? "Remove from saved" : "Save thread"}
        </button>
        <button type="button" onClick={() => { controller.closeMobileSheets(); controller.exportActiveThread(); }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left text-[14px] font-medium text-[#1B1B18] active:bg-[#F1F0EC]">
          <Download className="h-4 w-4 text-[#87857C]" strokeWidth={1.7} />
          Export answer
        </button>
        <button type="button" onClick={() => { controller.closeMobileSheets(); void controller.copyThreadLink(); }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left text-[14px] font-medium text-[#1B1B18] active:bg-[#F1F0EC]">
          <Copy className="h-4 w-4 text-[#87857C]" strokeWidth={1.7} />
          Copy link
        </button>
        <button type="button" onClick={() => { controller.closeMobileSheets(); controller.resetToEmpty(); }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left text-[14px] font-medium text-[#1B1B18] active:bg-[#F1F0EC]">
          <RotateCcw className="h-4 w-4 text-[#87857C]" strokeWidth={1.7} />
          Replay demo
        </button>
        <button type="button" onClick={() => { controller.closeMobileSheets(); if (controller.activeThread) void controller.deleteThread(controller.activeThread.thread.id); }} disabled={controller.topActionsDisabled} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left text-[14px] font-medium text-[#B5302E] disabled:cursor-not-allowed disabled:opacity-40 active:bg-[#FBE9E8]">
          <Trash2 className="h-4 w-4 text-[#B5302E]" strokeWidth={1.7} />
          {controller.isDeletingActiveThread ? "Deleting thread..." : "Delete thread"}
        </button>
      </div>
    </aside>
  );
}
