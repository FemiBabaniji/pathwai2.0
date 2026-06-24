import type { AcceleratorWorkspacePageProps } from "@/lib/accelerator/workspace-context";
import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";

export type TenantParams = Promise<{ tenantSlug: string }>;
export type WorkspaceContentProps = { params: TenantParams } & AcceleratorWorkspacePageProps;
export type OptionalSearchContentProps = WorkspaceContentProps & {
  searchParams?: Promise<AcceleratorWorkspaceRouteSearchParams>;
};
export type SearchContentProps = WorkspaceContentProps & {
  searchParams: Promise<AcceleratorWorkspaceRouteSearchParams>;
};
