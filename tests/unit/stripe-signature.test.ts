import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { verifyStripeWebhookSignature } from "@/lib/billing/stripe";

describe("verifyStripeWebhookSignature", () => {
  it("rejects invalid HMAC signatures", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    expect(() => verifyStripeWebhookSignature("{}", "t=123,v1=deadbeef")).toThrow(/Invalid Stripe signature/);
  });

  it("accepts valid HMAC signatures", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    const payload = JSON.stringify({
      id: "evt_123",
      type: "customer.subscription.updated",
      created: 1_711_000_000,
      data: { object: {} },
    });
    const signedPayload = `123.${payload}`;
    const signature = crypto
      .createHmac("sha256", "whsec_test")
      .update(signedPayload, "utf8")
      .digest("hex");

    const event = verifyStripeWebhookSignature(payload, `t=123,v1=${signature}`);
    expect(event.id).toBe("evt_123");
    expect(event.type).toBe("customer.subscription.updated");
  });
});
