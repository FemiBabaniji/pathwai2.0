import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  buildHospitalityTallyPortalRequest,
  flattenTallyFields,
  verifyTallySignature,
} from "@/lib/hospitality/tally";

describe("hospitality tally mapping", () => {
  it("flattens Tally fields and maps a routed corporate submission into a portal create request", () => {
    const payload = {
      eventId: "evt-1",
      eventType: "FORM_RESPONSE",
      createdAt: "2026-04-19T18:00:00.000Z",
      data: {
        submissionId: "sub-1",
        formId: "form-1",
        formName: "Corporate Intake",
        fields: [
          { label: "tenant_slug", value: "thehospitalitybrand" },
          { label: "template_override", value: "corporate" },
          { label: "lead_source", value: "website" },
          { label: "campaign", value: "corporate_q2_2026" },
          { label: "company", value: "Meridian Labs" },
          { label: "contact_name", value: "Maya Patel" },
          { label: "contact_email", value: "maya@meridianlabs.example" },
          {
            label: "markets",
            value: ["tor-1", "mia-1"],
            options: [
              { id: "tor-1", text: "Toronto" },
              { id: "mia-1", text: "Miami" },
            ],
          },
          { label: "volume", value: "15" },
          { label: "budget_band", value: "$3-6k per stay" },
          { label: "timeline", value: "2026-06-01" },
          { label: "special_requirements", value: "Downtown walk-to-work inventory" },
        ],
      },
    };

    const normalized = buildHospitalityTallyPortalRequest(payload);

    expect(flattenTallyFields(payload.data.fields)).toMatchObject({
      tenant_slug: "thehospitalitybrand",
      template_override: "corporate",
      lead_source: "website",
      campaign: "corporate_q2_2026",
      company: "Meridian Labs",
      markets: ["Toronto", "Miami"],
      volume: "15",
    });

    expect(normalized).toMatchObject({
      tenantSlug: "thehospitalitybrand",
      templateRef: "corporate",
      ownerName: "David Chen",
      ownerEmail: "david@example.com",
      name: "Meridian Labs workspace",
      source: "tally:form-1:sub-1",
      dedupeKey: "tally:form-1:sub-1",
      client: {
        name: "Meridian Labs",
        externalRef: "sub-1",
        type: "organization",
      },
      seedData: expect.objectContaining({
        company: "Meridian Labs",
        contact_name: "Maya Patel",
        contact_email: "maya@meridianlabs.example",
        markets: ["Toronto", "Miami"],
        volume: 15,
        budget_band: "$3-6k per stay",
        lead_source: "website",
        campaign: "corporate_q2_2026",
      }),
    });
  });

  it("prioritizes template_override when the routed form omits inquiry_type", () => {
    const normalized = buildHospitalityTallyPortalRequest({
      eventId: "evt-2",
      eventType: "FORM_RESPONSE",
      data: {
        submissionId: "sub-2",
        formId: "form-owner",
        formName: "Owner Intake",
        fields: [
          { label: "tenant_slug", value: "thehospitalitybrand" },
          { label: "template_override", value: "owner" },
          { label: "lead_source", value: "website" },
          { label: "campaign", value: "owner_q2_2026" },
          { label: "owner_name", value: "Sofia Ramirez" },
          { label: "owner_email", value: "sofia@example.com" },
          { label: "property_address", value: "123 Front St W, Toronto" },
        ],
      },
    });

    expect(normalized).toMatchObject({
      tenantSlug: "thehospitalitybrand",
      templateRef: "owner",
      ownerName: "Owner Acquisitions",
      ownerEmail: "owners@example.com",
      client: {
        name: "Sofia Ramirez",
        type: "individual",
      },
      seedData: expect.objectContaining({
        lead_source: "website",
        campaign: "owner_q2_2026",
        owner_name: "Sofia Ramirez",
        owner_email: "sofia@example.com",
        property_address: "123 Front St W, Toronto",
      }),
    });
  });

  it("verifies Tally signatures when a webhook secret is configured", () => {
    vi.stubEnv("TALLY_WEBHOOK_SECRET", "tally-secret");
    const rawBody = JSON.stringify({
      eventId: "evt-1",
      data: {
        submissionId: "sub-1",
      },
    });
    const signature = crypto.createHmac("sha256", "tally-secret").update(rawBody).digest("base64");

    expect(verifyTallySignature(rawBody, signature)).toBe(true);
    expect(verifyTallySignature(rawBody, "invalid-signature")).toBe(false);

    vi.unstubAllEnvs();
  });

  it("verifies signatures against the canonical JSON payload", () => {
    vi.stubEnv("TALLY_WEBHOOK_SECRET", "tally-secret");
    const prettyBody = `{
  "eventId": "evt-1",
  "data": {
    "submissionId": "sub-1"
  }
}`;
    const signature = crypto
      .createHmac("sha256", "tally-secret")
      .update(JSON.stringify(JSON.parse(prettyBody)))
      .digest("base64");

    expect(verifyTallySignature(prettyBody, signature)).toBe(true);

    vi.unstubAllEnvs();
  });

  it("accepts signatures with a sha256 prefix and hex encoding", () => {
    vi.stubEnv("TALLY_WEBHOOK_SECRET", "tally-secret");
    const rawBody = JSON.stringify({
      eventId: "evt-1",
      data: {
        submissionId: "sub-1",
      },
    });
    const signature = `sha256=${crypto.createHmac("sha256", "tally-secret").update(rawBody).digest("hex")}`;

    expect(verifyTallySignature(rawBody, signature)).toBe(true);

    vi.unstubAllEnvs();
  });
});
