"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  AuthInlineMessage,
  AuthLinkButton,
  AuthPanel,
  AuthPortalSurface,
} from "@/components/auth/AuthPortalSurface";

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<AuthErrorPageFallback />}>
      <AuthErrorPageContent />
    </Suspense>
  );
}

function AuthErrorPageContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("error_code");
  const message = searchParams.get("message");
  const description = getErrorDescription(message, code);

  return (
    <AuthPortalSurface
      eyebrow="Authentication"
      title="We couldn’t finish sign-in on this host"
      subtitle="This now uses the same portal shell language as the rest of the workspace, and the local callback flow stays on your current reachable host instead of bouncing to a stale Cloudflare origin."
      aside={(
        <AuthPanel>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--color-bfn-ink-3)",
              marginBottom: 12,
            }}
          >
            Recovery steps
          </div>
          <div style={{ display: "grid", gap: 12, fontSize: 14, lineHeight: 1.7, color: "var(--color-bfn-ink-2)" }}>
            <div>Request a fresh sign-in link before retrying. Older links keep the original callback host they were created with.</div>
            <div>If you are in local development, stay on the same `lvh.me`, `localhost`, or LAN URL from login through callback.</div>
          </div>
        </AuthPanel>
      )}
    >
      <div style={{ display: "grid", gap: 16, maxWidth: 680 }}>
        <AuthPanel>
          <div style={{ fontSize: 16, lineHeight: 1.75, color: "var(--color-bfn-ink-2)" }}>
            {description}
          </div>
          {code ? (
            <div style={{ marginTop: 18 }}>
              <AuthInlineMessage tone="neutral">
                Error code: <b>{code}</b>
              </AuthInlineMessage>
            </div>
          ) : null}
        </AuthPanel>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <AuthLinkButton href="/auth/login">Back to login</AuthLinkButton>
        </div>
      </div>
    </AuthPortalSurface>
  );
}

function AuthErrorPageFallback() {
  return (
    <AuthPortalSurface
      eyebrow="Authentication"
      title="Loading sign-in details"
      subtitle="We’re checking the callback result and preparing the right portal-auth state for this host."
    >
      <AuthPanel>
        <div style={{ fontSize: 15, lineHeight: 1.7, color: "var(--color-bfn-ink-2)" }}>
          Loading error details...
        </div>
      </AuthPanel>
    </AuthPortalSurface>
  );
}

function getErrorDescription(message?: string | null, code?: string | null) {
  if (code === "pkce_code_verifier_not_found") {
    return "This sign-in started on a different host. In local development, stay on the same host you opened first, such as lvh.me or your 192.168.x.x phone URL, and request a fresh sign-in link.";
  }

  if (message && message.trim().length > 0) {
    return message;
  }

  return "The login link may have expired or already been used. Please try signing in again.";
}
