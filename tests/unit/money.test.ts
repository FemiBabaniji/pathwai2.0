import { describe, expect, it } from "vitest";
import {
  add,
  asMajorUnits,
  compare,
  formatMoney,
  isSupportedCurrency,
  isZero,
  money,
  moneyFromMajor,
  multiply,
  subtract,
  type Money,
} from "@/lib/money/currency";
import { findJurisdictionRule, jurisdictionLabel } from "@/lib/money/jurisdiction";
import { computeTax } from "@/lib/money/tax";
import { createStaticFxProvider } from "@/lib/money/providers/static-fx";

describe("money: currency", () => {
  it("supports CAD, COP, USD, EUR, GBP, MXN", () => {
    expect(isSupportedCurrency("CAD")).toBe(true);
    expect(isSupportedCurrency("COP")).toBe(true);
    expect(isSupportedCurrency("USD")).toBe(true);
    expect(isSupportedCurrency("XXX")).toBe(false);
  });

  it("rejects non-integer minor units", () => {
    expect(() => money(10.5, "USD")).toThrow(/integer/);
  });

  it("rejects unsupported currency", () => {
    expect(() => money(100, "XXX" as never)).toThrow(/unsupported/);
  });

  it("constructs from major with rounding", () => {
    expect(moneyFromMajor(12.345, "USD")).toEqual({ amount: 1235, currency: "USD" });
    expect(moneyFromMajor(12.34, "USD")).toEqual({ amount: 1234, currency: "USD" });
  });

  it("converts to major units", () => {
    expect(asMajorUnits(money(1234, "USD"))).toBe(12.34);
  });

  it("adds, subtracts, multiplies, compares with same currency", () => {
    const a = money(100, "USD");
    const b = money(250, "USD");
    expect(add(a, b)).toEqual(money(350, "USD"));
    expect(subtract(b, a)).toEqual(money(150, "USD"));
    expect(multiply(a, 2.5)).toEqual(money(250, "USD"));
    expect(compare(a, b)).toBe(-1);
    expect(compare(b, a)).toBe(1);
    expect(compare(a, a)).toBe(0);
    expect(isZero(money(0, "USD"))).toBe(true);
  });

  it("rejects mixed-currency arithmetic", () => {
    const usd = money(100, "USD");
    const cad = money(100, "CAD");
    expect(() => add(usd, cad)).toThrow(/mismatched/);
    expect(() => subtract(usd, cad)).toThrow(/mismatched/);
    expect(() => compare(usd, cad)).toThrow(/mismatched/);
  });

  it("formats per currency", () => {
    expect(formatMoney(money(123456, "USD"), "en-US")).toContain("$1,234.56");
    expect(formatMoney(money(123456, "CAD"), "en-CA")).toContain("1,234.56");
  });
});

describe("money: jurisdictions", () => {
  it("finds Canada-Ontario HST", () => {
    const rule = findJurisdictionRule("CA", "ON");
    expect(rule).not.toBeNull();
    expect(rule?.components[0]?.name).toBe("HST");
    expect(rule?.components[0]?.rate).toBe(0.13);
  });

  it("finds Canada-Quebec GST + QST", () => {
    const rule = findJurisdictionRule("CA", "QC");
    expect(rule?.components.map((c) => c.name).sort()).toEqual(["GST", "QST"]);
  });

  it("finds Colombia IVA without region", () => {
    const rule = findJurisdictionRule("CO");
    expect(rule?.components[0]?.name).toBe("IVA");
    expect(rule?.components[0]?.rate).toBe(0.19);
  });

  it("returns null for unknown jurisdiction", () => {
    expect(findJurisdictionRule("ZZ")).toBeNull();
  });

  it("formats jurisdiction labels", () => {
    expect(jurisdictionLabel("CA", "ON")).toBe("CA-ON");
    expect(jurisdictionLabel("CO")).toBe("CO");
  });
});

describe("money: tax computation", () => {
  it("computes Ontario HST 13%", () => {
    const result = computeTax({
      netAmount: money(10000, "CAD"),
      buyerCountry: "CA",
      buyerRegion: "ON",
      sellerCountry: "CA",
      sellerRegion: "ON",
    });
    expect(result.taxAmount).toEqual(money(1300, "CAD"));
    expect(result.totalAmount).toEqual(money(11300, "CAD"));
    expect(result.effectiveRate).toBeCloseTo(0.13);
    expect(result.components).toHaveLength(1);
  });

  it("computes Quebec GST + QST as separate components", () => {
    const result = computeTax({
      netAmount: money(10000, "CAD"),
      buyerCountry: "CA",
      buyerRegion: "QC",
      sellerCountry: "CA",
    });
    expect(result.components).toHaveLength(2);
    const gst = result.components.find((c) => c.name === "GST");
    const qst = result.components.find((c) => c.name === "QST");
    expect(gst?.amount).toEqual(money(500, "CAD"));
    expect(qst?.amount).toEqual(money(998, "CAD")); // 9.975%, rounded
    expect(result.effectiveRate).toBeCloseTo(0.14975);
  });

  it("computes Colombia IVA 19%", () => {
    const result = computeTax({
      netAmount: money(100000, "COP"),
      buyerCountry: "CO",
      sellerCountry: "CO",
    });
    expect(result.taxAmount).toEqual(money(19000, "COP"));
    expect(result.jurisdiction).toBe("CO");
  });

  it("returns zero tax for unknown jurisdiction", () => {
    const result = computeTax({
      netAmount: money(10000, "USD"),
      buyerCountry: "ZZ",
      sellerCountry: "US",
    });
    expect(result.taxAmount).toEqual(money(0, "USD"));
    expect(result.totalAmount).toEqual(money(10000, "USD"));
    expect(result.rule).toBeNull();
  });

  it("accepts a caller-provided rule (e.g., from TaxJar)", () => {
    const result = computeTax({
      netAmount: money(10000, "USD"),
      buyerCountry: "US",
      buyerRegion: "CA",
      sellerCountry: "US",
      sellerRegion: "CA",
      rule: {
        country: "US",
        region: "CA",
        components: [{ name: "Sales tax", rate: 0.0875 }],
        source: "taxjar",
      },
    });
    expect(result.taxAmount).toEqual(money(875, "USD"));
    expect(result.rule?.source).toBe("taxjar");
  });
});

describe("money: static FX provider", () => {
  it("emits rates for requested quotes via USD pivot", async () => {
    const provider = createStaticFxProvider();
    const rates = await provider.fetchRates({ base: "CAD", quotes: ["COP", "USD", "CAD"] });
    expect(rates.map((r) => r.quoteCurrency).sort()).toEqual(["COP", "USD"]);
    const cadToUsd = rates.find((r) => r.quoteCurrency === "USD");
    expect(cadToUsd?.rate).toBeCloseTo(0.74, 2);
  });

  it("respects override rates", async () => {
    const provider = createStaticFxProvider({ CAD: 0.8 });
    const rates = await provider.fetchRates({ base: "CAD", quotes: ["USD"] });
    const cadToUsd = rates.find((r) => r.quoteCurrency === "USD");
    expect(cadToUsd?.rate).toBeCloseTo(0.8, 2);
  });

  it("throws on unsupported currency", async () => {
    const provider = createStaticFxProvider();
    await expect(
      provider.fetchRates({ base: "XXX" as never, quotes: ["USD"] }),
    ).rejects.toThrow(/missing base/);
  });
});
