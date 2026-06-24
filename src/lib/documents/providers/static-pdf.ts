/**
 * Static PDF engine for tests. Returns a deterministic byte sequence keyed
 * to the input HTML so identical content yields identical hashes.
 *
 * This is what tests use; production uses the puppeteer engine.
 */
import type { PdfEngine } from "../types";
import { digestBinary } from "../binary";

export function createStaticPdfEngine(): PdfEngine {
  return {
    async render(html: string) {
      // Minimal valid PDF header + the HTML payload as a comment. Real Puppeteer
      // would render this; for tests we just want a deterministic byte stream
      // with a stable content hash.
      const header = "%PDF-1.4\n";
      const body = `% ${html.replace(/\n/g, " ").slice(0, 4096)}\n`;
      const trailer = "%%EOF\n";
      const text = header + body + trailer;
      const bytes = new TextEncoder().encode(text);
      return digestBinary(bytes);
    },
  };
}
