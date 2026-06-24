import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  requirePageAcceleratorWorkspaceContext,
  type AcceleratorWorkspaceAccess,
  type AcceleratorWorkspaceContext,
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";
import {
  isAcceleratorWorkspacePageEnabled,
  type AcceleratorWorkspacePageKey,
} from "@/lib/accelerator/workspace-pages";

const ACCELERATOR_WORKSPACE_ACCESS_BY_PAGE_FLAG = {
  ask: "read",
  campaigns: "campaign",
  directory: "read",
  solutions: "campaign",
  fleet: "read",
  questionnaires: "questionnaire",
  records: "read",
  requests: "requests",
  results: "results",
  rollout: "read",
  settings: "campaign",
  smartIntakes: "read",
} satisfies Record<AcceleratorWorkspacePageKey, AcceleratorWorkspaceAccess>;

export type AcceleratorWorkspaceRouteParams = Promise<{ tenantSlug: string }>;
export type AcceleratorWorkspaceRouteSearchParams = Record<string, string | string[] | undefined>;
export type EnabledAcceleratorWorkspaceContext = AcceleratorWorkspaceContext & {
  productConfig: NonNullable<AcceleratorWorkspaceContext["productConfig"]>;
};

type WorkspacePageArgs<
  SearchParams extends AcceleratorWorkspaceRouteSearchParams | undefined,
  Data,
> = {
  flag: AcceleratorWorkspacePageKey;
  loaders: (args: {
    searchParams: SearchParams;
    tenantSlug: string;
    workspace: EnabledAcceleratorWorkspaceContext;
  }) => Data | Promise<Data>;
  params: AcceleratorWorkspaceRouteParams;
  render: (args: {
    data: Data;
    searchParams: SearchParams;
    tenantSlug: string;
    workspace: EnabledAcceleratorWorkspaceContext;
  }) => ReactNode;
  searchParams?: Promise<SearchParams>;
  slug: string;
} & AcceleratorWorkspacePageProps;

export async function WorkspacePage<
  SearchParams extends AcceleratorWorkspaceRouteSearchParams | undefined = AcceleratorWorkspaceRouteSearchParams | undefined,
  Data = undefined,
>(args: WorkspacePageArgs<SearchParams, Data>) {
  const [{ tenantSlug }, resolvedSearchParams] = await Promise.all([
    args.params,
    args.searchParams ?? Promise.resolve(undefined as SearchParams),
  ]);
  const workspace = await requirePageAcceleratorWorkspaceContext({
    access: ACCELERATOR_WORKSPACE_ACCESS_BY_PAGE_FLAG[args.flag],
    acceleratorWorkspace: args.acceleratorWorkspace,
    nextPath: `/${tenantSlug}/dashboard/${args.slug}`,
    tenantSlug,
  });

  if (!workspace.productConfig || !isAcceleratorWorkspacePageEnabled(workspace.productConfig.enabledPages, args.flag)) {
    notFound();
  }

  const enabledWorkspace = workspace as EnabledAcceleratorWorkspaceContext;
  const data = await args.loaders({
    searchParams: resolvedSearchParams,
    tenantSlug,
    workspace: enabledWorkspace,
  });

  return args.render({
    data,
    searchParams: resolvedSearchParams,
    tenantSlug,
    workspace: enabledWorkspace,
  });
}
