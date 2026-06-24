import { notFound } from "next/navigation";
import type React from "react";
import { GeneratedPortalRuntimeView } from "@/components/accelerator/generated-portal/GeneratedPortalRuntimeView";
import { GeneratedPortalCommunityEntry } from "@/components/accelerator/generated-portal/GeneratedPortalCommunityEntry";
import { loadServerUserContext } from "@/lib/auth/server-user";
import { resolveGeneratedPortalRuntimeAccess } from "@/lib/accelerator/app-runtime";

export const dynamic = "force-dynamic";

export default async function GeneratedPortalAppPage({
  params,
  searchParams,
}: {
  params: Promise<{ portalId: string }>;
  searchParams: Promise<{ releaseId?: string }>;
}) {
  const [{ portalId }, query, { user }] = await Promise.all([
    params,
    searchParams,
    loadServerUserContext(),
  ]);
  const releaseId = typeof query.releaseId === "string" ? query.releaseId : null;
  if (!releaseId) notFound();
  const access = await resolveGeneratedPortalRuntimeAccess({
    portalId,
    releaseId,
    user: user ? { id: user.id } : null,
  });
  if (access.status === "not_found") notFound();
  if (access.status === "login_required") {
    return (
      <main style={shellStyle}>
        <GeneratedPortalCommunityEntry
          loginHref={`/auth/login?next=${encodeURIComponent(access.entrypointHref)}`}
          portalId={access.portalId}
        />
      </main>
    );
  }

  if (access.status === "community_self_serve_activation_required") {
    return (
      <main style={shellStyle}>
        <GeneratedPortalCommunityEntry
          actionHref={access.activationHref}
          actionLabel="Activate member portal"
          portalId={access.portalId}
        />
      </main>
    );
  }

  if (access.status === "denied") {
    return (
      <main style={shellStyle}>
        <section style={panelStyle}>
          <p style={eyebrowStyle}>Portal app</p>
          <h1 style={headingStyle}>Access unavailable</h1>
          <p style={bodyStyle}>
            This generated app requires tenant membership and a matching portal relationship.
            Reason: {access.reason}.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main style={shellStyle}>
      <GeneratedPortalRuntimeView
        portalApp={access.portalApp}
        runtimeState={access.runtimeState}
        userLabel={user?.email ?? user?.id ?? "member"}
      />
    </main>
  );
}

const shellStyle = {
  minHeight: "100vh",
  background: "#f4f3ef",
  color: "#1a1a19",
  fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Segoe UI, sans-serif",
} satisfies React.CSSProperties;

const panelStyle = {
  maxWidth: 760,
  margin: "0 auto",
  padding: "56px 32px",
} satisfies React.CSSProperties;

const eyebrowStyle = {
  margin: "0 0 10px",
  color: "#8a8882",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
} satisfies React.CSSProperties;

const headingStyle = {
  margin: 0,
  fontSize: 42,
  lineHeight: 1.05,
  letterSpacing: "-0.03em",
} satisfies React.CSSProperties;

const bodyStyle = {
  margin: "16px 0 0",
  color: "#6f6d66",
  fontSize: 16,
  lineHeight: 1.55,
} satisfies React.CSSProperties;
