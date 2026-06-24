import { notFound, redirect } from "next/navigation";
import {
  AuthButton,
  AuthFieldLabel,
  AuthHelpText,
  AuthInlineMessage,
  AuthInput,
  AuthPanel,
  AuthPortalSurface,
} from "@/components/auth/AuthPortalSurface";
import {
  hasBfnDemoAdminPageSession,
  isBfnDemoAdminGateEnabledForTenant,
  normalizeBfnDemoAdminNextPath,
} from "@/lib/accelerator/bfn/demo-admin-access";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

type DemoAdminSearchParams = {
  error?: string | string[];
  next?: string | string[];
};

function readString(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  if (Array.isArray(value)) {
    return value.find((entry) => entry.trim().length > 0)?.trim() ?? null;
  }
  return null;
}

export default async function BfnDemoAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<DemoAdminSearchParams>;
}) {
  const [{ tenantSlug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant || !isBfnDemoAdminGateEnabledForTenant(tenant.slug)) {
    notFound();
  }

  const nextPath = normalizeBfnDemoAdminNextPath(readString(resolvedSearchParams.next), tenant.slug);
  if (await hasBfnDemoAdminPageSession(tenant.slug)) {
    redirect(nextPath);
  }

  const error = readString(resolvedSearchParams.error);

  return (
    <AuthPortalSurface
      eyebrow="Demo access"
      title={`${tenant.name} admin`}
      subtitle="Enter the temporary demo password to open the BFN admin workspace without using email or SSO."
    >
      <div style={{ margin: "0 auto", width: "100%", maxWidth: 392 }}>
        <AuthPanel>
          <form action="/api/demo/bfn-admin/access" method="post" style={{ display: "grid", gap: 12 }}>
            <input type="hidden" name="tenantSlug" value={tenant.slug} />
            <input type="hidden" name="next" value={nextPath} />

            <label>
              <AuthFieldLabel>Password</AuthFieldLabel>
              <AuthInput
                type="password"
                name="password"
                autoComplete="current-password"
                autoFocus
                required
              />
            </label>

            <AuthButton type="submit">
              Continue to admin
            </AuthButton>
          </form>
        </AuthPanel>

        {error ? (
          <AuthInlineMessage tone="error">
            {error === "invalid"
              ? "That password did not match the demo gate."
              : "Demo admin access is not available right now."}
          </AuthInlineMessage>
        ) : null}

        <div style={{ marginTop: 18, textAlign: "center" }}>
          <AuthHelpText>
            This temporary gate only applies to the BFN demo admin workspace.
          </AuthHelpText>
        </div>
      </div>
    </AuthPortalSurface>
  );
}
