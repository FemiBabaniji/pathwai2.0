"use client";

import { useMemo, useState } from "react";
import { UserRound } from "lucide-react";
import { buildAuthCallbackUrl, getCurrentAuthNextPath, persistAuthNextPath } from "@/lib/auth/redirect";
import {
  AuthButton,
  AuthFieldLabel,
  AuthHelpText,
  AuthInlineMessage,
  AuthInput,
  AuthPortalSurface,
} from "@/components/auth/AuthPortalSurface";
import { createClient } from "@/lib/supabase/client";

export type PortalAccessExperience = "customer" | "accelerator";

export type PortalAccessViewData = {
  experience?: PortalAccessExperience;
  portal: {
    slug: string;
    roomName: string;
    clientName: string;
    brandName: string;
    templateLabel: string;
    headline: string;
    intro: string;
    accentColor: string;
    ownerName: string;
    ownerCompany?: string | null;
    primaryContactName?: string | null;
    primaryContactTitle?: string | null;
  };
  invitation: {
    email: string;
    name: string;
    role: string;
    expiresAt: string;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    status: "valid" | "accepted" | "expired" | "revoked";
  } | null;
};

type CustomerPortalAccessGateProps = {
  context: PortalAccessViewData;
  accessDenied?: boolean;
};

function buildPortalCallbackUrl() {
  return buildAuthCallbackUrl(getCurrentAuthNextPath());
}

function buildPortalOAuthCallbackUrl() {
  return buildAuthCallbackUrl(getCurrentAuthNextPath());
}

function persistPortalOAuthNext() {
  persistAuthNextPath(getCurrentAuthNextPath());
}

function getRoleLabel(value?: string | null) {
  switch (value) {
    case "client_contact":
      return "Client contact";
    case "client_observer":
      return "Client observer";
    default:
      return "Participant";
  }
}

const googleIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 16, height: 16, flexShrink: 0 }}>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const arrowIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" style={{ width: 14, height: 14, strokeWidth: 2 }}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

function renderLeadMeta(context: PortalAccessViewData) {
  return (
    <div
      style={{
        textAlign: "right",
        display: "grid",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 500,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-bfn-ink-3)",
        }}
      >
        Your lead
      </div>
      <div style={{ fontSize: 13, fontWeight: 550, letterSpacing: "-0.01em", color: "var(--color-bfn-ink)" }}>
        {context.portal.ownerName}
      </div>
      <div style={{ fontSize: 12, lineHeight: 1.5, color: "var(--color-bfn-ink-3)" }}>
        {context.portal.ownerCompany ? `${context.portal.ownerCompany} lead` : "Lead consultant"}
      </div>
    </div>
  );
}

function renderAccessNote(context: PortalAccessViewData) {
  return (
    <div
      style={{
        marginTop: 24,
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 500,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-bfn-ink-3)",
          marginBottom: 8,
        }}
      >
        Customer access
      </div>
      {context.invitation ? (
        <div
          style={{
            fontSize: 12.5,
            lineHeight: 1.6,
            color: "var(--color-bfn-ink-3)",
            maxWidth: 520,
            margin: "0 auto",
          }}
        >
          {context.invitation.email}
          {" · "}
          {getRoleLabel(context.invitation.role)}
        </div>
      ) : (
        <div
          style={{
            fontSize: 12.5,
            lineHeight: 1.6,
            color: "var(--color-bfn-ink-3)",
            maxWidth: 520,
            margin: "0 auto",
          }}
        >
          Sign in with the invited email address or a valid shared access link.
        </div>
      )}
    </div>
  );
}

export function CustomerPortalAccessGate({ context, accessDenied = false }: CustomerPortalAccessGateProps) {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState(context.invitation?.email ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleMagicLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: buildPortalCallbackUrl(),
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Check your email for the sign-in link.");
    }

    setLoading(false);
  };

  const handleGoogle = async () => {
    setLoading(true);
    setMessage("");

    persistPortalOAuthNext();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: buildPortalOAuthCallbackUrl(),
      },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    window.location.reload();
  };

  const subtitle = accessDenied
    ? "This account cannot open the portal yet. Sign in with the invited email or use a valid shared link."
    : "Continue with Google, or we’ll send a magic link to the invited email address.";

  const tone = message.includes("Check")
    ? "success"
    : message.length > 0
      ? "error"
      : null;

  return (
    <AuthPortalSurface
      eyebrow={context.portal.templateLabel}
      title={context.portal.headline || `Sign in to reopen ${context.portal.clientName}.`}
      subtitle={subtitle}
      topRight={renderLeadMeta(context)}
    >
      <div style={{ margin: "0 auto", width: "100%", maxWidth: 392, textAlign: "left" }}>
        <form onSubmit={handleMagicLink} style={{ display: "grid", gap: 12 }}>
          <AuthButton
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            tone="secondary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            {googleIcon}
            <span>Continue with Google</span>
          </AuthButton>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              margin: "4px 0 2px",
              color: "var(--color-bfn-ink-4)",
              fontSize: 11,
              textAlign: "center",
            }}
          >
            <div style={{ flex: 1, height: 1, background: "var(--color-bfn-line)" }} />
            <span>or</span>
            <div style={{ flex: 1, height: 1, background: "var(--color-bfn-line)" }} />
          </div>

          <label>
            <AuthFieldLabel>Email</AuthFieldLabel>
            <AuthInput
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>

          <AuthButton
            type="submit"
            disabled={loading}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginTop: 4,
            }}
          >
            <span>{loading ? "Sending link..." : "Send magic link"}</span>
            {arrowIcon}
          </AuthButton>
        </form>

        {tone ? (
          <AuthInlineMessage tone={tone}>
            {message}
          </AuthInlineMessage>
        ) : null}

        <div style={{ marginTop: 24, textAlign: "center", display: "grid", gap: 10 }}>
          <AuthHelpText>
            Need help?{" "}
            <a
              href="mailto:support@coarray.com?subject=Portal%20access%20help"
              style={{
                color: "var(--color-bfn-ink-2)",
                fontWeight: 500,
                textDecoration: "none",
                borderBottom: "0.5px solid var(--color-bfn-line-3)",
                paddingBottom: 1,
              }}
            >
              Contact your workspace admin
            </a>
          </AuthHelpText>
          {accessDenied ? (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={loading}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  minHeight: 40,
                  padding: "0 16px",
                  borderRadius: 12,
                  border: "1px solid var(--color-bfn-line)",
                  background: "var(--color-bfn-surface)",
                  color: "var(--color-bfn-ink)",
                  fontSize: 13,
                  fontWeight: 550,
                  letterSpacing: "-0.01em",
                  boxShadow: "0 1px 0 rgba(10,10,8,0.02)",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                <UserRound style={{ width: 14, height: 14 }} />
                Use another email
              </button>
            </div>
          ) : null}
        </div>

        {renderAccessNote(context)}
      </div>
    </AuthPortalSurface>
  );
}
