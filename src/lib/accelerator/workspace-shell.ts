import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";

export const ACCELERATOR_WORKSPACE_SHELL_COUNT_KEYS = [
  "ask",
  "campaigns",
  "directory",
  "gated",
  "questionnaires",
  "requests",
] as const;

export type AcceleratorWorkspaceShellCountKey =
  typeof ACCELERATOR_WORKSPACE_SHELL_COUNT_KEYS[number];

export type AcceleratorWorkspaceShellSnapshot = {
  askHref: string;
  campaignsHref: string | null;
  counts: Record<AcceleratorWorkspaceShellCountKey, number>;
  directoryHref: string;
  enabledPages: readonly AcceleratorWorkspacePageKey[];
  solutionsHref?: string | null;
  questionnairesHref: string | null;
  requestsHref: string;
  resultsHref: string;
  sessionUserEmail: string | null;
  sessionUserName: string | null;
  settingsHref: string | null;
  tenantName: string;
  tenantSlug: string;
  workspaceSubtitle: string | null;
};

export type CachedAcceleratorWorkspaceShellSnapshot = {
  fetchedAt: number;
  shell: AcceleratorWorkspaceShellSnapshot | null;
};

export const ACCELERATOR_WORKSPACE_SHELL_MAX_AGE_SECONDS = 30;
export const ACCELERATOR_WORKSPACE_SHELL_STALE_WHILE_REVALIDATE_SECONDS = 60;

export const ACCELERATOR_WORKSPACE_SHELL_CACHE_CONTROL =
  `private, max-age=${ACCELERATOR_WORKSPACE_SHELL_MAX_AGE_SECONDS}, stale-while-revalidate=${ACCELERATOR_WORKSPACE_SHELL_STALE_WHILE_REVALIDATE_SECONDS}`;

export const ACCELERATOR_WORKSPACE_SHELL_STALE_MS =
  ACCELERATOR_WORKSPACE_SHELL_MAX_AGE_SECONDS * 1000;
export const ACCELERATOR_WORKSPACE_SHELL_NEXT_CACHE_REVALIDATE_SECONDS =
  ACCELERATOR_WORKSPACE_SHELL_STALE_MS / 1000;
