import { afterEach, describe, expect, it } from "vitest";
import { createOneTimeCheckoutSession, getStripeCheckoutSession } from "@/lib/billing/stripe";

const ORIGINAL_STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

describe("stripe checkout fallback", () => {
  afterEach(() => {
    if (typeof ORIGINAL_STRIPE_SECRET_KEY === "string") {
      process.env.STRIPE_SECRET_KEY = ORIGINAL_STRIPE_SECRET_KEY;
    } else {
      delete process.env.STRIPE_SECRET_KEY;
    }
  });

  it("creates and rehydrates a static owner-payment checkout session when Stripe is not configured", async () => {
    delete process.env.STRIPE_SECRET_KEY;

    const session = await createOneTimeCheckoutSession({
      successUrl: "http://localhost:3000/portal/fife?payment=success&payment_session_id={CHECKOUT_SESSION_ID}",
      cancelUrl: "http://localhost:3000/portal/fife?payment=cancelled",
      amountMajor: 1500,
      currency: "CAD",
      description: "Agreement confirmation payment",
      customerEmail: "fife@example.com",
      metadata: {
        engagementId: "eng-1",
      },
    });

    expect(session.id).toMatch(/^static_checkout_/);
    expect(session.url).toContain(session.id);
    expect(session.payment_status).toBe("paid");

    const rehydrated = await getStripeCheckoutSession(session.id);
    expect(rehydrated).toEqual(session);
  });
});
