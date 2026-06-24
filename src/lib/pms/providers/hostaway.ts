/**
 * Hostaway provider for PR 34.
 * Hostaway uses an OAuth2 client-credentials flow + REST API at
 * `https://api.hostaway.com/v1/`. Webhooks are delivered with an
 * `X-Hostaway-Signature` HMAC-SHA256 header.
 *
 * Required credentials: { accountId, clientId, clientSecret }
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

const API_BASE = "https://api.hostaway.com/v1";

type HostawayListing = {
  id: number;
  externalListingName?: string;
  internalListingName?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  bedroomsNumber?: number;
  personCapacity?: number;
  currencyCode?: string;
  isActive?: boolean;
};

type HostawayReservation = {
  id: number;
  listingMapId: number;
  guestName?: string;
  guestEmail?: string;
  arrivalDate: string;
  departureDate: string;
  numberOfGuests?: number;
  status: string;
  totalPrice?: number;
  currency?: string;
  channelName?: string;
};

export const createHostawayClient: PmsClientFactory = ({ credentials, webhookSecret }) => {
  const accountId = String((credentials as { accountId?: string }).accountId ?? "");
  const clientId = String((credentials as { clientId?: string }).clientId ?? "");
  const clientSecret = String((credentials as { clientSecret?: string }).clientSecret ?? "");

  let cachedToken: { value: string; expiresAt: number } | null = null;

  async function token(): Promise<string> {
    const now = Date.now();
    if (cachedToken && cachedToken.expiresAt > now + 30_000) {
      return cachedToken.value;
    }
    const response = await fetch(`${API_BASE}/accessTokens`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "cache-control": "no-cache" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "general",
      }).toString(),
    });
    if (!response.ok) {
      throw new Error(`hostaway token failed: ${response.status} ${await response.text()}`);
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
      throw new Error(`hostaway ${path} failed: ${response.status} ${await response.text()}`);
    }
    return response.json();
  }

  const client: PmsClient = {
    provider: "hostaway",

    async fetchListings(): Promise<NormalizedListing[]> {
      const data = (await authedFetch(`/listings?accountId=${encodeURIComponent(accountId)}`)) as {
        result?: HostawayListing[];
      };
      const rows = data.result ?? [];
      return rows.map((listing) => normalizeListing(listing));
    },

    async fetchBookings({ since }: { since?: string } = {}): Promise<NormalizedBooking[]> {
      const params = new URLSearchParams({ accountId, limit: "500" });
      if (since) params.set("updatedSince", since);
      const data = (await authedFetch(`/reservations?${params.toString()}`)) as {
        result?: HostawayReservation[];
      };
      const rows = data.result ?? [];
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
        eventId?: string;
        timestamp?: string;
        data?: { reservationId?: number | string; listingMapId?: number | string };
      };
      return {
        providerEventId: parsed.eventId ?? null,
        eventType: parsed.event ?? "unknown",
        bookingProviderId: parsed.data?.reservationId != null ? String(parsed.data.reservationId) : null,
        listingProviderId: parsed.data?.listingMapId != null ? String(parsed.data.listingMapId) : null,
        occurredAt: parsed.timestamp ?? new Date().toISOString(),
        raw: parsed as Record<string, unknown>,
      };
    },

    async fetchBookingById(providerBookingId: string): Promise<NormalizedBooking | null> {
      try {
        const data = (await authedFetch(`/reservations/${encodeURIComponent(providerBookingId)}`)) as {
          result?: HostawayReservation;
        };
        if (!data.result) return null;
        return normalizeReservation(data.result);
      } catch {
        return null;
      }
    },
  };

  return client;
};

function normalizeListing(listing: HostawayListing): NormalizedListing {
  const status: ListingStatus = listing.isActive === false ? "inactive" : "active";
  return {
    providerListingId: String(listing.id),
    title: listing.externalListingName ?? listing.internalListingName ?? `Listing ${listing.id}`,
    addressLine1: listing.street ?? null,
    city: listing.city ?? null,
    region: listing.state ?? null,
    country: listing.country ? listing.country.toUpperCase().slice(0, 2) : null,
    postalCode: listing.zipCode ?? null,
    bedrooms: typeof listing.bedroomsNumber === "number" ? listing.bedroomsNumber : null,
    maxGuests: typeof listing.personCapacity === "number" ? listing.personCapacity : null,
    baseCurrency: listing.currencyCode ?? null,
    status,
    raw: listing as unknown as Record<string, unknown>,
  };
}

function normalizeReservation(reservation: HostawayReservation): NormalizedBooking {
  return {
    providerBookingId: String(reservation.id),
    providerListingId: String(reservation.listingMapId),
    guestName: reservation.guestName ?? null,
    guestEmail: reservation.guestEmail ?? null,
    checkIn: reservation.arrivalDate,
    checkOut: reservation.departureDate,
    guestsTotal: typeof reservation.numberOfGuests === "number" ? reservation.numberOfGuests : null,
    status: mapHostawayStatus(reservation.status),
    totalAmountMinor: typeof reservation.totalPrice === "number"
      ? Math.round(reservation.totalPrice * 100)
      : null,
    totalCurrency: reservation.currency ?? null,
    sourceChannel: reservation.channelName ?? null,
    raw: reservation as unknown as Record<string, unknown>,
  };
}

function mapHostawayStatus(value: string): BookingStatus {
  switch (value) {
    case "new":
    case "modified":
      return "reserved";
    case "ownerStay":
    case "confirmed":
      return "confirmed";
    case "checkedIn":
      return "confirmed";
    case "checkedOut":
    case "departed":
      return "completed";
    case "cancelled":
    case "declined":
    case "expired":
      return "cancelled";
    case "noShow":
      return "no_show";
    case "inquiry":
    case "inquiryPreapproved":
    case "inquiryDenied":
    case "inquiryNotPossible":
      return "inquiry";
    default:
      return "reserved";
  }
}
