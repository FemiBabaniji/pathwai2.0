/**
 * Jurisdiction-specific tax-rate metadata. NA-lite scope: Canada (federal +
 * provincial GST/HST/PST), Colombia (IVA), US (state-level via TaxJar — not
 * shipped here, abstraction only). Additional jurisdictions add an entry.
 */

export type TaxComponent = {
  name: string;
  rate: number;
};

export type JurisdictionTaxRule = {
  /** ISO 3166-1 alpha-2 country code. */
  country: string;
  /** Optional region (CA/QC, CA/ON, US/CA, etc.). */
  region?: string;
  components: TaxComponent[];
  /** Which provider computed this — used to flag rules that need live lookup. */
  source: "static" | "taxjar" | "avalara" | "manual";
};

/**
 * Static rule table. Rates are accurate as of 2026-04-27 for the NA-lite scope.
 * For US, integrate TaxJar/Avalara — never use static state rates in production
 * (they change quarterly).
 */
export const STATIC_JURISDICTION_RULES: JurisdictionTaxRule[] = [
  {
    country: "CA",
    region: "BC",
    components: [
      { name: "GST", rate: 0.05 },
      { name: "PST", rate: 0.07 },
    ],
    source: "static",
  },
  {
    country: "CA",
    region: "ON",
    components: [{ name: "HST", rate: 0.13 }],
    source: "static",
  },
  {
    country: "CA",
    region: "QC",
    components: [
      { name: "GST", rate: 0.05 },
      { name: "QST", rate: 0.09975 },
    ],
    source: "static",
  },
  {
    country: "CA",
    region: "AB",
    components: [{ name: "GST", rate: 0.05 }],
    source: "static",
  },
  {
    country: "CO",
    components: [{ name: "IVA", rate: 0.19 }],
    source: "static",
  },
];

export function findJurisdictionRule(country: string, region?: string): JurisdictionTaxRule | null {
  // Prefer region-specific rule, then country-only.
  const exact = STATIC_JURISDICTION_RULES.find(
    (r) => r.country === country && r.region === region,
  );
  if (exact) return exact;
  const countryWide = STATIC_JURISDICTION_RULES.find(
    (r) => r.country === country && r.region == null,
  );
  return countryWide ?? null;
}

export function jurisdictionLabel(country: string, region?: string): string {
  return region ? `${country}-${region}` : country;
}
