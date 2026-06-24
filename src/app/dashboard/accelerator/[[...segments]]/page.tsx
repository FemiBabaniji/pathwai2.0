import { notFound, redirect } from "next/navigation";
import { requireAcceleratorReadPageRole } from "@/lib/accelerator/access";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  buildAcceleratorWorkspacePageHrefMap,
  isAcceleratorWorkspacePageEnabled,
  resolveFirstEnabledAcceleratorWorkspacePageHref,
} from "@/lib/accelerator/workspace-pages";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { createClient } from "@/lib/supabase/server";

const LEGACY_ACCELERATOR_SEGMENT_TO_DESTINATION = {
  ask: "ask",
  campaigns: "campaigns",
  fleet: "fleet",
  questionnaires: "questionnaires",
  requests: "requests",
  results: "results",
  rollout: "rollout",
  settings: "settings",
  "smart-intakes": "smartIntakes",
} as const satisfies Record<string, keyof ReturnType<typeof buildAcceleratorWorkspacePaths>>;

function appendSearchParam(params: URLSearchParams, key: string, value: string | string[] | undefined) {
  if (typeof value === "string") {
    params.append(key, value);
    return;
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      params.append(key, entry);
    }
  }
}

export default async function LegacyAcceleratorRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ segments?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ segments = [] }, query] = await Promise.all([params, searchParams]);
  const legacySegment = segments[0] ?? null;
  const destinationKey = legacySegment
    ? LEGACY_ACCELERATOR_SEGMENT_TO_DESTINATION[
        legacySegment as keyof typeof LEGACY_ACCELERATOR_SEGMENT_TO_DESTINATION
      ]
    : "directory";

  if (!destinationKey) {
    notFound();
  }

  const nextPath = legacySegment
    ? `/dashboard/accelerator/${legacySegment}`
    : "/dashboard/accelerator";
  const context = await requireAcceleratorReadPageRole({ nextPath });
  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: context.tenant.id,
  });

  if (vertical !== "accelerator" || !productConfig) {
    notFound();
  }

  const workspacePaths = buildAcceleratorWorkspacePaths(context.tenant.slug);
  const hrefByPageKey = buildAcceleratorWorkspacePageHrefMap(workspacePaths);
  const requestedPageKey = destinationKey === "smartIntakes" ? "smartIntakes" : destinationKey;
  const redirectHref = isAcceleratorWorkspacePageEnabled(productConfig.enabledPages, requestedPageKey)
    ? workspacePaths[destinationKey]
    : resolveFirstEnabledAcceleratorWorkspacePageHref({
        enabledPages: productConfig.enabledPages,
        hrefByPageKey,
      });

  if (!redirectHref) {
    notFound();
  }

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    appendSearchParam(search, key, value);
  }

  redirect(search.size > 0 ? `${redirectHref}?${search.toString()}` : redirectHref);
}
