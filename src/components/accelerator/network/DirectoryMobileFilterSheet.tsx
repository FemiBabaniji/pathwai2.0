"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useEscapeToClose, useLockDocumentScroll } from "./directory-overlay-hooks";

type FilterGroupProps = {
  title: string;
  options: string[];
  values: string[];
  setValues: (next: string[]) => void;
};

function DirectoryFilterGroup({
  options,
  setValues,
  title,
  values,
}: FilterGroupProps) {
  function toggleValue(value: string) {
    setValues(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  }

  return (
    <div className="mb-[22px]">
      <div className="mb-[10px] text-[13px] font-semibold text-[#1B1B18]">{title}</div>
      <div className="flex flex-wrap gap-[6px]">
        {options.map((option) => {
          const active = values.includes(option);
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleValue(option)}
              className="rounded-full border px-[13px] py-2 text-[12.5px] font-medium transition active:scale-[0.97]"
              style={{
                background: active ? "#1B1B18" : "#FFFFFF",
                borderColor: active ? "#1B1B18" : "rgba(27,27,24,0.14)",
                color: active ? "#FFFFFF" : "#46443E",
              }}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DirectoryMobileFilterSheet({
  close,
  open,
}: {
  close: () => void;
  open: boolean;
}) {
  const [industryFilters, setIndustryFilters] = useState<string[]>(["Climate Tech"]);
  const [stageFilters, setStageFilters] = useState<string[]>(["Prototype"]);
  const [cohortFilters, setCohortFilters] = useState<string[]>([]);
  const [openToFilters, setOpenToFilters] = useState<string[]>([]);

  useEscapeToClose(open, close);
  useLockDocumentScroll(open);

  if (!open) return null;

  const groups: FilterGroupProps[] = [
    {
      title: "Industry",
      options: ["Climate Tech", "B2B SaaS", "Health", "Fintech", "Consumer", "Hardware", "Materials"],
      values: industryFilters,
      setValues: setIndustryFilters,
    },
    {
      title: "Stage",
      options: ["Idea", "Prototype", "Pilot", "Revenue", "Seed+"],
      values: stageFilters,
      setValues: setStageFilters,
    },
    {
      title: "Cohort",
      options: ["All cohorts", "U of T · C7", "U of T · C6", "BFN mentors"],
      values: cohortFilters,
      setValues: setCohortFilters,
    },
    {
      title: "Open to",
      options: ["Pilots", "Mentorship", "Hiring help", "Investor intros"],
      values: openToFilters,
      setValues: setOpenToFilters,
    },
  ];

  return (
    <>
      <button
        type="button"
        onClick={close}
        className="fixed inset-0 z-[100] bg-[rgba(20,20,18,0.4)] backdrop-blur-[4px] sm:hidden"
      />
      <aside className="fixed inset-x-0 bottom-0 z-[101] flex max-h-[92dvh] flex-col rounded-t-[20px] bg-[#FBFBFA] shadow-[0_-8px_32px_rgba(0,0,0,0.12)] sm:hidden">
        <div className="grid place-items-center px-4 pb-[6px] pt-[10px]">
          <div className="h-[5px] w-9 rounded-full bg-[#B6B3A8]/60" />
        </div>

        <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-4 pb-[14px] pt-[6px]">
          <span className="text-[15px] font-semibold text-[#1B1B18]">Filters</span>
          <button
            type="button"
            onClick={close}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-[#46443E]"
          >
            <X className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="sr-only">Close filters</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-[18px] py-[18px] pb-[calc(88px+env(safe-area-inset-bottom,0px))]">
          {groups.map((group) => (
            <DirectoryFilterGroup key={group.title} {...group} />
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex gap-2 border-t border-[rgba(27,27,24,0.08)] bg-[rgba(251,251,250,0.72)] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3 backdrop-blur-[20px]">
          <button
            type="button"
            onClick={() => {
              setIndustryFilters([]);
              setStageFilters([]);
              setCohortFilters([]);
              setOpenToFilters([]);
            }}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white px-4 text-[14px] font-semibold text-[#46443E]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={close}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-[10px] bg-[#1B1B18] px-4 text-[14px] font-semibold text-white"
          >
            Apply · 18 members
          </button>
        </div>
      </aside>
    </>
  );
}
