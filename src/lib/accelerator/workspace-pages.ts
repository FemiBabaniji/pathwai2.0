import type { AcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

export type AcceleratorWorkspacePageKey =
  | "directory"
  | "solutions"
  | "fleet"
  | "requests"
  | "results"
  | "campaigns"
  | "questionnaires"
  | "smartIntakes"
  | "records"
  | "ask"
  | "rollout"
  | "settings";

export const ACCELERATOR_WORKSPACE_PAGE_KEYS = [
  "directory",
  "solutions",
  "fleet",
  "requests",
  "results",
  "campaigns",
  "questionnaires",
  "smartIntakes",
  "records",
  "ask",
  "rollout",
  "settings",
] as const satisfies readonly AcceleratorWorkspacePageKey[];

export const DEFAULT_ACCELERATOR_WORKSPACE_PAGE_VISIBILITY = Object.freeze({
  directory: true,
  solutions: true,
  fleet: true,
  requests: true,
  results: true,
  campaigns: true,
  questionnaires: true,
  smartIntakes: true,
  records: true,
  ask: true,
  rollout: true,
  settings: true,
} satisfies Readonly<Record<AcceleratorWorkspacePageKey, boolean>>);

export function normalizeAcceleratorWorkspacePageKeys(
  value: unknown,
) {
  if (!Array.isArray(value)) {
    return null;
  }

  const enabledPageSet = new Set<AcceleratorWorkspacePageKey>();
  for (const pageKey of value) {
    if (typeof pageKey !== "string") {
      continue;
    }

    if ((ACCELERATOR_WORKSPACE_PAGE_KEYS as readonly string[]).includes(pageKey)) {
      enabledPageSet.add(pageKey as AcceleratorWorkspacePageKey);
    }
  }

  return enabledPageSet.size > 0
    ? ACCELERATOR_WORKSPACE_PAGE_KEYS.filter((pageKey) => enabledPageSet.has(pageKey))
    : null;
}

export function isAcceleratorWorkspacePageEnabled(
  enabledPages: readonly AcceleratorWorkspacePageKey[] | null | undefined,
  pageKey: AcceleratorWorkspacePageKey,
) {
  if (!enabledPages) {
    return true;
  }

  return enabledPages.includes(pageKey);
}

export function resolveEnabledAcceleratorWorkspacePageHref(args: {
  enabledPages: readonly AcceleratorWorkspacePageKey[] | null | undefined;
  pageKey: AcceleratorWorkspacePageKey;
  href: string;
}) {
  return isAcceleratorWorkspacePageEnabled(args.enabledPages, args.pageKey)
    ? args.href
    : null;
}

export function resolveFirstEnabledAcceleratorWorkspacePageKey(
  enabledPages: readonly AcceleratorWorkspacePageKey[] | null | undefined,
) {
  if (!enabledPages) {
    return ACCELERATOR_WORKSPACE_PAGE_KEYS[0] ?? null;
  }

  return ACCELERATOR_WORKSPACE_PAGE_KEYS.find((pageKey) => enabledPages.includes(pageKey)) ?? null;
}

export function buildAcceleratorWorkspacePageHrefMap(
  workspacePaths: AcceleratorWorkspacePaths,
) {
  return {
    directory: workspacePaths.directory,
    solutions: workspacePaths.solutions ?? `${workspacePaths.dashboard}/solutions`,
    fleet: workspacePaths.fleet,
    requests: workspacePaths.requests,
    results: workspacePaths.results,
    campaigns: workspacePaths.campaigns,
    questionnaires: workspacePaths.questionnaires,
    smartIntakes: workspacePaths.smartIntakes,
    records: workspacePaths.records,
    ask: workspacePaths.ask,
    rollout: workspacePaths.rollout,
    settings: workspacePaths.settings,
  } satisfies Record<AcceleratorWorkspacePageKey, string>;
}

export function resolveFirstEnabledAcceleratorWorkspacePageHref(args: {
  enabledPages: readonly AcceleratorWorkspacePageKey[] | null | undefined;
  hrefByPageKey: Record<AcceleratorWorkspacePageKey, string>;
}) {
  const pageKey = resolveFirstEnabledAcceleratorWorkspacePageKey(args.enabledPages);
  return pageKey ? args.hrefByPageKey[pageKey] : null;
}

export function resolveEnabledAcceleratorWorkspacePageKeys(args: {
  presetEnabledPages: readonly AcceleratorWorkspacePageKey[];
  enabledPagesOverride?: readonly AcceleratorWorkspacePageKey[] | null;
  pageVisibilityOverrides?: Partial<Record<AcceleratorWorkspacePageKey, boolean>> | null;
}) {
  const baseEnabledPages = normalizeAcceleratorWorkspacePageKeys(
    args.enabledPagesOverride ?? args.presetEnabledPages,
  ) ?? [...ACCELERATOR_WORKSPACE_PAGE_KEYS];
  const enabledPageSet = new Set(baseEnabledPages);

  for (const pageKey of ACCELERATOR_WORKSPACE_PAGE_KEYS) {
    const overrideValue = args.pageVisibilityOverrides?.[pageKey];
    if (typeof overrideValue !== "boolean") {
      continue;
    }

    if (overrideValue) {
      enabledPageSet.add(pageKey);
    } else {
      enabledPageSet.delete(pageKey);
    }
  }

  return ACCELERATOR_WORKSPACE_PAGE_KEYS.filter((pageKey) => enabledPageSet.has(pageKey));
}
