"use client";

import { SkeletonLine, SkeletonSurface } from "@/components/accelerator/loading";

export function AskMobileLoadingState() {
  return (
    <div className="space-y-3">
      <SkeletonSurface className="overflow-hidden rounded-[14px]">
        <div className="border-b border-[rgba(27,27,24,0.08)] px-4 py-4">
          <SkeletonLine className="h-6 w-[64%]" />
          <SkeletonLine className="mt-2 h-3 w-[42%]" />
        </div>
        <div className="space-y-4 px-4 py-4">
          <SkeletonLine className="w-full" />
          <SkeletonLine className="w-[92%]" />
          <SkeletonLine className="w-[78%]" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonLine className="h-24 rounded-[12px]" />
            <SkeletonLine className="h-24 rounded-[12px]" />
          </div>
        </div>
      </SkeletonSurface>
    </div>
  );
}

export function AskDesktopLoadingState() {
  return (
    <div className="flex-1">
      <SkeletonSurface className="overflow-hidden rounded-[18px]">
        <div className="border-b border-[rgba(27,27,24,0.08)] px-6 py-5">
          <SkeletonLine className="h-6 w-[62%]" />
          <SkeletonLine className="mt-3 h-3 w-[38%]" />
        </div>
        <div className="space-y-5 px-6 py-6">
          <div className="space-y-2">
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-[92%]" />
            <SkeletonLine className="w-[84%]" />
          </div>
          <div className="space-y-2">
            <SkeletonLine className="w-[32%]" />
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-[88%]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SkeletonLine className="h-24 rounded-[12px]" />
            <SkeletonLine className="h-24 rounded-[12px]" />
          </div>
        </div>
      </SkeletonSurface>
    </div>
  );
}
