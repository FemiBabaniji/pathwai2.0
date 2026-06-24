/**
 * Guesty provider for PR 34.
 * Guesty's Open API uses OAuth2 client-credentials at
 * `https://booking.guestyapi.com/oauth2/token`. REST base is
 * `https://open-api.guesty.com/v1/`. Webhooks include an
 * `X-Guesty-Signature` HMAC-SHA256 header.
 *
 * Required credentials: { clientId, clientSecret }
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  BookingStatus,
  ListingStatus,
  NormalizedBooking,
  NormalizedListing,
  PmsClient,
  PmsClientFactory,
  WebhookEvent,
} from "../types";

const TOKEN_URL = "https://booking.guestyapi.com/oauth2/token";
const API_BASE = "https://open-api.guesty.com/v1";

type GuestyListing = {
  _id: string;
  title?: string;
  nickname?: string;
  address?: {
    full?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    countryCode?: string;
    zipcode?: string;
  };
  bedrooms?: number;
  accommodates?: number;
  prices?: { currency?: string };
  active?: boolean;
};

type GuestyReservation = {
  _id: string;
  listingId: string;
  guest?: { fullName?: string; email?: string };
  checkIn: string;
  checkOut: string;
  guestsCount?: number;
  status?: string;
  money?: { fareAccommodation?: number; currency?: string };
  source?: string;
};

export const createGuestyClient: PmsClientFactory = ({ credentials, webhookSecret }) => {
  const clientId = String((credentials as { clientId?: string }).clientId ?? "");
  const clientSecret = String((credentials as { clientSecret?: string }).clientSecret ?? "");

  let cachedToken: { value: string; expiresAt: number } | null = null;

  async function token(): Promise<string> {
    const now = Date.now();
    if (cachedToken && cachedToken.expiresAt > now + 30_000) {
      return cachedToken.value;
    }
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        scope: "open-api",
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    });
    if (!response.ok) {
      throw new Error(`guesty token failed: ${response.status} ${await response.text()}`);
    }
    const data = (await response.json()) as { access_token: string; expires_in: number };
    cachedToken = { value: data.access_token, expiresAt: now + data.expires_in * 1000 };
    return data.access_token;
  }

  async function authedFetch(path: string): Promise<unknown> {
    const t = await token();
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`guesty ${path} failed: ${response.status} ${await response.text()}`);
    }
    return response.json();
  }

  const client: PmsClient = {
    provider: "guesty",

    async fetchListings(): Promise<NormalizedListing[]> {
      const data = (await authedFetch(`/listings?limit=200`)) as { results?: GuestyListing[] };
      const rows = data.results ?? [];
      return rows.map((listing) => normalizeListing(listing));
    },

    async fetchBookings({ since }: { since?: string } = {}): Promise<NormalizedBooking[]> {
      const filters = since ? encodeURIComponent(JSON.stringify([{ field: "lastUpdatedAt", operator: "$gt", value: since }])) : null;
      const path = filters ? `/reservations?limit=200&filters=${filters}` : `/reservations?limit=200`;
      const data = (await authedFetch(path)) as { results?: GuestyReservation[] };
      const rows = data.results ?? [];
      return rows.map((res) => normalizeReservation(res));
    },

    verifyWebhookSignature(signature: string, body: string): boolean {
      if (!webhookSecret) return false;
      const computed = createHmac("sha256", webhookSecret).update(body).digest("hex");
      const a = Buffer.from(signature, "hex");
      const b = Buffer.from(computed, "hex");
      if (a.length !== b.length) return false;
      return timingSafeEqual(a, b);
    },

    parseWebhookEvent(body: string): WebhookEvent {
      const parsed = JSON.parse(body) as {
        event?: string;
        _id?: string;
        timestamp?: string;
        reservation?: { _id?: string; listingId?: string };
      };
      return {
        providerEventId: parsed._id ?? null,
        eventType: parsed.event ?? "unknown",
        bookingProviderId: parsed.reservation?._id ?? null,
        listingProviderId: parsed.reservation?.listingId ?? null,
        occurredAt: parsed.timestamp ?? new Date().toISOString(),
        raw: parsed as Record<string, unknown>,
      };
    },

    async fetchBookingById(providerBookingId: string): Promise<NormalizedBooking | null> {
      try {
        const data = (await authedFetch(`/reservations/${encodeURIComponent(providerBookingId)}`)) as GuestyReservation;
        return normalizeReservation(data);
      } catch {
        return null;
      }
    },
  };

  return client;
};

function normalizeListing(listing: GuestyListing): NormalizedListing {
  const status: ListingStatus = listing.active === false ? "inactive" : "active";
  return {
    providerListingId: listing._id,
    title: listing.title ?? listing.nickname ?? `Listing ${listing._id}`,
    addressLine1: listing.address?.street ?? null,
    city: listing.address?.city ?? null,
    region: listing.address?.state ?? null,
    country: listing.address?.countryCode
      ? listing.address.countryCode.toUpperCase().slice(0, 2)
      : null,
    postalCode: listing.address?.zipcode ?? null,
    bedrooms: typeof listing.bedrooms === "number" ? listing.bedrooms : null,
    maxGuests: typeof listing.accommodates === "number" ? listing.accommodates : null,
    baseCurrency: listing.prices?.currency ?? null,
    status,
    raw: listing as unknown as Record<string, unknown>,
  };
}

function normalizeReservation(reservation: GuestyReservation): NormalizedBooking {
  return {
    providerBookingId: reservation._id,
    providerListingId: reservation.listingId,
    guestName: reservation.guest?.fullName ?? null,
    guestEmail: reservation.guest?.email ?? null,
    checkIn: reservation.checkIn.slice(0, 10),
    checkOut: reservation.checkOut.slice(0, 10),
    guestsTotal: typeof reservation.guestsCount === "number" ? reservation.guestsCount : null,
    status: mapGuestyStatus(reservation.status ?? ""),
    totalAmountMinor: typeof reservation.money?.fareAccommodation === "number"
      ? Math.round(reservation.money.fareAccommodation * 100)
      : null,
    totalCurrency: reservation.money?.currency ?? null,
    sourceChannel: reservation.source ?? null,
    raw: reservation as unknown as Record<string, unknown>,
  };
}

function mapGuestyStatus(value: string): BookingStatus {
  switch (value) {
    case "inquiry":
      return "inquiry";
    case "reserved":
      return "reserved";
    case "confirmed":
      return "confirmed";
    case "canceled":
    case "declined":
      return "cancelled";
    case "checkedIn":
      return "confirmed";
    case "checkedOut":
      return "completed";
    case "no_show":
      return "no_show";
    default:
      return "reserved";
  }
}
