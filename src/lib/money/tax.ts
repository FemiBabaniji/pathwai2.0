import { add, money, multiply, type Money } from "./currency";
import {
  findJurisdictionRule,
  jurisdictionLabel,
  type JurisdictionTaxRule,
  type TaxComponent,
} from "./jurisdiction";

export type TaxComputationInput = {
  netAmount: Money;
  buyerCountry: string;
  buyerRegion?: string;
  sellerCountry: string;
  sellerRegion?: string;
  category?: string;
  rule?: JurisdictionTaxRule | null;
};

export type TaxComputationResult = {
  netAmount: Money;
  taxAmount: Money;
  totalAmount: Money;
  effectiveRate: number;
  components: Array<{ name: string; rate: number; amount: Money }>;
  jurisdiction: string;
  rule: JurisdictionTaxRule | null;
  reverseCharge: boolean;
};

/**
 * Compute tax for a sale. NA-lite scope:
 *   - CA → applicable provincial / federal combo
 *   - CO → IVA 19%
 *   - cross-border B2B EU style: reverse charge applies (rule returns 0)
 *   - US: requires TaxJar/Avalara — caller should supply rule from provider
 *
 * For PR 38 v1 the static-rule path is the default. Live tax provider
 * integration plugs into `rule` via the input.
 */
export function computeTax(input: TaxComputationInput): TaxComputationResult {
  const rule = input.rule ?? findJurisdictionRule(input.buyerCountry, input.buyerRegion);
  const jurisdiction = jurisdictionLabel(input.buyerCountry, input.buyerRegion);

  // EU-style reverse charge: cross-border B2B keeps tax on the buyer side.
  // Out-of-scope for NA-lite — reserved hook so behavior is explicit.
  const reverseCharge = false;

  if (!rule || rule.components.length === 0 || reverseCharge) {
    const zero = money(0, input.netAmount.currency);
    return {
      netAmount: input.netAmount,
      taxAmount: zero,
      totalAmount: input.netAmount,
      effectiveRate: 0,
      components: [],
      jurisdiction,
      rule: rule ?? null,
      reverseCharge,
    };
  }

  const componentResults = rule.components.map((component: TaxComponent) => ({
    name: component.name,
    rate: component.rate,
    amount: multiply(input.netAmount, component.rate),
  }));

  const taxAmount = componentResults.reduce<Money>(
    (acc, c) => add(acc, c.amount),
    money(0, input.netAmount.currency),
  );

  const effectiveRate = rule.components.reduce((sum, c) => sum + c.rate, 0);

  return {
    netAmount: input.netAmount,
    taxAmount,
    totalAmount: add(input.netAmount, taxAmount),
    effectiveRate,
    components: componentResults,
    jurisdiction,
    rule,
    reverseCharge,
  };
}
