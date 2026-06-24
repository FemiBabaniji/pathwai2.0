import { createPathwaiStyle } from "@/lib/design-system/pathwai/style";

export const operatorSurfaceTheme = createPathwaiStyle({
  palette: {
    amber: "#B07300",
    amberSoft: "#FBF3DF",
    border: "rgba(27,27,24,0.08)",
    borderStrong: "rgba(27,27,24,0.12)",
    canvas: "#FBFBFA",
    canvasShade: "#F6F5F2",
    green: "#1F7A4D",
    greenSoft: "#E8F2EC",
    lavender: "#5B3FCC",
    lavenderSoft: "#F0EDFB",
    plum: "#5B3FCC",
    plumSoft: "#F0EDFB",
    sage: "#4A6B4F",
    sageSoft: "#E5EDE6",
    surface: "#FFFFFF",
    surfaceDark: "#1B1B18",
    surfaceMuted: "#F6F5F2",
    surfaceSoft: "#FAFAF8",
    text: "#1B1B18",
    textMuted: "#46443E",
    textSoft: "#87857C",
  },
  button: {
    colorways: {
      dark: {
        background: "#1B1B18",
        border: "#1B1B18",
        color: "#FFFFFF",
      },
      surface: {
        background: "#FFFFFF",
        border: "rgba(27,27,24,0.10)",
        color: "#46443E",
      },
    },
  },
  control: {
    buttonMinHeight: 32,
    inputMinHeight: 32,
    pillMinHeight: 30,
    toolbarMinHeight: 32,
  },
  density: {
    compact: {
      controlMinHeight: 32,
      gap: 10,
      paddingX: 12,
      paddingY: 8,
    },
    table: {
      controlMinHeight: 32,
      gap: 8,
      paddingX: 12,
      paddingY: 10,
    },
  },
  radius: {
    badge: 999,
    button: 7,
    card: 9,
    control: 7,
    panel: 9,
    tight: 6,
  },
  shadow: {
    hairlineInset: "rgba(27,27,24,0.08) 0px 0px 0px 0.5px inset",
    panel: "0 1px 0 rgba(27,27,24,0.015)",
  },
  tag: {
    tones: {
      accent: {
        background: "#F0EDFB",
        border: "rgba(91,63,204,0.16)",
        color: "#4A30B0",
      },
      neutral: {
        background: "#F6F5F2",
        border: "rgba(27,27,24,0.10)",
        color: "#6A675D",
      },
      success: {
        background: "#E8F2EC",
        border: "rgba(31,122,77,0.16)",
        color: "#155F3B",
      },
      warning: {
        background: "#FBF3DF",
        border: "rgba(176,115,0,0.16)",
        color: "#8A5A00",
      },
    },
  },
});
