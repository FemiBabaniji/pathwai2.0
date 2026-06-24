import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AssignedMentorsPageClient from "@/components/portal/accelerator/AssignedMentorsPageClient";
import {
  readPublicPortalSearchParam,
  resolvePublicPortalPageRedirectPathWithServiceRole,
} from "@/lib/public-runtime/shared/boundary";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AcceleratorMentorsPage(props: PageProps) {
  const { slug } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const token = readPublicPortalSearchParam(resolvedSearchParams.token);
  const invite = readPublicPortalSearchParam(resolvedSearchParams.invite);
  const headerStore = await headers();
  const redirectPath = await resolvePublicPortalPageRedirectPathWithServiceRole({
    expectedRuntimeFamily: "accelerator",
    pathname: `/t/portal/${slug}/mentors`,
    slug,
    token,
    invite,
    hostname: headerStore.get("x-forwarded-host") || headerStore.get("host"),
  });

  if (redirectPath) {
    redirect(redirectPath);
  }

  return <AssignedMentorsPageClient slug={slug} runtimeFamily="accelerator" />;
}
