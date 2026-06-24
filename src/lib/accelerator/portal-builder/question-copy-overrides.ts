import type {
  PortalBuilderInstantiationQuestionCopy,
} from "./question-contracts";

export const PORTAL_BUILDER_QUESTION_COPY_METADATA_KEY = "portalBuilderQuestionCopy";

export type PortalBuilderQuestionCopyOverrides = Record<string, PortalBuilderInstantiationQuestionCopy>;

export function portalBuilderQuestionCopyKey(args: {
  childIdentity: string;
}) {
  return args.childIdentity;
}

export function readPortalBuilderQuestionCopyOverrides(metadata: unknown): PortalBuilderQuestionCopyOverrides {
  const record = isRecord(metadata) ? metadata : {};
  const stored = record[PORTAL_BUILDER_QUESTION_COPY_METADATA_KEY];
  if (!isRecord(stored)) return {};

  return Object.fromEntries(Object.entries(stored).flatMap(([key, value]) => {
    if (!isRecord(value)) return [];
    if (typeof value.prompt !== "string" || typeof value.helper !== "string") return [];
    return [[key, { helper: value.helper, prompt: value.prompt }]];
  }));
}

export function mergePortalBuilderQuestionCopyOverride({
  current,
  key,
  nextCopy,
}: {
  current: PortalBuilderQuestionCopyOverrides;
  key: string;
  nextCopy: PortalBuilderInstantiationQuestionCopy;
}): PortalBuilderQuestionCopyOverrides {
  return {
    ...current,
    [key]: nextCopy,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
