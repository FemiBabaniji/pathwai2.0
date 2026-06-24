import { redirect } from "next/navigation";
import { buildSuperAdminSolutionsHref } from "@/lib/accelerator/workspace-pages/solutions-routes";

type TenantSolutionsPageProps = {
  params: Promise<{ tenantSlug: string }>;
};

export default async function TenantSolutionsPage({
  params,
}: TenantSolutionsPageProps) {
  const { tenantSlug } = await params;
  redirect(buildSuperAdminSolutionsHref(tenantSlug));
}
