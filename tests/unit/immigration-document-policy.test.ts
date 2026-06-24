import { describe, expect, it } from "vitest";
import {
  buildImmigrationDocumentFallbackPolicy,
  evaluateImmigrationDocumentAccessPolicy,
} from "@/lib/immigration/document-policy";

describe("immigration document policy", () => {
  it("builds sensitive retention policy for immigration identity records", () => {
    const policy = buildImmigrationDocumentFallbackPolicy({
      securityProfile: "sensitive_documents",
      classification: "passport",
      at: "2026-05-07T12:00:00.000Z",
    });

    expect(policy).toMatchObject({
      sensitivity: "sensitive",
      scanStatus: "pending",
      retentionPolicy: "immigration_identity_record",
      accessPolicy: "portal_owner_only",
    });
    expect(policy.retentionExpiresAt).toBe("2028-05-06T12:00:00.000Z");
  });

  it("fails closed when sensitive immigration retention is missing", () => {
    const result = evaluateImmigrationDocumentAccessPolicy({
      classification: "passport",
      hasOwnerAccess: true,
      policy: {
        sensitivity: "sensitive",
        scanStatus: "ready",
        retentionPolicy: "immigration_identity_record",
        retentionExpiresAt: null,
        quarantinedAt: null,
        accessPolicy: "portal_owner_only",
      },
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "Sensitive immigration document retention policy is incomplete.",
      reason: "retention_missing",
      sensitive: true,
      policy: {
        sensitivity: "sensitive",
        scanStatus: "ready",
        retentionPolicy: "immigration_identity_record",
        retentionExpiresAt: null,
        quarantinedAt: null,
        accessPolicy: "portal_owner_only",
      },
    });
  });

  it("fails closed when a sensitive immigration document has an unsafe access policy", () => {
    const result = evaluateImmigrationDocumentAccessPolicy({
      classification: "financial_proof",
      hasOwnerAccess: true,
      policy: {
        sensitivity: "sensitive",
        scanStatus: "ready",
        retentionPolicy: "immigration_financial_record",
        retentionExpiresAt: "2027-05-07T12:00:00.000Z",
        quarantinedAt: null,
        accessPolicy: "portal_link_access",
      },
    });

    expect(result).toMatchObject({
      ok: false,
      status: 403,
      reason: "access_policy_violation",
    });
  });

  it("uses a short-lived signed URL for ready sensitive immigration documents", () => {
    const result = evaluateImmigrationDocumentAccessPolicy({
      classification: "passport",
      hasOwnerAccess: true,
      policy: {
        sensitivity: "sensitive",
        scanStatus: "ready",
        retentionPolicy: "immigration_identity_record",
        retentionExpiresAt: "2027-05-07T12:00:00.000Z",
        quarantinedAt: null,
        accessPolicy: "portal_owner_only",
      },
    });

    expect(result).toMatchObject({
      ok: true,
      sensitive: true,
      signedUrlTtlSeconds: 60,
    });
  });

  it("keeps standard immigration documents on the normal public signed URL TTL", () => {
    const result = evaluateImmigrationDocumentAccessPolicy({
      classification: "supporting_document",
      hasOwnerAccess: false,
      policy: {
        sensitivity: "standard",
        scanStatus: "not_required",
        retentionPolicy: "standard_portal_document",
        retentionExpiresAt: null,
        quarantinedAt: null,
        accessPolicy: "portal_link_access",
      },
    });

    expect(result).toMatchObject({
      ok: true,
      sensitive: false,
      signedUrlTtlSeconds: 300,
    });
  });
});
