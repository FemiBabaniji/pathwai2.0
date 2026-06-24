"use client";

import type { AskAnswerBlock, AskCitationRef } from "@/lib/accelerator/ask";
import { WorkspaceHrefLink } from "./ask-view-utils";

export function AskAnswerBlocks(props: {
  blocks: readonly AskAnswerBlock[];
  citationLookup?: ReadonlyMap<string, AskCitationRef>;
  citationNumbers: ReadonlyMap<string, number>;
  headingClassName: string;
  paragraphClassName: string;
  pillClassName: string;
}) {
  const { blocks, citationLookup, citationNumbers, headingClassName, paragraphClassName, pillClassName } = props;
  return blocks.map((block, index) => {
    if (block.kind === "heading") {
      return <h2 key={`${block.kind}:${index}`} className={headingClassName}>{block.text}</h2>;
    }

    return (
      <p key={`${block.kind}:${index}`} className={paragraphClassName}>
        {block.text}
        {block.citationIds && block.citationIds.length > 0 ? (
          <>
            {" "}
            {block.citationIds.map((citationId) => {
              const number = citationNumbers.get(citationId);
              if (!number) return null;
              const citation = citationLookup?.get(citationId);
              const pill = <span className={pillClassName}>{number}</span>;
              return citation?.href
                ? <WorkspaceHrefLink key={citationId} href={citation.href} className="inline-flex align-[1px]">{pill}</WorkspaceHrefLink>
                : <span key={citationId} className="inline-flex align-[1px]">{pill}</span>;
            })}
          </>
        ) : null}
      </p>
    );
  });
}
