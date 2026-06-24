/**
 * Currency primitives for CoArray multi-currency support (PR 38).
 *
 * NA-lite scope: Santiago is Canada + Colombia, with US deferred. This file
 * defines the brand types and the supported-currency allowlist; FX conversion
 * lives in `fx.ts` and tax computation lives in `tax.ts`.
 */

/** ISO 4217 currency codes supported by CoArray today. */
export const SUPPORTED_CURRENCIES = [
  "USD", // US dollar
  "CAD", // Canadian dollar (Santiago)
  "COP", // Colombian peso (Santiago)
  "EUR", // Euro (future EU customers)
  "GBP", // Pound sterling (future UK customers)
  "MXN", // Mexican peso (future LATAM customers)
] as const;

export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export function isSupportedCurrency(value: string): value is Currency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/**
 * Money is always stored as integer minor units (cents / centavos / pence).
 * Doing money math in floats was the original sin of the financial-software
 * industry; do not repeat it.
 *
 * Two `Money` values must share a currency for arithmetic. Conversion to
 * another currency goes through fx.ts and snapshots the rate.
 */
export type Money = {
  readonly amount: number; // integer minor units
  readonly currency: Currency;
};

const MINOR_UNIT_SCALE: Record<Currency, number> = {
  USD: 100,
  CAD: 100,
  COP: 100,
  EUR: 100,
  GBP: 100,
  MXN: 100,
};

export function money(amount: number, currency: Currency): Money {
  if (!Number.isFinite(amount)) {
    throw new TypeError(`money(): amount must be finite, got ${amount}`);
  }
  if (!Number.isInteger(amount)) {
    throw new TypeError(`money(): amount must be an integer in minor units, got ${amount}`);
  }
  if (!isSupportedCurrency(currency)) {
    throw new TypeError(`money(): unsupported currency: ${currency}`);
  }
  return Object.freeze({ amount, currency });
}

export function moneyFromMajor(major: number, currency: Currency): Money {
  const scale = MINOR_UNIT_SCALE[currency];
  const minor = Math.round(major * scale);
  return money(minor, currency);
}

export function asMajorUnits(value: Money): number {
  return value.amount / MINOR_UNIT_SCALE[value.currency];
}

export function add(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`add(): mismatched currencies: ${a.currency} vs ${b.currency}`);
  }
  return money(a.amount + b.amount, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`subtract(): mismatched currencies: ${a.currency} vs ${b.currency}`);
  }
  return money(a.amount - b.amount, a.currency);
}

export function multiply(value: Money, scalar: number): Money {
  if (!Number.isFinite(scalar)) {
    throw new TypeError(`multiply(): scalar must be finite, got ${scalar}`);
  }
  return money(Math.round(value.amount * scalar), value.currency);
}

export function isZero(value: Money): boolean {
  return value.amount === 0;
}

export function compare(a: Money, b: Money): number {
  if (a.currency !== b.currency) {
    throw new Error(`compare(): mismatched currencies: ${a.currency} vs ${b.currency}`);
  }
  if (a.amount < b.amount) return -1;
  if (a.amount > b.amount) return 1;
  return 0;
}

const FORMATTERS = new Map<string, Intl.NumberFormat>();

export function formatMoney(value: Money, locale: string = "en-US"): string {
  const key = `${locale}:${value.currency}`;
  let formatter = FORMATTERS.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: value.currency,
    });
    FORMATTERS.set(key, formatter);
  }
  return formatter.format(asMajorUnits(value));
}
