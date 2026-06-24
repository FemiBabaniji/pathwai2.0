"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, FileDown, FileText, PanelTop, Plus, Search } from "lucide-react";
import { AcceleratorMobileNavigationTrigger } from "@/components/dashboard/accelerator/sidebar/AcceleratorMobileNavigationTrigger";
import { useAcceleratorWorkspaceNavigation } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceNavigationContext";
import type { NetworkDirectoryBranding } from "./directory-branding";
import { DirectoryHrefLink } from "./DirectoryHrefLink";
import {
  readMobileEyebrowLabel,
  readTopPartnerLabel,
} from "./directory-page-view-helpers";

export function DirectoryTopBar({
  addMemberHref,
  backToPortalHref,
  csvHref,
  handoutHref,
  tenantName,
  branding,
  onOpenNavigation,
  onFocusSearch,
  showExportAction = true,
  operatorHref = null,
  showNavigationTrigger: showNavigationTriggerProp,
}: {
  addMemberHref?: string | null;
  backToPortalHref?: string | null;
  csvHref: string;
  handoutHref: string;
  tenantName: string;
  branding: NetworkDirectoryBranding;
  onOpenNavigation?: () => void;
  onFocusSearch?: () => void;
  showExportAction?: boolean;
  operatorHref?: string | null;
  showNavigationTrigger?: boolean;
}) {
  const navigation = useAcceleratorWorkspaceNavigation();
  const showNavigationTrigger =
    showNavigationTriggerProp ?? navigation?.showNavigationTrigger ?? false;
  const resolvedOpenNavigation = onOpenNavigation ?? navigation?.onOpenNavigation;
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 4);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <div className="sticky top-0 z-10 hidden border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA]/95 backdrop-blur sm:block">
        <div className="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-4 px-6 py-[14px] lg:px-7">
          <div className="flex items-center gap-2 text-[13px] text-[#87857C]">
            <span className="inline-flex items-center rounded-[4px] bg-[#F6F5F2] px-2 py-[2px] text-[11px] font-medium uppercase tracking-[0.02em] text-[#46443E]">
              {readTopPartnerLabel(branding)}
            </span>
            <span>{tenantName}</span>
            <span className="text-[#B6B3A8]">/</span>
            <span className="font-medium text-[#1B1B18]">Directory</span>
          </div>

          <div className="flex flex-wrap items-center gap-[6px]">
            {backToPortalHref ? (
              <DirectoryHrefLink
                href={backToPortalHref}
                className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                style={{ color: "#46443E", whiteSpace: "nowrap" }}
              >
                <ArrowLeft className="h-[14px] w-[14px]" strokeWidth={1.7} />
                Back to my portal
              </DirectoryHrefLink>
            ) : null}
            {showExportAction ? (
              <>
                {operatorHref ? (
                  <a
                    href={operatorHref}
                    className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                    style={{ color: "#46443E", whiteSpace: "nowrap" }}
                  >
                    <PanelTop className="h-[14px] w-[14px]" strokeWidth={1.6} />
                    Operator
                  </a>
                ) : null}
                <a
                  href={handoutHref}
                  className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                  style={{ color: "#46443E", whiteSpace: "nowrap" }}
                >
                  <FileText className="h-[14px] w-[14px]" strokeWidth={1.6} />
                  Handout PDF
                </a>
                <a
                  href={csvHref}
                  download="member-directory.csv"
                  className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                  style={{ color: "#46443E", whiteSpace: "nowrap" }}
                >
                  <FileDown className="h-[14px] w-[14px]" strokeWidth={1.6} />
                  CSV
                </a>
              </>
            ) : null}
            {addMemberHref ? (
              <DirectoryHrefLink
                href={addMemberHref}
                className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] transition hover:opacity-95"
                style={{
                  background: "#1B1B18",
                  border: "0.5px solid #1B1B18",
                  boxShadow: "0 1px 0 rgba(0,0,0,0.1)",
                  color: "#FFFFFF",
                  whiteSpace: "nowrap",
                }}
              >
                <Plus className="h-[14px] w-[14px]" strokeWidth={1.8} />
                Add member
              </DirectoryHrefLink>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className="sticky top-0 z-20 bg-[rgba(251,251,250,0.72)] backdrop-blur-[20px] transition-[border-color] sm:hidden"
        style={{
          borderBottom: `0.5px solid ${
            isScrolled ? "rgba(27,27,24,0.08)" : "transparent"
          }`,
        }}
      >
        <div className="flex items-center justify-between gap-[10px] px-4 pb-[10px] pt-[calc(env(safe-area-inset-top,0px)+10px)]">
          <div className="flex min-w-0 items-center gap-3">
            {showNavigationTrigger && resolvedOpenNavigation ? (
              <AcceleratorMobileNavigationTrigger onClick={resolvedOpenNavigation} />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="mb-[1px] flex min-w-0 items-center gap-[6px] text-[11px] text-[#87857C]">
                <span className="inline-flex shrink-0 items-center rounded-[4px] bg-[#F6F5F2] px-[6px] py-[1px] text-[10px] font-medium uppercase tracking-[0.02em] text-[#46443E]">
                  {readTopPartnerLabel(branding)}
                </span>
                <span className="truncate">
                  {readMobileEyebrowLabel(tenantName, branding)}
                </span>
              </div>
              <div className="truncate text-[17px] font-semibold tracking-[-0.015em] text-[#1B1B18]">
                Directory
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[6px]">
            {showExportAction ? (
              <>
                {operatorHref ? (
                  <a
                    href={operatorHref}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#46443E] transition active:scale-[0.92] active:bg-[#F1F0EC]"
                  >
                    <PanelTop className="h-[17px] w-[17px]" strokeWidth={1.7} />
                    <span className="sr-only">Open operator workspace</span>
                  </a>
                ) : null}
                <a
                  href={handoutHref}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#46443E] transition active:scale-[0.92] active:bg-[#F1F0EC]"
                >
                  <FileText className="h-[17px] w-[17px]" strokeWidth={1.7} />
                  <span className="sr-only">Download handout PDF</span>
                </a>
              </>
            ) : null}
            {onFocusSearch ? (
              <button
                type="button"
                onClick={onFocusSearch}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-[#46443E] transition active:scale-[0.92] active:bg-[#F1F0EC]"
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.7} />
                <span className="sr-only">Focus search</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
