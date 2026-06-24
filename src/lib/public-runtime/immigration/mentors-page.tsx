import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ImmigrationAssignedMentorsPageClient from "@/components/portal/immigration/ImmigrationAssignedMentorsPageClient";
import {
  readPublicPortalSearchParam,
  resolvePublicPortalPageRedirectPathWithServiceRole,
} from "@/lib/public-runtime/shared/boundary";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ImmigrationMentorsPage(props: PageProps) {
  const { slug } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const token = readPublicPortalSearchParam(resolvedSearchParams.token);
  const invite = readPublicPortalSearchParam(resolvedSearchParams.invite);
  const headerStore = await headers();
  const redirectPath = await resolvePublicPortalPageRedirectPathWithServiceRole({
    expectedRuntimeFamily: "immigration",
    pathname: `/i/portal/${slug}/mentors`,
    slug,
    token,
    invite,
    hostname: headerStore.get("x-forwarded-host") || headerStore.get("host"),
  });

  if (redirectPath) {
    redirect(redirectPath);
  }

  return <ImmigrationAssignedMentorsPageClient slug={slug} runtimeFamily="immigration" />;
}
