"use client";

import { UserRound } from "lucide-react";
import {
  AuthButton,
  AuthFieldLabel,
  AuthHelpText,
  AuthInlineMessage,
  AuthInput,
  AuthPanel,
} from "@/components/auth/AuthPortalSurface";
import type { PortalAccessViewData } from "./CustomerPortalAccessGate";

type FormProps = {
  accessDenied: boolean;
  email: string;
  loading: boolean;
  message: string;
  onEmailChange: (value: string) => void;
  onGoogle: () => void;
  onMagicLink: (event: React.FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
};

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

export function AcceleratorPortalAccessGateAside({ accessDenied, context }: { accessDenied: boolean; context: PortalAccessViewData }) {
  return (
    <>
      <AuthPanel>
        <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-bfn-ink-3)", marginBottom: 10 }}>Founder access</div>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 550, letterSpacing: "-0.01em", color: "var(--color-bfn-ink)" }}>{context.portal.roomName}</div>
          <div style={{ fontSize: 12.5, lineHeight: 1.65, color: "var(--color-bfn-ink-3)" }}>
            {accessDenied ? "This signed-in account does not match the founder profile owner yet." : context.portal.intro}
          </div>
        </div>
      </AuthPanel>

      <AuthPanel>
        <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-bfn-ink-3)", marginBottom: 10 }}>Founder email</div>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 550, letterSpacing: "-0.01em", color: "var(--color-bfn-ink)" }}>{context.invitation?.email ?? "Use the founder email from intake"}</div>
          <div style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--color-bfn-ink-3)" }}>
            Sign in with the same founder email used during intake, or reopen the original secure profile link.
          </div>
        </div>
      </AuthPanel>
    </>
  );
}

function SignOutButton({ loading, onSignOut }: Pick<FormProps, "loading" | "onSignOut">) {
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <button type="button" onClick={onSignOut} disabled={loading} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 40, padding: "0 16px", borderRadius: 12, border: "1px solid var(--color-bfn-line)", background: "var(--color-bfn-surface)", color: "var(--color-bfn-ink)", fontSize: 13, fontWeight: 550, letterSpacing: "-0.01em", boxShadow: "0 1px 0 rgba(10,10,8,0.02)", opacity: loading ? 0.7 : 1 }}>
        <UserRound style={{ width: 14, height: 14 }} />
        Use another email
      </button>
    </div>
  );
}

export function AcceleratorPortalAccessGateForm({ accessDenied, email, loading, message, onEmailChange, onGoogle, onMagicLink, onSignOut }: FormProps) {
  const tone = message.includes("Check") ? "success" : message.length > 0 ? "error" : null;

  return (
    <div style={{ margin: "0 auto", width: "100%", maxWidth: 392, textAlign: "left" }}>
      <form onSubmit={onMagicLink} style={{ display: "grid", gap: 12 }}>
        <AuthButton type="button" onClick={onGoogle} disabled={loading} tone="secondary" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          {googleIcon}
          <span>Continue with Google</span>
        </AuthButton>
        <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "4px 0 2px", color: "var(--color-bfn-ink-4)", fontSize: 11, textAlign: "center" }}>
          <div style={{ flex: 1, height: 1, background: "var(--color-bfn-line)" }} />
          <span>or</span>
          <div style={{ flex: 1, height: 1, background: "var(--color-bfn-line)" }} />
        </div>
        <label>
          <AuthFieldLabel>Founder email</AuthFieldLabel>
          <AuthInput type="email" required value={email} onChange={(event) => onEmailChange(event.target.value)} placeholder="founder@email.com" autoComplete="email" />
        </label>
        <AuthButton type="submit" disabled={loading} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4 }}>
          <span>{loading ? "Sending link..." : "Send magic link"}</span>
          {arrowIcon}
        </AuthButton>
      </form>

      {tone ? <AuthInlineMessage tone={tone}>{message}</AuthInlineMessage> : null}

      <div style={{ marginTop: 24, textAlign: "center", display: "grid", gap: 10 }}>
        <AuthHelpText>
          Need help?{" "}
          <a href="mailto:support@coarray.com?subject=Founder%20portal%20access%20help" style={{ color: "var(--color-bfn-ink-2)", fontWeight: 500, textDecoration: "none", borderBottom: "0.5px solid var(--color-bfn-line-3)", paddingBottom: 1 }}>
            Contact your workspace admin
          </a>
        </AuthHelpText>
        {accessDenied ? <SignOutButton loading={loading} onSignOut={onSignOut} /> : null}
      </div>
    </div>
  );
}
