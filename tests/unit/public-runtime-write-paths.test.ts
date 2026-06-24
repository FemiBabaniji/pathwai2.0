import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_RUNTIME_WRITE_ACTIONS } from "@/lib/public-runtime/runtime-map";

const LEGACY_SHARED_ACCELERATOR_WRITE_ROUTE_FILES = [
  "src/app/api/portal/[slug]/discord/link/route.ts",
  "src/app/api/portal/[slug]/discord/unlink/route.ts",
  "src/app/api/portal/[slug]/founder-network/feedback/route.ts",
  "src/app/api/portal/[slug]/founder-network/route.ts",
  "src/app/api/portal/[slug]/mentors/route.ts",
  "src/app/api/portal/[slug]/founder-profile/context-submissions/route.ts",
  "src/app/api/portal/[slug]/founder-profile/document-upload/route.ts",
  "src/app/api/portal/[slug]/founder-profile/questionnaire/route.ts",
  "src/app/api/portal/[slug]/founder-profile/route.ts",
  "src/app/api/portal/[slug]/founder-profile/ai-note/route.ts",
  "src/app/api/portal/[slug]/founder-profile/document-process/route.ts",
  "src/app/api/portal/[slug]/founder-profile/proposals/route.ts",
  "src/app/api/portal/[slug]/founder-profile/document-delete/route.ts",
  "src/app/api/portal/[slug]/founder-profile/document-access/route.ts",
] as const;
const SHARED_DISCORD_CALLBACK_ROUTE_FILE = "src/app/api/portal/discord/callback/route.ts" as const;

describe("PUBLIC_RUNTIME_WRITE_ACTIONS", () => {
  it("keeps one canonical write path per runtime-family action", () => {
    const seen = new Set<string>();

    for (const entry of PUBLIC_RUNTIME_WRITE_ACTIONS) {
      const key = `${entry.runtimeFamily}:${entry.action}`;
      expect(seen.has(key), `duplicate write action for ${key}`).toBe(false);
      seen.add(key);
    }
  });

  it("keeps write actions in the correct namespace", () => {
    expect(
      PUBLIC_RUNTIME_WRITE_ACTIONS
        .filter((entry) => entry.runtimeFamily === "accelerator")
        .every((entry) => entry.route.startsWith("/api/t/portal/")),
    ).toBe(true);

    expect(
      PUBLIC_RUNTIME_WRITE_ACTIONS
        .filter((entry) => entry.runtimeFamily === "immigration")
        .every((entry) => entry.route.startsWith("/api/i/portal/")),
    ).toBe(true);
  });

  it("removes shared accelerator write handlers from the shared portal namespace", () => {
    for (const file of LEGACY_SHARED_ACCELERATOR_WRITE_ROUTE_FILES) {
      expect(existsSync(resolve(process.cwd(), file)), file).toBe(false);
    }
  });

  it("keeps the retired shared discord callback free of accelerator runtime imports", () => {
    const file = resolve(process.cwd(), SHARED_DISCORD_CALLBACK_ROUTE_FILE);
    if (!existsSync(file)) {
      expect(existsSync(file)).toBe(false);
      return;
    }
    const source = readFileSync(file, "utf8");
    expect(source.includes("@/lib/accelerator")).toBe(false);
    expect(source.includes("loadAcceleratorPortalContext")).toBe(false);
    expect(source.includes("resolveAcceleratorDiscordAgentConfig")).toBe(false);
    expect(source.includes("status: 410")).toBe(true);
  });
});
