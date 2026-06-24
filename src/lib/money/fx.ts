import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupportedCurrency, money, type Currency, type Money } from "./currency";

export type FxRateSnapshot = {
  baseCurrency: Currency;
  quoteCurrency: Currency;
  rate: number;
  source: string;
  effectiveAt: string;
};

export type FxProvider = {
  fetchRates: (args: { base: Currency; quotes: readonly Currency[] }) => Promise<FxRateSnapshot[]>;
};

/** Fetch the most-recent snapshot at-or-before `at` for a (base, quote) pair. */
export async function loadSnapshotForConversion(args: {
  db: SupabaseClient;
  base: Currency;
  quote: Currency;
  at: string;
}): Promise<FxRateSnapshot | null> {
  if (args.base === args.quote) {
    return {
      baseCurrency: args.base,
      quoteCurrency: args.quote,
      rate: 1,
      source: "identity",
      effectiveAt: args.at,
    };
  }
  const { data, error } = await args.db
    .from("fx_rate_snapshots")
    .select("base_currency, quote_currency, rate, source, effective_at")
    .eq("base_currency", args.base)
    .eq("quote_currency", args.quote)
    .lte("effective_at", args.at)
    .order("effective_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`fx snapshot lookup failed: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  return {
    baseCurrency: data.base_currency as Currency,
    quoteCurrency: data.quote_currency as Currency,
    rate: Number(data.rate),
    source: String(data.source),
    effectiveAt: String(data.effective_at),
  };
}

/**
 * Convert `value` to `target` using the snapshot rate effective at `at`.
 * Always uses point-in-time conversion — never the "current" rate — per PR 38 spec.
 */
export async function convert(args: {
  db: SupabaseClient;
  value: Money;
  target: Currency;
  at: string;
}): Promise<{ converted: Money; snapshot: FxRateSnapshot }> {
  const snapshot = await loadSnapshotForConversion({
    db: args.db,
    base: args.value.currency,
    quote: args.target,
    at: args.at,
  });
  if (!snapshot) {
    throw new Error(`no fx snapshot for ${args.value.currency}->${args.target} at ${args.at}`);
  }
  const convertedAmount = Math.round(args.value.amount * snapshot.rate);
  return {
    converted: money(convertedAmount, args.target),
    snapshot,
  };
}

export async function recordSnapshots(args: {
  db: SupabaseClient;
  snapshots: FxRateSnapshot[];
}): Promise<{ inserted: number }> {
  if (args.snapshots.length === 0) return { inserted: 0 };
  const rows = args.snapshots.map((s) => {
    if (!isSupportedCurrency(s.baseCurrency) || !isSupportedCurrency(s.quoteCurrency)) {
      throw new Error(`unsupported currency in snapshot: ${s.baseCurrency}/${s.quoteCurrency}`);
    }
    return {
      base_currency: s.baseCurrency,
      quote_currency: s.quoteCurrency,
      rate: s.rate,
      source: s.source,
      effective_at: s.effectiveAt,
    };
  });
  const { error, count } = await args.db
    .from("fx_rate_snapshots")
    .insert(rows, { count: "exact" });
  if (error) {
    throw new Error(`fx snapshot insert failed: ${error.message}`);
  }
  return { inserted: typeof count === "number" ? count : rows.length };
}
