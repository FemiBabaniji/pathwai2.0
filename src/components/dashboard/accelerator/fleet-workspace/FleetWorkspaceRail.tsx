"use client";

import { ChevronRight } from "lucide-react";
import { PathwaiTag } from "@/components/pathwai";
import type { AcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/types";
import { buildFleetStatusTagTone, formatTimestamp, humanizeStatus } from "./format";

export function FleetWorkspaceRail(args: {
  data: AcceleratorFleetWorkspaceData;
  onSelectFleet: (fleetId: string) => void;
  selectedFleetId: string;
}) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white shadow-[0_1px_0_rgba(27,27,24,0.02),0_4px_16px_rgba(27,27,24,0.04)]">
      <div className="border-b border-[rgba(27,27,24,0.08)] px-4 py-3 sm:px-5">
        <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
          Cohorts and programs
        </div>
        <div className="mt-1 text-[13px] leading-[1.55] text-[#6A675D]">
          Choose a fleet to inspect cohort readiness without drifting into sales-pipeline language.
        </div>
      </div>

      {args.data.fleets.length === 0 ? (
        <div className="px-4 py-5 sm:px-5">
          <div className="rounded-[10px] border border-dashed border-[rgba(27,27,24,0.12)] bg-[#FBFBFA] px-4 py-4">
            <div className="text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
              No cohorts are visible yet.
            </div>
            <div className="mt-1 text-[12.5px] leading-[1.6] text-[#87857C]">
              Fleet definitions will appear here once accelerator cohorts or programs have been created for this tenant.
            </div>
          </div>
        </div>
      ) : (
        <div>
          {args.data.fleets.map((fleet, index) => {
            const active = fleet.id === args.selectedFleetId;
            const contextLabel = [fleet.program, fleet.cohort].filter(Boolean).join(" · ") || "Program metadata pending";
            const isAlumni = fleet.semanticRole === "alumni_archive" || fleet.slug === "alumni";

            return (
              <button
                key={fleet.id}
                type="button"
                onClick={() => args.onSelectFleet(fleet.id)}
                className={`w-full px-4 py-3 text-left transition hover:bg-[#F6F5F2] sm:px-5 ${index < args.data.fleets.length - 1 ? "border-b border-[rgba(27,27,24,0.08)]" : ""}`}
                style={{ background: active ? "#F6F5F2" : "transparent" }}
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-medium tracking-[-0.01em] text-[#1B1B18]">
                          {fleet.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11.5px] text-[#87857C]">
                          {contextLabel}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAlumni ? (
                          <span className="inline-flex shrink-0 items-center rounded-full bg-[#F6F5F2] px-[8px] py-[4px] text-[10.5px] font-medium uppercase tracking-[0.03em] text-[#6A675D]">
                            Alumni
                          </span>
                        ) : null}
                        <PathwaiTag tone={buildFleetStatusTagTone(fleet.status)}>
                          {humanizeStatus(fleet.status)}
                        </PathwaiTag>
                      </div>
                    </div>

                    <div className="mt-[7px] flex flex-wrap items-center gap-[8px] text-[11.5px] text-[#87857C]">
                      <span>{fleet.portalCount} startups</span>
                      <span className="text-[#B6B3A8]">·</span>
                      <span>{fleet.investorReadyCount} investor-ready</span>
                      <span className="text-[#B6B3A8]">·</span>
                      <span>{fleet.needsInputsCount} need inputs</span>
                    </div>

                    <div className="mt-[5px] text-[11.5px] text-[#87857C]">
                      Latest profile update {formatTimestamp(fleet.latestPortalAt)}
                    </div>
                  </div>

                  <div className="pt-[2px] text-[#87857C]">
                    <ChevronRight className="h-[14px] w-[14px]" strokeWidth={1.8} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
