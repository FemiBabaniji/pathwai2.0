import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AcceleratorPortalPageClient from "@/components/portal/accelerator/AcceleratorPortalPageClient";
import { preloadAcceleratorPortalPageEngagement } from "@/lib/accelerator/public-api";
import {
  getPortalServiceRoleDb,
  readPublicPortalSearchParam,
  resolvePublicPortalPageBoundaryWithServiceRole,
} from "@/lib/public-runtime/shared/boundary";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AcceleratorPortalPage(props: PageProps) {
  const { slug } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const token = readPublicPortalSearchParam(resolvedSearchParams.token);
  const invite = readPublicPortalSearchParam(resolvedSearchParams.invite);
  const headerStore = await headers();
  const hostname = headerStore.get("x-forwarded-host") || headerStore.get("host");
  const { boundary, redirectPath } = await resolvePublicPortalPageBoundaryWithServiceRole({
    expectedRuntimeFamily: "accelerator",
    pathname: `/t/portal/${slug}`,
    slug,
    token,
    invite,
    hostname,
  });

  if (redirectPath) {
    redirect(redirectPath);
  }

  const db = getPortalServiceRoleDb();
  const initialEngagement = db
    ? await preloadAcceleratorPortalPageEngagement({
        db,
        slug,
        token,
        invite,
        pathname: `/t/portal/${slug}`,
        hostname,
        resolvedBoundary: boundary,
      })
    : null;

  return (
    <AcceleratorPortalPageClient
      slug={slug}
      runtimeFamily="accelerator"
      initialEngagement={initialEngagement}
    />
  );
}
