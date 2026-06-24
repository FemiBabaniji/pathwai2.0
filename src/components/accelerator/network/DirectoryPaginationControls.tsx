"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function DirectoryMobilePagination({
  currentPage,
  setCurrentPage,
  totalPages,
}: {
  currentPage: number;
  setCurrentPage: (value: number | ((value: number) => number)) => void;
  totalPages: number;
}) {
  return (
    <div className="mt-4 flex items-center justify-center gap-3 text-[12px] text-[#87857C] sm:hidden">
      <button type="button" onClick={() => setCurrentPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} className="grid h-8 w-8 place-items-center rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition disabled:cursor-not-allowed disabled:opacity-40">
        <ChevronLeft className="h-[14px] w-[14px]" strokeWidth={1.8} />
      </button>
      <span>{`Page ${currentPage} of ${totalPages}`}</span>
      <button type="button" onClick={() => setCurrentPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages} className="grid h-8 w-8 place-items-center rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition disabled:cursor-not-allowed disabled:opacity-40">
        <ChevronRight className="h-[14px] w-[14px]" strokeWidth={1.8} />
      </button>
    </div>
  );
}

export function DirectoryDesktopPagination({
  currentPage,
  currentRangeLabel,
  pageSize,
  setCurrentPage,
  setPageSize,
  showMatchRank,
  totalPages,
}: {
  currentPage: number;
  currentRangeLabel: string;
  pageSize: number;
  setCurrentPage: (value: number | ((value: number) => number)) => void;
  setPageSize: (value: number) => void;
  showMatchRank: boolean;
  totalPages: number;
}) {
  return (
    <div className="hidden flex-col gap-4 border-t border-[rgba(27,27,24,0.08)] px-1 py-[10px] text-[12px] text-[#87857C] sm:flex sm:flex-row sm:items-center sm:justify-between lg:shrink-0">
      <span>{showMatchRank ? `Ranked ${currentRangeLabel} members` : `Showing ${currentRangeLabel} members`}</span>
      <div className="flex items-center gap-[6px]">
        <span>Per page</span>
        <select value={String(pageSize)} onChange={(event) => setPageSize(Number(event.target.value))} className="h-6 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-2 pr-6 text-[12px] text-[#46443E]">
          {[12, 24, 48].map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <button type="button" onClick={() => setCurrentPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} className="grid h-6 w-6 place-items-center rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition disabled:cursor-not-allowed disabled:opacity-40">
          <ChevronLeft className="h-3 w-3" strokeWidth={1.8} />
        </button>
        <button type="button" onClick={() => setCurrentPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages} className="grid h-6 w-6 place-items-center rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white text-[#46443E] transition disabled:cursor-not-allowed disabled:opacity-40">
          <ChevronRight className="h-3 w-3" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
