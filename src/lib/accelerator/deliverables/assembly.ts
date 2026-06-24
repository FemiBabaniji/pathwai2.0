import type { AcceleratorDeliverableDraft } from "./contracts";
import { BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE } from "./templates";

export function assembleBfnFounderMemberDeliverableDraft(args: {
  artifactRef: string;
  memberId: string;
  primitiveRunIds: readonly string[];
  sourceRefs: readonly string[];
  summaryDraft: string;
  title?: string | null;
}): AcceleratorDeliverableDraft {
  const title = readString(args.title) ?? `${BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE.title}: ${args.memberId}`;
  return {
    schema: "coarray.deliverable.draft",
    version: 1,
    deliverableKind: BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE.deliverableKind,
    title,
    content: {
      memberId: args.memberId,
      summaryDraft: args.summaryDraft,
      title,
    },
    sourceRefs: uniqueStrings(args.sourceRefs),
    primitiveRunIds: uniqueStrings(args.primitiveRunIds),
    artifactRef: args.artifactRef,
  };
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}
