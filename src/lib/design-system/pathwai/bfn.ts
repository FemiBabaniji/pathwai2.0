import { createPathwaiStyle } from "./style";
import { bfnIncubatorPortalDesignSystem } from "../portal/bfn";
import type { PortalDesignSystemTokens } from "../portal";

export {
  bfnFounderPortalCssVariables,
  bfnFounderPortalDesignSystem,
  bfnFounderPortalSurfaceClasses,
  bfnFounderPortalSurfacePadding,
  bfnFounderPortalSurfaceRadius,
  bfnFounderPortalSurfaceValues,
  bfnIncubatorPortalCssVariables,
  bfnIncubatorPortalDesignSystem,
  bfnIncubatorPortalSurfaceValues,
} from "../portal/bfn";

function readPortalToken(tokens: PortalDesignSystemTokens, tokenName: string) {
  const value = tokens.variables[tokenName];
  if (value === undefined) {
    throw new Error(`Missing portal design-system token: ${tokens.id}.${tokenName}`);
  }

  return String(value);
}

const readBfnIncubatorToken = (tokenName: string) => readPortalToken(bfnIncubatorPortalDesignSystem, tokenName);

export const bfnIncubatorPathwaiStyle = createPathwaiStyle({
  palette: {
    canvas: readBfnIncubatorToken("bg"),
    canvasShade: readBfnIncubatorToken("bg-soft"),
    surface: readBfnIncubatorToken("bg-card"),
    surfaceSoft: readBfnIncubatorToken("bg-soft"),
    surfaceMuted: readBfnIncubatorToken("bg-pill"),
    surfaceDark: readBfnIncubatorToken("ink-900"),
    text: readBfnIncubatorToken("ink-900"),
    textMuted: readBfnIncubatorToken("ink-500"),
    textSoft: readBfnIncubatorToken("ink-400"),
    border: readBfnIncubatorToken("divider"),
    borderStrong: readBfnIncubatorToken("divider-strong"),
    lavender: readBfnIncubatorToken("accent"),
    lavenderSoft: readBfnIncubatorToken("accent-soft"),
    plum: readBfnIncubatorToken("ink-700"),
    plumSoft: readBfnIncubatorToken("bg-pill"),
    green: readBfnIncubatorToken("success"),
    greenSoft: "#eaf6ee",
    sage: readBfnIncubatorToken("ink-500"),
    sageSoft: readBfnIncubatorToken("bg-soft"),
    amber: readBfnIncubatorToken("color-ember"),
    amberSoft: "#fff3ed",
  },
  border: {
    inverse: readBfnIncubatorToken("divider"),
    subtle: readBfnIncubatorToken("divider"),
    strong: readBfnIncubatorToken("divider-strong"),
  },
  radius: {
    tight: 6,
    control: 10,
    panel: 14,
  },
  button: {
    colorways: {
      accent: {
        background: readBfnIncubatorToken("accent"),
        border: readBfnIncubatorToken("accent"),
        color: readBfnIncubatorToken("bg-card"),
      },
      surface: {
        background: readBfnIncubatorToken("bg-soft"),
        border: readBfnIncubatorToken("divider"),
        color: readBfnIncubatorToken("ink-900"),
      },
      dark: {
        background: readBfnIncubatorToken("ink-900"),
        border: readBfnIncubatorToken("ink-900"),
        color: readBfnIncubatorToken("bg-card"),
      },
      inverse: {
        background: readBfnIncubatorToken("bg-card"),
        border: readBfnIncubatorToken("divider"),
        color: readBfnIncubatorToken("ink-900"),
      },
    },
  },
  kicker: {
    lineColor: readBfnIncubatorToken("divider"),
  },
});

export const bfnPathwaiStyle = createPathwaiStyle({
  palette: {
    canvas: "#f7f9fc",
    canvasShade: "#f1f4f8",
    surface: "#ffffff",
    surfaceSoft: "#f7f7f5",
    surfaceMuted: "#f2f4f7",
    surfaceDark: "#000000",
    text: "#111318",
    textMuted: "#666b75",
    textSoft: "#8b9099",
    border: "#e1e4ea",
    borderStrong: "#d5d9e1",
    lavender: "#000000",
    lavenderSoft: "#f7f7f5",
    plum: "#666b75",
    plumSoft: "#f7f7f5",
    green: "#111318",
    greenSoft: "#eef2f6",
    sage: "#666b75",
    sageSoft: "#f7f7f5",
    amber: "#ff4704",
    amberSoft: "#fff3ed",
  },
  border: {
    inverse: "#e1e4ea",
    subtle: "#e1e4ea",
    strong: "#d5d9e1",
  },
  radius: {
    tight: 999,
    control: 12,
    panel: 18,
  },
  button: {
    colorways: {
      accent: {
        background: "#000000",
        border: "#000000",
        color: "#fdfcfc",
      },
      surface: {
        background: "#f4f4f1",
        border: "#f4f4f1",
        color: "#111215",
      },
      dark: {
        background: "#000000",
        border: "#000000",
        color: "#fdfcfc",
      },
      inverse: {
        background: "#ffffff",
        border: "#ffffff",
        color: "#111215",
      },
    },
  },
  kicker: {
    lineColor: "#e6e6e2",
  },
});
