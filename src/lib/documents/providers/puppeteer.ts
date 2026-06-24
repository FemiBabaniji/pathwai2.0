/**
 * Puppeteer-backed PDF engine. Uses @sparticuz/chromium so it deploys to
 * Vercel's serverless function size limit. Can be swapped for a worker if
 * cold-start (~2s) becomes the demo-blocker.
 */
import { existsSync } from "node:fs";
import type { DocumentBinary, PdfEngine } from "../types";
import { digestBinary } from "../binary";

type LaunchOptions = {
  timeout?: number;
  format?: "Letter" | "A4";
};

export function createPuppeteerEngine(options: LaunchOptions = {}): PdfEngine {
  return {
    async render(html: string): Promise<DocumentBinary> {
      // Dynamic imports keep the heavy chrome binary out of the bundle for
      // any caller that doesn't actually generate documents (e.g., tests).
      const [{ default: puppeteer }, chromiumModule] = await Promise.all([
        import("puppeteer-core"),
        import("@sparticuz/chromium"),
      ]);
      const chromium = (chromiumModule as { default?: unknown }).default ?? chromiumModule;
      const localExecutableCandidates = [
        process.env.PUPPETEER_EXECUTABLE_PATH,
        process.env.CHROME_PATH,
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
      ].filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);

      const launchCandidates: Array<{
        executablePath: string;
        args: string[];
        defaultViewport: unknown;
      }> = [];

      localExecutableCandidates.forEach((candidate) => {
        if (!existsSync(candidate)) {
          return;
        }
        launchCandidates.push({
          executablePath: candidate,
          args: [
            "--disable-dev-shm-usage",
            "--disable-features=Translate,OptimizationHints",
            "--no-first-run",
            "--no-default-browser-check",
          ],
          defaultViewport: { width: 1280, height: 960 },
        });
      });

      launchCandidates.push({
        executablePath: await (chromium as { executablePath: () => Promise<string> }).executablePath(),
        args: (chromium as { args: string[] }).args,
        defaultViewport: (chromium as { defaultViewport: unknown }).defaultViewport,
      });

      let lastLaunchError: unknown = null;
      let browser = null;
      for (const candidate of launchCandidates) {
        try {
          browser = await puppeteer.launch({
            args: candidate.args,
            defaultViewport: candidate.defaultViewport as never,
            executablePath: candidate.executablePath,
            headless: true,
            timeout: options.timeout ?? 30_000,
          });
          break;
        } catch (error) {
          lastLaunchError = error;
        }
      }

      if (!browser) {
        throw lastLaunchError instanceof Error
          ? lastLaunchError
          : new Error("Failed to launch Chromium for PDF rendering.");
      }

      try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const buffer = await page.pdf({
          format: options.format ?? "Letter",
          printBackground: true,
          preferCSSPageSize: true,
          margin: { top: "0.75in", bottom: "0.75in", left: "0.75in", right: "0.75in" },
        });

        const bytes = new Uint8Array(buffer);
        return digestBinary(bytes);
      } finally {
        await browser.close();
      }
    },
  };
}
