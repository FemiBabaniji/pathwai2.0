/**
 * Static FX provider for tests and bootstrap. Production should integrate
 * Open Exchange Rates / ECB / Fixer.io and rotate snapshots daily via the
 * `fx-rate-snapshot` queue job (PR 25).
 */
import type { FxProvider, FxRateSnapshot } from "../fx";
import type { Currency } from "../currency";

const STATIC_RATES_TO_USD: Record<Currency, number> = {
  USD: 1,
  CAD: 0.74,
  COP: 0.00025,
  EUR: 1.08,
  GBP: 1.27,
  MXN: 0.058,
};

export function createStaticFxProvider(rates: Partial<Record<Currency, number>> = {}): FxProvider {
  const merged = { ...STATIC_RATES_TO_USD, ...rates };
  return {
    async fetchRates({ base, quotes }) {
      const baseToUsd = merged[base];
      if (typeof baseToUsd !== "number") {
        throw new Error(`static-fx: missing base ${base}`);
      }
      const effectiveAt = new Date().toISOString();
      const result: FxRateSnapshot[] = [];
      for (const quote of quotes) {
        if (quote === base) continue;
        const quoteToUsd = merged[quote];
        if (typeof quoteToUsd !== "number") {
          throw new Error(`static-fx: missing quote ${quote}`);
        }
        const rate = baseToUsd / quoteToUsd;
        result.push({
          baseCurrency: base,
          quoteCurrency: quote,
          rate,
          source: "static",
          effectiveAt,
        });
      }
      return result;
    },
  };
}
