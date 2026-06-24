"use client";

import { ExternalLink } from "lucide-react";
import type { AskCitationRef } from "@/lib/accelerator/ask";
import { WorkspaceHrefLink } from "./ask-view-utils";

export function AskCitationList({ citations }: { citations: readonly AskCitationRef[] }) {
  return citations.map((citation, index) => {
    const body = (
      <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] bg-[var(--color-ai-highlight-soft)] px-2 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium text-[#1B1B18]">{citation.title}</div>
            <div className="mt-1 text-[12.5px] leading-5 text-[#46443E]">{citation.summary}</div>
          </div>
          {citation.href ? <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#87857C]" /> : null}
        </div>
      </div>
    );

    return citation.href
      ? <WorkspaceHrefLink key={citation.id} href={citation.href} className="block transition hover:-translate-y-px">{body}</WorkspaceHrefLink>
      : <div key={citation.id}>{body}</div>;
  });
}
