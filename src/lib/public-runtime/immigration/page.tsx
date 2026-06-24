import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import ImmigrationPortalPageClient from "@/components/portal/immigration/ImmigrationPortalPageClient";
import {
  readPublicPortalSearchParam,
  resolvePublicPortalPageRedirectPathWithServiceRole,
} from "@/lib/public-runtime/shared/boundary";
import { createClient } from "@/lib/supabase/server";
import { resolveTenantMembership } from "@/lib/tenant/auth";
import { resolveTenantFromHeaderStores } from "@/lib/tenant/resolve";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ImmigrationPortalPage(props: PageProps) {
  const { slug } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const token = readPublicPortalSearchParam(resolvedSearchParams.token);
  const invite = readPublicPortalSearchParam(resolvedSearchParams.invite);
  const headerStore = await headers();
  const redirectPath = await resolvePublicPortalPageRedirectPathWithServiceRole({
    expectedRuntimeFamily: "immigration",
    pathname: `/i/portal/${slug}`,
    slug,
    token,
    invite,
    hostname: headerStore.get("x-forwarded-host") || headerStore.get("host"),
  });

  if (redirectPath) {
    redirect(redirectPath);
  }

  const [cookieStore, supabase] = await Promise.all([cookies(), createClient()]);
  const tenant = await resolveTenantFromHeaderStores(headerStore, cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const membership = tenant && user
    ? await resolveTenantMembership(user.id, tenant)
    : null;
  const allowOperatorActions = Boolean(
    membership
    && (membership.tenantRole === "owner" || membership.tenantRole === "admin" || membership.tenantRole === "editor"),
  );

  return <ImmigrationPortalPageClient slug={slug} allowOperatorActions={allowOperatorActions} />;
}
