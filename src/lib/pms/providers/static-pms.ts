/**
 * Test/static PMS provider. Returns deterministic listings/bookings; HMAC
 * webhook verification works against caller-supplied secret.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  NormalizedBooking,
  NormalizedListing,
  PmsClient,
  PmsProvider,
  WebhookEvent,
} from "../types";

export type StaticPmsState = {
  fixtureListings: NormalizedListing[];
  fixtureBookings: NormalizedBooking[];
  webhookSecret: string;
};

export function createStaticPmsClient(args: {
  provider?: PmsProvider;
  webhookSecret?: string;
  listings?: NormalizedListing[];
  bookings?: NormalizedBooking[];
}): { client: PmsClient; state: StaticPmsState } {
  const state: StaticPmsState = {
    fixtureListings: args.listings ?? [],
    fixtureBookings: args.bookings ?? [],
    webhookSecret: args.webhookSecret ?? "test-secret",
  };
  const provider = args.provider ?? "hostaway";

  const client: PmsClient = {
    provider,
    async fetchListings() {
      return state.fixtureListings;
    },
    async fetchBookings() {
      return state.fixtureBookings;
    },
    verifyWebhookSignature(signature: string, body: string) {
      const computed = createHmac("sha256", state.webhookSecret).update(body).digest("hex");
      const a = Buffer.from(signature, "hex");
      const b = Buffer.from(computed, "hex");
      if (a.length !== b.length) return false;
      return timingSafeEqual(a, b);
    },
    parseWebhookEvent(body: string): WebhookEvent {
      const parsed = JSON.parse(body) as {
        event?: string;
        booking_id?: string;
        listing_id?: string;
        occurred_at?: string;
      };
      return {
        providerEventId: null,
        eventType: parsed.event ?? "unknown",
        bookingProviderId: parsed.booking_id ?? null,
        listingProviderId: parsed.listing_id ?? null,
        occurredAt: parsed.occurred_at ?? new Date().toISOString(),
        raw: parsed as Record<string, unknown>,
      };
    },
    async fetchBookingById(id: string) {
      return state.fixtureBookings.find((b) => b.providerBookingId === id) ?? null;
    },
  };

  return { client, state };
}
