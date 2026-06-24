"use client";

import type { CSSProperties } from "react";
import { Download } from "lucide-react";
import { PortalDropdownTrigger } from "@/components/portal-system/PortalDropdownPrimitives";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

export function ResultsExportTrigger({
  open,
}: {
  open: boolean;
}) {
  return (
    <PortalDropdownTrigger
      aria-expanded={open ? "true" : "false"}
      aria-label="Export results"
      className="h-[38px] min-w-[132px] justify-start gap-[8px] rounded-full px-[15px] text-[12.5px] font-semibold text-white transition hover:-translate-y-[1px]"
      icon={<Download className="h-3 w-3 text-[#B8A4F0]" strokeWidth={1.7} />}
      showChevron={false}
      style={{
        borderColor: "#1B1B18",
        background: "#1B1B18",
        color: "#FFFFFF",
        boxShadow: "0 1px 0 rgba(255,255,255,0.06) inset, 0 4px 14px rgba(27,27,24,0.18)",
      }}
      trailing={(
        <span
          className="ml-auto inline-flex h-[16px] items-center rounded-[4px] bg-white/10 px-[5px] text-[10px] text-white/75"
          style={T.monoLabel as CSSProperties}
        >
          ⌘G
        </span>
      )}
    >
      Export
    </PortalDropdownTrigger>
  );
}
