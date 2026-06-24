import { redirect } from "next/navigation";
import { buildSuperAdminSolutionDesignHref } from "@/lib/accelerator/workspace-pages/solutions-routes";

type TenantMipadSolutionPageProps = {
  params: Promise<{ tenantSlug: string; solutionSlug: string }>;
};

export default async function TenantMipadSolutionPage({
  params,
}: TenantMipadSolutionPageProps) {
  const { solutionSlug, tenantSlug } = await params;
  redirect(buildSuperAdminSolutionDesignHref(tenantSlug, solutionSlug));
}
