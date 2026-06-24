/**
 * PMS provider abstraction. PR 34.
 * Hostaway and Guesty are the two concrete providers we support.
 *
 * Listings and bookings are normalized into provider-agnostic shapes so the
 * operator workspace (and the lifecycle projector) doesn't care which PMS
 * a property happens to live on.
 */

export type PmsProvider = "hostaway" | "guesty";

export type BookingStatus = "inquiry" | "reserved" | "confirmed" | "cancelled" | "completed" | "no_show";

export type ListingStatus = "active" | "inactive" | "archived";

export type NormalizedListing = {
  providerListingId: string;
  title: string;
  addressLine1: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  postalCode: string | null;
  bedrooms: number | null;
  maxGuests: number | null;
  baseCurrency: string | null;
  status: ListingStatus;
  raw: Record<string, unknown>;
};

export type NormalizedBooking = {
  providerBookingId: string;
  providerListingId: string;
  guestName: string | null;
  guestEmail: string | null;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  guestsTotal: number | null;
  status: BookingStatus;
  totalAmountMinor: number | null;
  totalCurrency: string | null;
  sourceChannel: string | null;
  raw: Record<string, unknown>;
};

export type WebhookEvent = {
  providerEventId: string | null;
  eventType: string;
  bookingProviderId: string | null;
  listingProviderId: string | null;
  occurredAt: string;
  raw: Record<string, unknown>;
};

export type ProviderCredentials = Record<string, unknown>;

export type PmsClient = {
  provider: PmsProvider;
  fetchListings: () => Promise<NormalizedListing[]>;
  fetchBookings: (args: { since?: string }) => Promise<NormalizedBooking[]>;
  verifyWebhookSignature: (signature: string, body: string) => boolean;
  parseWebhookEvent: (body: string) => WebhookEvent;
  fetchBookingById: (providerBookingId: string) => Promise<NormalizedBooking | null>;
};

export type PmsClientFactory = (args: {
  credentials: ProviderCredentials;
  webhookSecret: string;
}) => PmsClient;
