"use client";

import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";
import type { DirectoryInferenceResponse } from "./directory-page-helpers";

export type AcceleratorDirectoryTransport = {
  inferPath: string;
};

export const DEFAULT_ACCELERATOR_DIRECTORY_TRANSPORT = {
  inferPath: "/api/accelerator/network-directory/infer",
} satisfies AcceleratorDirectoryTransport;

export async function inferAcceleratorDirectoryMatches(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  activeScope: DirectoryScope;
  currentPage: number;
  inviteToken?: string | null;
  pageSize: number;
  query: string;
  searchMode: DirectorySearchMode;
  signal: AbortSignal;
  tenantSlug: string;
  transport: AcceleratorDirectoryTransport;
  fromSlug?: string | null;
}) {
  const response = await fetch(args.transport.inferPath, {
    method: "POST",
    credentials: "include",
    headers: {
      "content-type": "application/json",
    },
    signal: args.signal,
    body: JSON.stringify({
      tenantSlug: args.tenantSlug,
      fromSlug: args.fromSlug ?? null,
      accessPortalSlug: args.accessPortalSlug ?? null,
      token: args.accessToken ?? null,
      invite: args.inviteToken ?? null,
      page: args.currentPage,
      pageSize: args.pageSize,
      query: args.query,
      scope: args.activeScope,
      searchMode: args.searchMode,
    }),
  });

  return {
    payload: response.ok ? await response.json() as DirectoryInferenceResponse : null,
    response,
  };
}
