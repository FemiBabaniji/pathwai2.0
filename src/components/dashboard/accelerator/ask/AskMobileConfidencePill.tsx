"use client";

import type { AskAnswerPayload } from "@/lib/accelerator/ask";

export function AskMobileConfidencePill({ label }: { label: AskAnswerPayload["confidence"]["label"] }) {
  const copy = label === "high" ? "High" : label === "medium" ? "Medium" : "Low";
  return (
    <span className="inline-flex items-center gap-[5px] rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2 py-[2px] text-[11px] text-[#46443E]">
      <span className="inline-flex h-2 items-end gap-[1.5px]">
        <i className="block h-[30%] w-[2px] rounded-[0.5px] bg-[#1F7A4D]" />
        <i className="block h-[60%] w-[2px] rounded-[0.5px] bg-[#1F7A4D]" />
        <i className="block h-full w-[2px] rounded-[0.5px] bg-[#1F7A4D]" />
      </span>
      {copy}
    </span>
  );
}
