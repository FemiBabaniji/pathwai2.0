"use client";

import { ArrowRight } from "lucide-react";
import { AcceleratorMobileNavigationTrigger } from "@/components/dashboard/accelerator/sidebar/AcceleratorMobileNavigationTrigger";
import { useAcceleratorWorkspaceNavigation } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceNavigationContext";
import {
  PathwaiButton,
} from "@/components/pathwai";
import type { AcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/types";

export function FleetWorkspaceHeader(args: {
  data: AcceleratorFleetWorkspaceData;
  directoryHref?: string | null;
  onOpenNavigation?: () => void;
  showNavigationTrigger?: boolean;
}) {
  const navigation = useAcceleratorWorkspaceNavigation();
  const showNavigationTrigger = args.showNavigationTrigger ?? navigation?.showNavigationTrigger ?? false;
  const resolvedOpenNavigation = args.onOpenNavigation ?? navigation?.onOpenNavigation;

  return (
    <>
      <div className="sticky top-0 z-10 hidden border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA]/95 backdrop-blur sm:block">
        <div className="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-4 px-6 py-[14px] lg:px-7">
          <div className="flex items-center gap-2 text-[13px] text-[#87857C]">
            <span className="inline-flex items-center rounded-[4px] bg-[#F6F5F2] px-2 py-[2px] text-[11px] font-medium uppercase tracking-[0.02em] text-[#46443E]">
              Accelerator workspace
            </span>
            <span>{args.data.tenantName ?? "Accelerator tenant"}</span>
            <span className="text-[#B6B3A8]">/</span>
            <span className="font-medium text-[#1B1B18]">Fleet</span>
          </div>

          {args.directoryHref ? (
            <PathwaiButton
              href={args.directoryHref}
              colorway="surface"
              size="compact"
              trailing={<ArrowRight size={14} strokeWidth={1.8} />}
            >
              Open directory
            </PathwaiButton>
          ) : null}
        </div>
      </div>

      <div
        className="sticky top-0 z-20 bg-[rgba(251,251,250,0.72)] backdrop-blur-[20px] sm:hidden"
        style={{ borderBottom: "0.5px solid rgba(27,27,24,0.08)" }}
      >
        <div className="flex items-center justify-between gap-[10px] px-4 pb-[10px] pt-[calc(env(safe-area-inset-top,0px)+10px)]">
          <div className="flex min-w-0 items-center gap-3">
            {showNavigationTrigger && resolvedOpenNavigation ? (
              <AcceleratorMobileNavigationTrigger onClick={resolvedOpenNavigation} />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="mb-[1px] flex min-w-0 items-center gap-[6px] text-[11px] text-[#87857C]">
                <span className="inline-flex shrink-0 items-center rounded-[4px] bg-[#F6F5F2] px-[6px] py-[1px] text-[10px] font-medium uppercase tracking-[0.02em] text-[#46443E]">
                  Accelerator
                </span>
                <span className="truncate">{args.data.tenantName ?? "Accelerator tenant"}</span>
              </div>
              <div className="truncate text-[17px] font-semibold tracking-[-0.015em] text-[#1B1B18]">
                Fleet
              </div>
            </div>
          </div>

          {args.directoryHref ? (
            <PathwaiButton href={args.directoryHref} colorway="surface" size="compact">
              Directory
            </PathwaiButton>
          ) : null}
        </div>
      </div>

      <section className="mx-auto w-full max-w-[1080px] px-4 pb-0 pt-[14px] sm:px-6 sm:pt-6 lg:px-7">
        <div className="mb-[16px] sm:mb-[22px]">
          <div className="mb-2 inline-flex items-center rounded-[999px] border border-[rgba(27,27,24,0.1)] bg-white px-3 py-[6px] text-[11px] font-medium uppercase tracking-[0.04em] text-[#6A675D]">
            Accelerator fleet workspace
          </div>
          <h1 className="m-0 text-[26px] font-medium tracking-[-0.03em] text-[#1B1B18] sm:text-[34px]">
            {args.data.tenantName ?? "Accelerator tenant"}
          </h1>
          <p className="mb-0 mt-2 max-w-[620px] text-[13px] leading-[1.6] text-[#87857C] sm:text-[14px]">
            Cohort and program operations stay separate from the member directory, but should feel just as calm and legible. This view keeps fleet membership, startup readiness, and template lineage visible in one place.
          </p>
        </div>

        <div className="overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.14)] bg-white shadow-[0_1px_2px_rgba(27,27,24,0.03),0_4px_16px_rgba(27,27,24,0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-[rgba(27,27,24,0.08)] px-4 py-3 sm:px-5">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                Portfolio operations
              </div>
              <div className="mt-1 text-[13px] leading-[1.55] text-[#6A675D]">
                Use fleet as the cohort operations surface. Keep broad founder discovery in the directory.
              </div>
            </div>
            {args.directoryHref ? (
              <PathwaiButton href={args.directoryHref} colorway="accent" size="compact">
                Open directory
              </PathwaiButton>
            ) : null}
          </div>

          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-5">
            {[
              { label: "Fleets", value: String(args.data.counts.fleets) },
              { label: "Portfolios", value: String(args.data.counts.portals) },
              { label: "Investor-ready", value: String(args.data.counts.investorReady) },
              { label: "Needs inputs", value: String(args.data.counts.needsInputs) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 py-3"
              >
                <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  {item.label}
                </div>
                <div className="mt-1 text-[24px] font-medium tracking-[-0.03em] text-[#1B1B18]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
