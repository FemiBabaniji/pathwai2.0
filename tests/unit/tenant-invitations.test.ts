import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  acceptTenantInvitation,
  buildAcceptUrl,
  createTenantInvitation,
  expirePendingInvitations,
  hashInvitationToken,
  revokeTenantInvitation,
} from "@/lib/tenant/invitations";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const mockSendManagedEmail = vi.fn();

vi.mock("@/lib/email/client", () => ({
  sendManagedEmail: (...args: unknown[]) => mockSendManagedEmail(...args),
}));

describe("tenant invitations lib", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSendManagedEmail.mockResolvedValue({ success: true, providerMessageId: "msg_1", fromAddress: "noreply@example.com" });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("hashes tokens deterministically", () => {
    expect(hashInvitationToken("abc")).toBe(hashInvitationToken("abc"));
    expect(hashInvitationToken("abc")).not.toBe(hashInvitationToken("abcd"));
    expect(hashInvitationToken("abc")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("builds an accept URL with the token URL-encoded", () => {
    expect(buildAcceptUrl("https://example.com/", "tok+abc/=")).toBe("https://example.com/invite/tok%2Babc%2F%3D");
    expect(buildAcceptUrl("https://example.com", "abc")).toBe("https://example.com/invite/abc");
  });

  it("creates an invitation, persists hashed token, and sends managed email", async () => {
    let inserted: Record<string, unknown> | null = null;
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return { data: { id: "tenant-1", owner_user_id: "owner-user" } };
      }
      if (state.table === "profiles" && state.action === "select") {
        return { data: { email: "owner@acme.com" } };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: [] };
      }
      if (state.table === "tenant_invitations" && state.action === "insert") {
        inserted = state.values as Record<string, unknown>;
        return {
          data: {
            id: "inv-1",
            tenant_id: "tenant-1",
            email: (inserted as { email?: string }).email,
            role: (inserted as { role?: string }).role,
            status: "pending",
            token_hash: (inserted as { token_hash?: string }).token_hash,
            expires_at: (inserted as { expires_at?: string }).expires_at,
            invited_by: (inserted as { invited_by?: string }).invited_by,
            metadata: (inserted as { metadata?: unknown }).metadata,
            created_at: "2026-04-27T00:00:00Z",
            updated_at: "2026-04-27T00:00:00Z",
          },
        };
      }
      if (state.table === "tenant_membership_audit_events" && state.action === "insert") {
        return { data: null };
      }
      return { data: null };
    });

    const result = await createTenantInvitation(db as never, {
      tenantId: "tenant-1",
      tenantName: "Acme",
      email: "  Teammate@Example.com  ",
      role: "editor",
      invitedByUserId: "owner-user",
      inviterEmail: "owner@acme.com",
      acceptUrlBase: "https://acme.coarray.com",
    });

    expect(result.invitation.email).toBe("teammate@example.com");
    expect(result.invitation.role).toBe("editor");
    expect(result.tokenIssued).toBeTruthy();
    expect(result.tokenIssued.length).toBeGreaterThan(20);

    expect(inserted).toBeTruthy();
    expect(inserted!.token_hash).toBe(hashInvitationToken(result.tokenIssued));
    expect(inserted!.token_hash).not.toBe(result.tokenIssued);

    expect(mockSendManagedEmail).toHaveBeenCalledTimes(1);
    const sendArgs = mockSendManagedEmail.mock.calls[0][0];
    expect(sendArgs.tenantId).toBe("tenant-1");
    expect(sendArgs.to).toBe("teammate@example.com");
    expect(sendArgs.html).toContain("/invite/");
    expect(sendArgs.html).toContain(result.tokenIssued);

    const audit = findQuery(db.queries, "tenant_membership_audit_events", "insert");
    expect((audit?.values as { event_kind?: string }).event_kind).toBe("invitation_sent");
  });

  it("rejects creating an invitation that duplicates an existing pending row", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants") return { data: { id: "tenant-1", owner_user_id: "owner-user" } };
      if (state.table === "profiles") return { data: null };
      if (state.table === "tenant_members") return { data: [] };
      if (state.table === "tenant_invitations" && state.action === "insert") {
        return { error: { code: "23505", message: "duplicate key value violates unique constraint" } };
      }
      return { data: null };
    });

    await expect(
      createTenantInvitation(db as never, {
        tenantId: "tenant-1",
        tenantName: "Acme",
        email: "dup@example.com",
        role: "editor",
        invitedByUserId: "owner-user",
        inviterEmail: "owner@acme.com",
        acceptUrlBase: "https://acme.coarray.com",
      }),
    ).rejects.toThrow(/already exists/);
  });

  it("rejects inviting an existing workspace member", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants") return { data: { id: "tenant-1", owner_user_id: "owner-user" } };
      if (state.table === "profiles" && state.filters.some((f) => f.op === "eq" && f.column === "user_id")) {
        return { data: { email: "owner@acme.com" } };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: [{ user_id: "member-1" }] };
      }
      if (state.table === "profiles" && state.filters.some((f) => f.op === "ilike")) {
        return { data: { user_id: "member-1" } };
      }
      return { data: null };
    });

    await expect(
      createTenantInvitation(db as never, {
        tenantId: "tenant-1",
        tenantName: "Acme",
        email: "member@example.com",
        role: "editor",
        invitedByUserId: "owner-user",
        inviterEmail: "owner@acme.com",
        acceptUrlBase: "https://acme.coarray.com",
      }),
    ).rejects.toThrow(/already a workspace member/);
  });

  it("revokes a pending invitation and emits audit", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_invitations" && state.action === "select") {
        return {
          data: {
            id: "inv-1",
            tenant_id: "tenant-1",
            email: "x@example.com",
            role: "editor",
            status: "pending",
            expires_at: "2099-01-01T00:00:00Z",
            metadata: {},
          },
        };
      }
      if (state.table === "tenant_invitations" && state.action === "update") {
        return {
          data: {
            id: "inv-1",
            tenant_id: "tenant-1",
            email: "x@example.com",
            role: "editor",
            status: "revoked",
            expires_at: "2099-01-01T00:00:00Z",
            metadata: {},
          },
        };
      }
      return { data: null };
    });

    const revoked = await revokeTenantInvitation(db as never, {
      tenantId: "tenant-1",
      invitationId: "inv-1",
      actorUserId: "owner-user",
    });
    expect(revoked.status).toBe("revoked");
    const audit = findQuery(db.queries, "tenant_membership_audit_events", "insert");
    expect((audit?.values as { event_kind?: string }).event_kind).toBe("invitation_revoked");
  });

  it("accepts an invitation through the atomic database claim RPC", async () => {
    const db = createSupabaseMock(
      () => ({ data: null }),
      (state) => {
        if (state.fn === "tenant_invitations_accept") {
          return {
            data: {
              already_member: false,
              invitation: {
                id: "inv-1",
                tenant_id: "tenant-1",
                email: "user@example.com",
                role: "editor",
                status: "accepted",
                expires_at: "2099-01-01T00:00:00Z",
                invited_by: "owner-user",
                metadata: {},
              },
            },
          };
        }
        return { data: null };
      },
    );

    const result = await acceptTenantInvitation(db as never, {
      token: "plain-token",
      userId: "user-1",
      userEmail: "user@example.com",
    });

    expect(result.invitation.status).toBe("accepted");
    expect(result.alreadyMember).toBe(false);

    expect(findRpcCall(db.rpcCalls, "tenant_invitations_accept", (call) => {
      const args = call.args as Record<string, unknown>;
      return args.p_token_hash === hashInvitationToken("plain-token")
        && args.p_user_id === "user-1"
        && args.p_user_email === "user@example.com";
    })).toBeTruthy();
    expect(findQuery(db.queries, "tenant_members", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "tenant_invitations", "update")).toBeFalsy();
  });

  it("rejects acceptance when the user's email does not match the invitation", async () => {
    const db = createSupabaseMock(
      () => ({ data: null }),
      () => ({ error: { message: "This invitation was sent to a different email address" } }),
    );

    await expect(
      acceptTenantInvitation(db as never, {
        token: "plain-token",
        userId: "user-1",
        userEmail: "imposter@example.com",
      }),
    ).rejects.toThrow(/different email/);
    expect(findQuery(db.queries, "tenant_members", "insert")).toBeFalsy();
  });

  it("rejects acceptance of an expired invitation", async () => {
    const db = createSupabaseMock(
      () => ({ data: null }),
      () => ({ error: { message: "This invitation has expired" } }),
    );

    await expect(
      acceptTenantInvitation(db as never, {
        token: "plain-token",
        userId: "user-1",
        userEmail: "user@example.com",
      }),
    ).rejects.toThrow(/expired/);
    expect(findQuery(db.queries, "tenant_members", "insert")).toBeFalsy();
  });

  it("does not create client-side membership side effects when an acceptance claim loses the race", async () => {
    const db = createSupabaseMock(
      () => ({ data: null }),
      () => ({ error: { message: "This invitation has already been accepted" } }),
    );

    await expect(
      acceptTenantInvitation(db as never, {
        token: "plain-token",
        userId: "user-1",
        userEmail: "user@example.com",
      }),
    ).rejects.toThrow(/already been accepted/);
    expect(findQuery(db.queries, "tenant_members", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "tenant_membership_audit_events", "insert")).toBeFalsy();
  });

  it("expires pending invitations whose expires_at is past now and audits each", async () => {
    const expiredRows = [
      { id: "inv-1", tenant_id: "tenant-1", email: "a@example.com", role: "editor" },
      { id: "inv-2", tenant_id: "tenant-1", email: "b@example.com", role: "viewer" },
    ];
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_invitations" && state.action === "update") {
        return { data: expiredRows };
      }
      return { data: null };
    });

    const result = await expirePendingInvitations(db as never, { now: new Date("2026-04-27T12:00:00Z") });
    expect(result.expired).toBe(2);

    const audits = db.queries.filter((q) => q.table === "tenant_membership_audit_events" && q.action === "insert");
    expect(audits).toHaveLength(2);
    expect((audits[0].values as { event_kind?: string }).event_kind).toBe("invitation_expired");
  });
});
