import "server-only";
import { notFound } from "next/navigation";
import { requirePlatformAdminPage } from "@/lib/platform-admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";
import {
  loadAcceleratorWorkspaceContextFromContext,
} from "@/lib/accelerator/workspace-context";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export type SuperAdminSolutionsSearchParams = Record<string, string | string[] | undefined>;

export function readSuperAdminTenantSlug(searchParams: SuperAdminSolutionsSearchParams) {
  return readSingle(searchParams.tenantSlug ?? searchParams.tenant);
}

export async function requireSuperAdminAcceleratorWorkspace(args: {
  nextPath: string;
  tenantSlug: string | null;
}) {
  const platformAdmin = await requirePlatformAdminPage(args.nextPath);
  if (!args.tenantSlug) notFound();

  const tenant = await resolveTenantBySlug(args.tenantSlug);
  if (!tenant) notFound();

  const workspace = await loadAcceleratorWorkspaceContextFromContext({
    isPlatformAdmin: true,
    tenant,
    tenantRole: "owner",
    user: platformAdmin.user,
  });
  if (workspace.vertical !== "accelerator" || !workspace.productConfig) notFound();

  return workspace as EnabledAcceleratorWorkspaceContext;
}

function readSingle(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0]?.trim() || null;
  return value?.trim() || null;
}
