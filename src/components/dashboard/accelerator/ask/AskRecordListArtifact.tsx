"use client";

import type { AskArtifact } from "@/lib/accelerator/ask";
import { WorkspaceHrefLink } from "./ask-view-utils";

type RecordListArtifact = Extract<AskArtifact, { kind: "record_list" }>;

export function AskRecordListArtifact(props: {
  artifact: RecordListArtifact;
  mobile?: boolean;
}) {
  const { artifact, mobile = false } = props;
  return (
    <div className={`overflow-hidden border border-[rgba(27,27,24,0.08)] bg-white ${mobile ? "rounded-[14px]" : "rounded-[12px]"}`}>
      <div className={`flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] ${mobile ? "px-[14px] py-[10px]" : "px-4 py-3"}`}>
        <h3 className={`${mobile ? "text-[11px]" : "text-[12px]"} font-semibold uppercase tracking-[0.04em] text-[#87857C]`}>
          {artifact.title}
        </h3>
        {artifact.meta ? <span className={`${mobile ? "text-[11px]" : "text-[12px]"} text-[#46443E]`}>{artifact.meta}</span> : null}
      </div>
      <div>
        {artifact.rows.map((row, rowIndex) => {
          const body = (
            <div
              className={`grid items-center gap-[10px] ${mobile ? "grid-cols-[32px_minmax(0,1fr)_auto] px-[14px] py-3" : "grid-cols-[32px_minmax(0,1fr)_auto] px-4 py-3"} ${rowIndex === artifact.rows.length - 1 ? "" : "border-b border-[rgba(27,27,24,0.08)]"}`}
            >
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F0E5D9] text-[11px] font-semibold text-[#6E4F1A]">{row.initials}</div>
              <div className="min-w-0">
                <div className={`${mobile ? "text-[13.5px]" : "text-[13px]"} truncate font-semibold text-[#1B1B18]`}>{row.name}</div>
                <div className="mt-[1px] truncate text-[11.5px] text-[#87857C]">{row.sub}</div>
                <div className="mt-1 text-[12px] leading-[1.4] text-[#46443E]">{row.reason}</div>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-[7px] py-[2px] text-[10.5px] font-semibold ${row.tone === "warning" ? "bg-[#FBF3DF] text-[#B07300]" : "bg-[#F6F5F2] text-[#46443E]"}`}>
                <span className={`inline-block h-[5px] w-[5px] rounded-full ${row.tone === "warning" ? "bg-[#B07300]" : "bg-[#87857C]"}`} />
                {row.tag}
              </span>
            </div>
          );

          return row.href
            ? <WorkspaceHrefLink key={`${row.name}:${row.sub}`} href={row.href} className="block transition active:bg-[#F6F5F2]">{body}</WorkspaceHrefLink>
            : <div key={`${row.name}:${row.sub}`}>{body}</div>;
        })}
      </div>
      {artifact.footerLabel ? (
        <div className={`flex items-center justify-between border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] ${mobile ? "px-[14px] py-[10px]" : "px-4 py-3"} text-[12px] text-[#87857C]`}>
          <span>{artifact.footerLabel}</span>
          {artifact.footerHref ? <WorkspaceHrefLink href={artifact.footerHref} className="font-medium text-[#46443E]">Open in directory →</WorkspaceHrefLink> : null}
        </div>
      ) : null}
    </div>
  );
}
