"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type TeamRole = "owner" | "admin" | "editor" | "viewer";
type InvitableRole = Exclude<TeamRole, "owner">;

type TeamMember = {
  createdAt: string;
  email: string | null;
  fullName: string | null;
  invitedBy: string | null;
  joinedAt: string | null;
  role: TeamRole;
  tenantId: string;
  updatedAt: string;
  userId: string;
};

type TeamInvitation = {
  acceptedAt: string | null;
  acceptedBy: string | null;
  createdAt: string;
  email: string;
  expiresAt: string;
  id: string;
  invitedBy: string | null;
  metadata: Record<string, unknown>;
  revokedAt: string | null;
  revokedBy: string | null;
  role: InvitableRole;
  status: "pending" | "accepted" | "revoked" | "expired";
  tenantId: string;
  updatedAt: string;
};

type CommunityAppOption = {
  accessMode: "tenant_members";
  appId: string;
  entrypointHref: string;
  label: string;
  portalId: string;
  releaseId: string;
  solutionSlug: string;
  updatedAt: string | null;
};

const ROLE_RANK: Record<TeamRole, number> = {
  owner: 3,
  admin: 2,
  editor: 1,
  viewer: 0,
};

function formatTimestamp(value: string | null) {
  if (!value) return "Not available";
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

function canMutateMember(actorRole: TeamRole, targetRole: TeamRole) {
  return ROLE_RANK[actorRole] > ROLE_RANK[targetRole];
}

function canGrantRole(actorRole: TeamRole, nextRole: InvitableRole) {
  return ROLE_RANK[actorRole] > ROLE_RANK[nextRole];
}

async function readJson<T>(response: Response): Promise<T | null> {
  return response.json().catch(() => null) as Promise<T | null>;
}

function buildInviteDestinationOptions(apps: readonly CommunityAppOption[]) {
  const appDestinations = apps.map((app) => ({
    app,
    key: `${app.portalId}:${app.releaseId}`,
    label: `${app.label} app`,
  }));
  const workspaceDestination = { app: null, key: "workspace", label: "Workspace dashboard" };
  return appDestinations.length > 0 ? [...appDestinations, workspaceDestination] : [workspaceDestination];
}

function readInvitationDestinationLabel(
  invitation: TeamInvitation,
  apps: readonly CommunityAppOption[],
) {
  const metadata = invitation.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return "Workspace";
  const summaryLabel = typeof metadata.summaryLabel === "string" && metadata.summaryLabel.trim().length > 0
    ? metadata.summaryLabel.trim()
    : null;
  const redirectHref = typeof metadata.redirectHref === "string" ? metadata.redirectHref : null;
  const app = redirectHref
    ? apps.find((option) => redirectHref.startsWith(option.entrypointHref))
    : null;
  return app ? `${app.label} app` : summaryLabel ?? "Workspace";
}

export function TenantTeamManagementPage({
  actorRole,
  communityAppOptions,
  initialInvitations,
  initialMembers,
  settingsHref,
  tenantName,
}: {
  actorRole: TeamRole;
  communityAppOptions: CommunityAppOption[];
  initialInvitations: TeamInvitation[];
  initialMembers: TeamMember[];
  settingsHref: string;
  tenantName: string;
}) {
  const inviteRoleOptions = useMemo(() => (
    (["admin", "editor", "viewer"] as const).filter((role) => canGrantRole(actorRole, role))
  ), [actorRole]);
  const inviteDestinationOptions = useMemo(() => buildInviteDestinationOptions(communityAppOptions), [communityAppOptions]);
  const [email, setEmail] = useState("");
  const [inviteDestinationKey, setInviteDestinationKey] = useState(inviteDestinationOptions[0]?.key ?? "workspace");
  const [inviteRole, setInviteRole] = useState<InvitableRole>(inviteRoleOptions[0] ?? "viewer");
  const [members, setMembers] = useState<TeamMember[]>(initialMembers);
  const [invitations, setInvitations] = useState<TeamInvitation[]>(initialInvitations);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const selectedInviteDestination = useMemo(() => (
    inviteDestinationOptions.find((option) => option.key === inviteDestinationKey)
  ), [inviteDestinationKey, inviteDestinationOptions]);
  const effectiveInviteRoleOptions = useMemo(() => (
    selectedInviteDestination?.app
      ? inviteRoleOptions.filter((role) => role !== "viewer")
      : inviteRoleOptions
  ), [inviteRoleOptions, selectedInviteDestination?.app]);

  useEffect(() => {
    if (!effectiveInviteRoleOptions.includes(inviteRole) && effectiveInviteRoleOptions[0]) {
      setInviteRole(effectiveInviteRoleOptions[0]);
    }
  }, [effectiveInviteRoleOptions, inviteRole]);

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setErrorMessage("Enter an email address to send an invitation.");
      setStatusMessage(null);
      return;
    }

    setInviteBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch("/api/tenant/members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          portalId: selectedInviteDestination?.app?.portalId,
          releaseId: selectedInviteDestination?.app?.releaseId,
          role: inviteRole,
        }),
      });
      const payload = await readJson<{
        emailDelivery?: { error?: string; success?: boolean };
        error?: string;
        invitation?: TeamInvitation;
      }>(response);

      if (!response.ok || !payload?.invitation) {
        throw new Error(payload?.error ?? "Failed to create invitation.");
      }

      setInvitations((current) => [payload.invitation!, ...current.filter((entry) => entry.id !== payload.invitation!.id)]);
      setEmail("");
      setStatusMessage(
        payload.emailDelivery?.success === false
          ? `Invitation saved, but email delivery failed: ${payload.emailDelivery.error ?? "unknown provider error"}.`
          : selectedInviteDestination?.app ? "Community app login sent." : "Invitation sent.",
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create invitation.");
    } finally {
      setInviteBusy(false);
    }
  }

  async function handleRoleChange(userId: string, role: InvitableRole) {
    setBusyKey(`member:${userId}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/tenant/members/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role }),
      });
      const payload = await readJson<{ error?: string; member?: TeamMember }>(response);
      if (!response.ok || !payload?.member) {
        throw new Error(payload?.error ?? "Failed to update member role.");
      }

      setMembers((current) => current.map((member) => (
        member.userId === userId ? payload.member! : member
      )));
      setStatusMessage("Member role updated.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to update member role.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveMember(userId: string, label: string) {
    if (!window.confirm(`Remove ${label} from the workspace?`)) {
      return;
    }

    setBusyKey(`member:${userId}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/tenant/members/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const payload = await readJson<{ error?: string; ok?: boolean }>(response);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Failed to remove member.");
      }

      setMembers((current) => current.filter((member) => member.userId !== userId));
      setStatusMessage("Member removed.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to remove member.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRevokeInvitation(invitationId: string, emailAddress: string) {
    if (!window.confirm(`Revoke the pending invitation for ${emailAddress}?`)) {
      return;
    }

    setBusyKey(`invitation:${invitationId}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/tenant/invitations/${encodeURIComponent(invitationId)}`, {
        method: "DELETE",
      });
      const payload = await readJson<{ error?: string; invitation?: TeamInvitation }>(response);
      if (!response.ok || !payload?.invitation) {
        throw new Error(payload?.error ?? "Failed to revoke invitation.");
      }

      setInvitations((current) => current.filter((invitation) => invitation.id !== invitationId));
      setStatusMessage("Invitation revoked.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to revoke invitation.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="px-6 pb-20 pt-7">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.18em]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Workspace access
            </div>
            <h1 className="mt-2 text-[24px] font-medium tracking-[-0.03em]" style={{ color: "var(--color-bfn-ink)" }}>
              Team access for {tenantName}
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-6" style={{ color: "var(--color-bfn-ink-3)" }}>
              Invite operators, adjust their roles, and revoke pending access without dropping into SQL.
            </p>
          </div>

          <Link
            href={settingsHref}
            className="inline-flex h-10 items-center rounded-full border px-4 text-[13px] font-medium transition hover:opacity-80"
            style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
          >
            Back to settings
          </Link>
        </div>

        {statusMessage ? (
          <div className="mb-4 rounded-2xl border px-4 py-3 text-[13px]" style={{ borderColor: "rgba(20, 120, 90, 0.24)", background: "rgba(20, 120, 90, 0.08)", color: "rgb(20, 120, 90)" }}>
            {statusMessage}
          </div>
        ) : null}
        {errorMessage ? (
          <div className="mb-4 rounded-2xl border px-4 py-3 text-[13px]" style={{ borderColor: "rgba(180, 60, 40, 0.24)", background: "rgba(180, 60, 40, 0.08)", color: "rgb(146, 41, 24)" }}>
            {errorMessage}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)]">
          <section className="rounded-[28px] border p-6" style={{ borderColor: "var(--color-bfn-line)", background: "rgba(255,255,255,0.82)" }}>
            <div className="mb-5">
              <h2 className="text-[18px] font-medium tracking-[-0.02em]" style={{ color: "var(--color-bfn-ink)" }}>Active members</h2>
              <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Owners can grant admin, editor, or viewer access. Admins can manage editors and viewers.
              </p>
            </div>

            <div className="space-y-4">
              {members.length === 0 ? (
                <div className="rounded-2xl border border-dashed px-4 py-5 text-[13px]" style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-3)" }}>
                  No extra workspace members yet.
                </div>
              ) : members.map((member) => {
                const mutable = canMutateMember(actorRole, member.role);
                const memberBusy = busyKey === `member:${member.userId}`;
                const displayLabel = member.fullName?.trim() || member.email || member.userId;
                const roleOptions = (["admin", "editor", "viewer"] as const).filter((role) => (
                  member.role === role || canGrantRole(actorRole, role)
                ));

                return (
                  <div
                    key={member.userId}
                    className="rounded-2xl border px-4 py-4"
                    style={{ borderColor: "var(--color-bfn-line)", background: "rgba(248, 246, 241, 0.64)" }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[15px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{displayLabel}</div>
                        <div className="mt-1 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          {member.email ?? "No email on profile"} · Joined {formatTimestamp(member.joinedAt ?? member.createdAt)}
                        </div>
                      </div>
                      <span
                        className="rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em]"
                        style={{
                          background: member.role === "owner" ? "rgba(15, 23, 42, 0.1)" : "rgba(15, 23, 42, 0.06)",
                          color: "var(--color-bfn-ink)",
                        }}
                      >
                        {member.role}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <label className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        Role
                      </label>
                      <select
                        value={member.role === "owner" ? "owner" : member.role}
                        disabled={!mutable || memberBusy || member.role === "owner"}
                        onChange={(event) => void handleRoleChange(member.userId, event.target.value as InvitableRole)}
                        className="h-10 min-w-[150px] rounded-full border bg-white px-4 text-[13px]"
                        style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
                      >
                        {member.role === "owner" ? <option value="owner">owner</option> : null}
                        {roleOptions.map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!mutable || memberBusy}
                        onClick={() => void handleRemoveMember(member.userId, displayLabel)}
                        className="inline-flex h-10 items-center rounded-full border px-4 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
                        style={{ borderColor: "rgba(146, 41, 24, 0.18)", color: "rgb(146, 41, 24)" }}
                      >
                        {memberBusy ? "Working..." : "Remove"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="space-y-6">
            <section className="rounded-[28px] border p-6" style={{ borderColor: "var(--color-bfn-line)", background: "rgba(255,255,255,0.82)" }}>
              <div className="mb-5">
                <h2 className="text-[18px] font-medium tracking-[-0.02em]" style={{ color: "var(--color-bfn-ink)" }}>Invite operator</h2>
                <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Send an email invite that routes the operator into the prepared workspace.
                </p>
              </div>

              <form className="space-y-4" onSubmit={(event) => void handleInvite(event)}>
                <div>
                  <label className="mb-1 block text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="operator@example.com"
                    className="h-11 w-full rounded-2xl border bg-white px-4 text-[14px]"
                    style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>Role</label>
                  <select
                    value={inviteRole}
                    onChange={(event) => setInviteRole(event.target.value as InvitableRole)}
                    className="h-11 w-full rounded-2xl border bg-white px-4 text-[14px]"
                    style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
                  >
                    {effectiveInviteRoleOptions.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                {inviteDestinationOptions.length > 1 ? (
                  <div>
                    <label className="mb-1 block text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>Login destination</label>
                    <select
                      value={inviteDestinationKey}
                      onChange={(event) => setInviteDestinationKey(event.target.value)}
                      className="h-11 w-full rounded-2xl border bg-white px-4 text-[14px]"
                      style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
                    >
                      {inviteDestinationOptions.map((destination) => (
                        <option key={destination.key} value={destination.key}>{destination.label}</option>
                      ))}
                    </select>
                  </div>
                ) : null}
                <button
                  type="submit"
                  disabled={inviteBusy || effectiveInviteRoleOptions.length === 0}
                  className="inline-flex h-11 items-center rounded-full px-5 text-[13px] font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ background: "var(--color-bfn-ink)" }}
                >
                  {inviteBusy ? "Sending..." : inviteDestinationKey === "workspace" ? "Send invitation" : "Send app login"}
                </button>
              </form>
            </section>

            <section className="rounded-[28px] border p-6" style={{ borderColor: "var(--color-bfn-line)", background: "rgba(255,255,255,0.82)" }}>
              <div className="mb-5">
                <h2 className="text-[18px] font-medium tracking-[-0.02em]" style={{ color: "var(--color-bfn-ink)" }}>Pending invitations</h2>
                <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Pending invites stay here until they are accepted, revoked, or expired.
                </p>
              </div>

              <div className="space-y-3">
                {invitations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed px-4 py-5 text-[13px]" style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-3)" }}>
                    No pending invitations.
                  </div>
                ) : invitations.map((invitation) => {
                  const invitationBusy = busyKey === `invitation:${invitation.id}`;

                  return (
                    <div
                      key={invitation.id}
                      className="rounded-2xl border px-4 py-4"
                      style={{ borderColor: "var(--color-bfn-line)", background: "rgba(248, 246, 241, 0.64)" }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{invitation.email}</div>
                          <div className="mt-1 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                            {invitation.role} · {readInvitationDestinationLabel(invitation, communityAppOptions)} · Expires {formatTimestamp(invitation.expiresAt)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={invitationBusy}
                          onClick={() => void handleRevokeInvitation(invitation.id, invitation.email)}
                          className="inline-flex h-10 items-center rounded-full border px-4 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)" }}
                        >
                          {invitationBusy ? "Working..." : "Revoke"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
