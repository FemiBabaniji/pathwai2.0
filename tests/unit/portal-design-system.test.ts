import { describe, expect, it } from "vitest";
import {
  createPortalDesignSystemCssVariables,
  type PortalDesignSystemTokens,
} from "@/lib/design-system/portal";
import {
  bfnIncubatorPortalCssVariables,
  bfnIncubatorPortalDesignSystem,
} from "@/lib/design-system/portal/bfn";

describe("portal design system", () => {
  it("generates namespaced CSS variables with compatibility aliases", () => {
    const tokens = {
      id: "test-portal",
      label: "Test portal",
      variables: {
        bg: "#ffffff",
        "ink-900": "#111111",
      },
      compatibilityAliases: {
        bg: "bg",
        "ink-900": "ink-900",
      },
      surfaceValues: {
        radius: {
          pageShell: 8,
          card: 8,
          innerCard: 6,
          buttons: 999,
          avatar: 8,
          pills: 999,
        },
        padding: {
          largeCard: 24,
          mediumCard: 20,
          compactCard: 16,
          innerBlock: 12,
        },
        cardShell: {
          border: "#eeeeee",
          background: "#ffffff",
          shadow: "none",
        },
      },
    } satisfies PortalDesignSystemTokens;

    const cssVariables = createPortalDesignSystemCssVariables(tokens);

    expect(cssVariables["--portal-bg"]).toBe("#ffffff");
    expect(cssVariables["--portal-ink-900"]).toBe("#111111");
    expect(cssVariables["--bg"]).toBe("var(--portal-bg)");
    expect(cssVariables["--ink-900"]).toBe("var(--portal-ink-900)");
  });

  it("normalizes leading dashes without dropping compatibility aliases", () => {
    const tokens = {
      id: "dashed-token-portal",
      label: "Dashed token portal",
      variables: {
        "--bg": "#f8f8f8",
        "--ink-900": "#101010",
      },
      compatibilityAliases: {
        bg: "--bg",
        "ink-900": "--ink-900",
      },
      surfaceValues: {
        radius: {
          pageShell: 8,
          card: 8,
          innerCard: 6,
          buttons: 999,
          avatar: 8,
          pills: 999,
        },
        padding: {
          largeCard: 24,
          mediumCard: 20,
          compactCard: 16,
          innerBlock: 12,
        },
        cardShell: {
          border: "#eeeeee",
          background: "#ffffff",
          shadow: "none",
        },
      },
    } satisfies PortalDesignSystemTokens;

    const cssVariables = createPortalDesignSystemCssVariables(tokens);

    expect(cssVariables["--portal-bg"]).toBe("#f8f8f8");
    expect(cssVariables["--portal-ink-900"]).toBe("#101010");
    expect(cssVariables["--bg"]).toBe("var(--portal-bg)");
    expect(cssVariables["--ink-900"]).toBe("var(--portal-ink-900)");
  });

  it("publishes the BFN incubator portal system through generic portal variables", () => {
    expect(bfnIncubatorPortalDesignSystem.id).toBe("bfn-incubator-portal");
    expect(bfnIncubatorPortalCssVariables["--portal-bg"]).toBe("#faf9f5");
    expect(bfnIncubatorPortalCssVariables["--portal-bg-card"]).toBe("#ffffff");
    expect(bfnIncubatorPortalCssVariables["--portal-ink-900"]).toBe("#1a1a1a");
    expect(bfnIncubatorPortalCssVariables["--bg"]).toBe("var(--portal-bg)");
    expect(bfnIncubatorPortalDesignSystem.surfaceValues.radius.card).toBe(14);
  });
});
