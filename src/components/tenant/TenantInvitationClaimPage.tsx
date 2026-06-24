"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

async function readJson<T>(response: Response): Promise<T | null> {
  return response.json().catch(() => null) as Promise<T | null>;
}

export function TenantInvitationClaimPage({
  ctaLabel,
  description,
  invitedEmail,
  redirectHref,
  signInHref,
  signedInEmail,
  status,
  successMessage,
  summaryLabel,
  tenantName,
  title,
  token,
}: {
  ctaLabel: string;
  description: string;
  invitedEmail: string;
  redirectHref: string;
  signInHref: string;
  signedInEmail: string | null;
  status: InvitationStatus;
  successMessage: string;
  summaryLabel: string | null;
  tenantName: string;
  title: string;
  token: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedSignedInEmail = signedInEmail?.trim().toLowerCase() ?? null;
  const normalizedInvitedEmail = invitedEmail.trim().toLowerCase();
  const emailMismatch = Boolean(normalizedSignedInEmail && normalizedSignedInEmail !== normalizedInvitedEmail);
  const canAccept = status === "pending" && normalizedSignedInEmail && !emailMismatch;

  async function handleAccept() {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch("/api/tenant/invitations/accept", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
      });
      const payload = await readJson<{
        error?: string;
        redirectHref?: string;
        successMessage?: string;
      }>(response);

      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to accept invitation.");
      }

      const nextMessage = payload?.successMessage ?? successMessage;
      setStatusMessage(nextMessage);
      router.push(payload?.redirectHref ?? redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to accept invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-6 py-16" style={{ background: "linear-gradient(180deg, #f6f4ef 0%, #fbfaf7 100%)" }}>
      <div className="mx-auto max-w-xl rounded-[32px] border p-8 shadow-sm" style={{ borderColor: "rgba(15, 23, 42, 0.08)", background: "rgba(255,255,255,0.92)" }}>
        {summaryLabel ? (
          <div className="mb-4 inline-flex rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]" style={{ background: "rgba(15, 23, 42, 0.06)", color: "#475569" }}>
            {summaryLabel}
          </div>
        ) : null}

        <h1 className="text-[28px] font-medium tracking-[-0.04em]" style={{ color: "#0f172a" }}>{title}</h1>
        <p className="mt-3 text-[15px] leading-7" style={{ color: "#475569" }}>{description}</p>

        <div className="mt-6 rounded-3xl border px-5 py-4" style={{ borderColor: "rgba(15, 23, 42, 0.08)", background: "#f8f6f1" }}>
          <div className="text-[12px] uppercase tracking-[0.16em]" style={{ color: "#64748b" }}>Invitation details</div>
          <div className="mt-3 text-[15px]" style={{ color: "#0f172a" }}>{tenantName}</div>
          <div className="mt-1 text-[13px]" style={{ color: "#475569" }}>Invited email: {invitedEmail}</div>
          <div className="mt-1 text-[13px]" style={{ color: "#475569" }}>
            Signed in as: {signedInEmail ?? "Not signed in"}
          </div>
        </div>

        {statusMessage ? (
          <div className="mt-5 rounded-2xl border px-4 py-3 text-[13px]" style={{ borderColor: "rgba(20, 120, 90, 0.24)", background: "rgba(20, 120, 90, 0.08)", color: "rgb(20, 120, 90)" }}>
            {statusMessage}
          </div>
        ) : null}
        {errorMessage ? (
          <div className="mt-5 rounded-2xl border px-4 py-3 text-[13px]" style={{ borderColor: "rgba(180, 60, 40, 0.24)", background: "rgba(180, 60, 40, 0.08)", color: "rgb(146, 41, 24)" }}>
            {errorMessage}
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {!signedInEmail ? (
            <Link
              href={signInHref}
              className="inline-flex h-11 items-center rounded-full px-5 text-[13px] font-medium text-white"
              style={{ background: "#0f172a" }}
            >
              Sign in to continue
            </Link>
          ) : canAccept ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAccept()}
              className="inline-flex h-11 items-center rounded-full px-5 text-[13px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: "#0f172a" }}
            >
              {busy ? "Accepting..." : ctaLabel}
            </button>
          ) : (
            <Link
              href={emailMismatch ? signInHref : redirectHref}
              className="inline-flex h-11 items-center rounded-full border px-5 text-[13px] font-medium"
              style={{ borderColor: "rgba(15, 23, 42, 0.12)", color: "#0f172a" }}
            >
              {emailMismatch ? "Sign in with the invited email" : "Open workspace"}
            </Link>
          )}
        </div>

        {status === "accepted" ? (
          <p className="mt-4 text-[13px]" style={{ color: "#475569" }}>
            This invitation has already been accepted. Open the workspace with the invited account.
          </p>
        ) : null}
        {status === "revoked" ? (
          <p className="mt-4 text-[13px]" style={{ color: "#475569" }}>
            This invitation has been revoked. Ask the workspace owner for a new invite.
          </p>
        ) : null}
        {status === "expired" ? (
          <p className="mt-4 text-[13px]" style={{ color: "#475569" }}>
            This invitation has expired. Ask the workspace owner for a fresh invite.
          </p>
        ) : null}
        {emailMismatch ? (
          <p className="mt-4 text-[13px]" style={{ color: "#475569" }}>
            The current session email does not match the invited address. Sign in with {invitedEmail} to continue.
          </p>
        ) : null}
      </div>
    </main>
  );
}
