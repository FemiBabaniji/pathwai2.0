import "./globals.css";
import type { Metadata } from "next";
import { ThemeProvider } from "@/context/ThemeProvider";
import { monaSans, monaSansMono } from "@/lib/design-system/typography/fonts";

export const metadata: Metadata = {
  title: "CoArray",
  description: "CoArray accelerator and immigration workspaces.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${monaSans.variable} ${monaSansMono.variable}`}>
        <ThemeProvider>
          <div className="mobile-padding app-shell-root">
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
