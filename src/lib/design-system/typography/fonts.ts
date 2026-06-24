import localFont from "next/font/local";

export const monaSans = localFont({
  src: [
    {
      path: "./assets/MonaSansVF.woff2",
      weight: "200 900",
      style: "normal",
    },
  ],
  variable: "--font-mona-sans",
  display: "swap",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

export const monaSansMono = localFont({
  src: [
    {
      path: "./assets/MonaSansMonoVF.woff2",
      weight: "200 900",
      style: "normal",
    },
  ],
  variable: "--font-mona-sans-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});
