import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  NormalizedBooking,
  NormalizedListing,
  PmsClient,
  PmsProvider,
} from "./types";

export type SyncContext = {
  db: SupabaseClient;
  client: PmsClient;
  tenantId: string;
  connectionId: string;
};

export type SyncResult = {
  listingsUpserted: number;
  bookingsUpserted: number;
  errors: string[];
};

export async function syncListings(ctx: SyncContext): Promise<{ count: number }> {
  const listings = await ctx.client.fetchListings();
  if (listings.length === 0) return { count: 0 };
  const rows = listings.map((listing) => buildListingRow(ctx, listing));
  const { error, count } = await ctx.db.from("pms_listings").upsert(rows, {
    onConflict: "provider,provider_listing_id",
    count: "exact",
  });
  if (error) {
    throw new Error(`pms listing upsert failed: ${error.message}`);
  }
  return { count: typeof count === "number" ? count : rows.length };
}

export async function syncBookings(
  ctx: SyncContext,
  options: { since?: string } = {},
): Promise<{ count: number }> {
  const bookings = await ctx.client.fetchBookings({ since: options.since });
  if (bookings.length === 0) return { count: 0 };
  const rows = await Promise.all(bookings.map((booking) => buildBookingRow(ctx, booking)));
  const { error, count } = await ctx.db.from("pms_bookings").upsert(rows, {
    onConflict: "provider,provider_booking_id",
    count: "exact",
  });
  if (error) {
    throw new Error(`pms booking upsert failed: ${error.message}`);
  }
  return { count: typeof count === "number" ? count : rows.length };
}

export async function runFullSync(ctx: SyncContext): Promise<SyncResult> {
  const errors: string[] = [];
  let listingsUpserted = 0;
  let bookingsUpserted = 0;

  try {
    const lr = await syncListings(ctx);
    listingsUpserted = lr.count;
  } catch (err) {
    errors.push(`listings: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const br = await syncBookings(ctx);
    bookingsUpserted = br.count;
  } catch (err) {
    errors.push(`bookings: ${err instanceof Error ? err.message : String(err)}`);
  }

  await ctx.db
    .from("pms_connections")
    .update({
      last_sync_at: new Date().toISOString(),
      last_sync_status: errors.length === 0 ? "success" : "partial",
      last_error: errors.length === 0 ? null : errors.join("; "),
    })
    .eq("id", ctx.connectionId);

  return { listingsUpserted, bookingsUpserted, errors };
}

function buildListingRow(ctx: SyncContext, listing: NormalizedListing): Record<string, unknown> {
  return {
    tenant_id: ctx.tenantId,
    connection_id: ctx.connectionId,
    provider: ctx.client.provider as PmsProvider,
    provider_listing_id: listing.providerListingId,
    title: listing.title,
    address_line1: listing.addressLine1,
    city: listing.city,
    region: listing.region,
    country: listing.country,
    postal_code: listing.postalCode,
    bedrooms: listing.bedrooms,
    max_guests: listing.maxGuests,
    base_currency: listing.baseCurrency,
    status: listing.status,
    raw_payload: listing.raw,
    synced_at: new Date().toISOString(),
  };
}

async function buildBookingRow(ctx: SyncContext, booking: NormalizedBooking): Promise<Record<string, unknown>> {
  // Best-effort listing FK resolution
  const { data: listingRow } = await ctx.db
    .from("pms_listings")
    .select("id")
    .eq("provider", ctx.client.provider)
    .eq("provider_listing_id", booking.providerListingId)
    .maybeSingle();

  return {
    tenant_id: ctx.tenantId,
    connection_id: ctx.connectionId,
    listing_id: listingRow ? (listingRow as { id: string }).id : null,
    provider: ctx.client.provider,
    provider_booking_id: booking.providerBookingId,
    provider_listing_id: booking.providerListingId,
    guest_name: booking.guestName,
    guest_email: booking.guestEmail,
    check_in: booking.checkIn,
    check_out: booking.checkOut,
    guests_total: booking.guestsTotal,
    status: booking.status,
    total_amount_minor: booking.totalAmountMinor,
    total_currency: booking.totalCurrency,
    source_channel: booking.sourceChannel,
    raw_payload: booking.raw,
    received_at: new Date().toISOString(),
  };
}
