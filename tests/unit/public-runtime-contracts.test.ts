import { describe, expect, it } from "vitest";
import {
  normalizePortalInvitationAccessState,
  normalizePortalParticipantAccessState,
} from "@/lib/public-runtime/contracts/participant-access-state";
import {
  normalizePublicRuntimeDocumentPolicyState,
  resolvePublicRuntimeDocumentPolicyState,
} from "@/lib/public-runtime/contracts/document-policy-state";
import { resolveFounderRequestLifecycleState } from "@/lib/public-runtime/contracts/request-lifecycle-state";

describe("public runtime contracts", () => {
  it("merges partial document policy sources onto an explicit fallback contract", () => {
    const policy = resolvePublicRuntimeDocumentPolicyState({
      primary: {
        scanStatus: "ready",
        retentionExpiresAt: "2026-12-31T00:00:00.000Z",
      },
      secondary: {
        sensitivity: "sensitive",
        retentionPolicy: "immigration_identity_record",
        accessPolicy: "portal_owner_only",
      },
      fallback: {
        sensitivity: "standard",
        scanStatus: "pending",
        retentionPolicy: "standard_portal_document",
        retentionExpiresAt: null,
        quarantinedAt: null,
        accessPolicy: "portal_link_access",
      },
    });

    expect(policy).toEqual({
      sensitivity: "sensitive",
      scanStatus: "ready",
      retentionPolicy: "immigration_identity_record",
      retentionExpiresAt: "2026-12-31T00:00:00.000Z",
      quarantinedAt: null,
      accessPolicy: "portal_owner_only",
    });
    expect(normalizePublicRuntimeDocumentPolicyState(policy)).toEqual(policy);
  });

  it("derives founder request lifecycle from explicit state inputs instead of inline branching", () => {
    expect(resolveFounderRequestLifecycleState({
      purpose: "update_request",
      dueAt: "2026-05-01T00:00:00.000Z",
      matchedSubmissionId: "submission-1",
    }).status).toBe("submitted");

    expect(resolveFounderRequestLifecycleState({
      purpose: "context_refresh",
      dueAt: null,
      publishableProposalStatus: "proposed",
    }).status).toBe("review_needed");

    expect(resolveFounderRequestLifecycleState({
      purpose: "stale_profile_nudge",
      dueAt: "2026-05-01T00:00:00.000Z",
      now: Date.parse("2026-05-07T00:00:00.000Z"),
    }).status).toBe("due");
  });

  it("normalizes participant and invitation access into explicit state contracts", () => {
    expect(normalizePortalParticipantAccessState({
      id: "participant-1",
      user_id: "user-1",
      email: "founder@example.com",
      role: "client_contact",
      joined_at: "2026-05-01T12:00:00.000Z",
      last_active_at: "2026-05-06T12:00:00.000Z",
      client_contact_id: "contact-1",
    })).toEqual({
      id: "participant-1",
      name: null,
      userId: "user-1",
      email: "founder@example.com",
      role: "client_contact",
      joinedAt: "2026-05-01T12:00:00.000Z",
      lastActiveAt: "2026-05-06T12:00:00.000Z",
      clientContactId: "contact-1",
    });

    expect(normalizePortalInvitationAccessState({
      row: {
        id: "invite-1",
        engagement_id: "eng-1",
        email: "founder@example.com",
        name: "Founder",
        role: "client_contact",
        invited_at: "2026-05-01T12:00:00.000Z",
        expires_at: "2026-05-30T12:00:00.000Z",
      },
      isExpired: () => false,
    })).toMatchObject({
      id: "invite-1",
      engagementId: "eng-1",
      role: "client_contact",
      status: "valid",
    });
  });
});
