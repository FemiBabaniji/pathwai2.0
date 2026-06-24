import { mkdir, writeFile, appendFile, rm } from "node:fs/promises";
import path from "node:path";
import type { Page, TestInfo } from "@playwright/test";

export type Severity = "BLOCKER" | "MAJOR" | "MINOR" | "PENDING" | "INFO";

export type StepHandle = {
  id: string;
  pr: string | null;
  start: number;
  observations: string[];
};

const NOTES_DIR = path.join(process.cwd(), "test-results", "fife-run");
const NOTES_FILE = path.join(NOTES_DIR, "fife-run-notes.md");

export class FifeRunNotebook {
  private current: StepHandle | null = null;
  private bookings: Map<string, { duration: number; consoleErrors: number; pageErrors: number }> = new Map();
  private consoleErrorBuffer: string[] = [];
  private pageErrorBuffer: string[] = [];
  private detachConsole: (() => void) | null = null;

  static async reset(): Promise<void> {
    await rm(NOTES_DIR, { recursive: true, force: true });
    await mkdir(NOTES_DIR, { recursive: true });
    const header = [
      "# Fife Run — Senior Engineer Observation Log",
      "",
      `Run started: ${new Date().toISOString()}`,
      "",
      "Severity legend: BLOCKER (demo-stopping) · MAJOR (Santiago will notice) · MINOR (polish) · PENDING (feature not yet shipped) · INFO (neutral observation)",
      "",
      "---",
      "",
    ].join("\n");
    await writeFile(NOTES_FILE, header, "utf8");
  }

  attachPage(page: Page): void {
    this.detachConsole?.();
    const onConsole = (msg: import("@playwright/test").ConsoleMessage) => {
      if (msg.type() === "error") {
        this.consoleErrorBuffer.push(msg.text());
      }
    };
    const onPageError = (err: Error) => {
      this.pageErrorBuffer.push(`${err.name}: ${err.message}`);
    };
    page.on("console", onConsole);
    page.on("pageerror", onPageError);
    this.detachConsole = () => {
      page.off("console", onConsole);
      page.off("pageerror", onPageError);
    };
  }

  beginStep(id: string, pr: string | null = null): StepHandle {
    this.consoleErrorBuffer = [];
    this.pageErrorBuffer = [];
    this.current = { id, pr, start: Date.now(), observations: [] };
    return this.current;
  }

  observe(severity: Severity, message: string): void {
    if (!this.current) throw new Error("observe() called outside of a step");
    this.current.observations.push(`- **${severity}** — ${message}`);
  }

  async snapshot(page: Page, label: string): Promise<string> {
    if (!this.current) throw new Error("snapshot() called outside of a step");
    const file = path.join(NOTES_DIR, `${this.current.id}-${label}.png`);
    await page.screenshot({ path: file, fullPage: true });
    return file;
  }

  async endStep(testInfo?: TestInfo): Promise<void> {
    if (!this.current) return;
    const duration = Date.now() - this.current.start;
    const consoleErrors = this.consoleErrorBuffer.length;
    const pageErrors = this.pageErrorBuffer.length;
    this.bookings.set(this.current.id, { duration, consoleErrors, pageErrors });

    const lines: string[] = [];
    lines.push(`## ${this.current.id}${this.current.pr ? ` (${this.current.pr})` : ""}`);
    lines.push("");
    lines.push(`Duration: ${duration} ms · console errors: ${consoleErrors} · uncaught page errors: ${pageErrors}`);
    lines.push("");
    if (this.consoleErrorBuffer.length > 0) {
      lines.push("Console errors captured:");
      for (const err of this.consoleErrorBuffer.slice(0, 10)) {
        lines.push(`  - \`${err.replace(/\n/g, " ").slice(0, 240)}\``);
      }
      lines.push("");
    }
    if (this.pageErrorBuffer.length > 0) {
      lines.push("Uncaught page errors:");
      for (const err of this.pageErrorBuffer.slice(0, 10)) {
        lines.push(`  - \`${err.replace(/\n/g, " ").slice(0, 240)}\``);
      }
      lines.push("");
    }
    if (this.current.observations.length === 0) {
      lines.push("- INFO — no observations recorded.");
    } else {
      lines.push(...this.current.observations);
    }
    lines.push("");
    lines.push("---");
    lines.push("");
    await appendFile(NOTES_FILE, lines.join("\n"), "utf8");

    if (testInfo) {
      await testInfo.attach(`${this.current.id}-notes`, {
        body: lines.join("\n"),
        contentType: "text/markdown",
      });
    }

    this.current = null;
  }

  async finalize(): Promise<void> {
    const totals = Array.from(this.bookings.entries());
    const totalDuration = totals.reduce((acc, [, v]) => acc + v.duration, 0);
    const totalConsole = totals.reduce((acc, [, v]) => acc + v.consoleErrors, 0);
    const totalPage = totals.reduce((acc, [, v]) => acc + v.pageErrors, 0);
    const summary = [
      "## Run Summary",
      "",
      `Steps recorded: ${totals.length}`,
      `Wall time across steps: ${totalDuration} ms`,
      `Total console errors: ${totalConsole}`,
      `Total uncaught page errors: ${totalPage}`,
      "",
      "Per-step timings:",
      ...totals.map(([id, v]) => `- \`${id}\` — ${v.duration} ms (${v.consoleErrors} console, ${v.pageErrors} page)`),
      "",
    ].join("\n");
    await appendFile(NOTES_FILE, summary, "utf8");
    this.detachConsole?.();
  }

  static notesPath(): string {
    return NOTES_FILE;
  }
}
