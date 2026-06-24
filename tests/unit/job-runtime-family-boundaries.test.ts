import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getQueueJobDefinition, resolveQueueJobRuntimeFamily } from "@/jobs";

const ACCELERATOR_JOB_RUNTIME_FILES = [
  "src/jobs/accelerator-analytics-health-refresh.ts",
  "src/jobs/accelerator-document-context-process.ts",
  "src/jobs/accelerator-founder-campaign-delivery.ts",
  "src/jobs/accelerator-founder-campaign-dispatch.ts",
  "src/jobs/accelerator-founder-history-refresh.ts",
  "src/jobs/accelerator-proposal-persist.ts",
  "src/jobs/accelerator-request-cycle-materialize.ts",
  "src/jobs/accelerator-stale-profile-detect.ts",
  "src/jobs/accelerator-tenant-index-refresh.ts",
  "src/jobs/accelerator-tenant-index-safety-rebuild.ts",
  "src/jobs/accelerator-tenant-matches-recompute.ts",
  "src/app/api/webhooks/discord/route.ts",
  "src/lib/controller/accelerator-dispatch.ts",
] as const;

const HOSPITALITY_JOB_RUNTIME_FILES = [
  "src/jobs/live-deal-room-observation-followup.ts",
  "src/jobs/live-deal-room-runtime.ts",
  "src/jobs/notifications-runtime.ts",
  "src/app/api/webhooks/composio/route.ts",
  "src/app/api/webhooks/whatsapp/route.ts",
  "src/lib/controller/hospitality-dispatch.ts",
] as const;

describe("job and webhook runtime-family boundaries", () => {
  it("routes queue jobs through family-specific registries", () => {
    expect(resolveQueueJobRuntimeFamily("accelerator.analytics-health.refresh")).toBe("accelerator");
    expect(resolveQueueJobRuntimeFamily("live-deal-room.runtime")).toBe("hospitality");
    expect(resolveQueueJobRuntimeFamily("automation-events.runtime")).toBe("shared");
    expect(getQueueJobDefinition("accelerator.analytics-health.refresh")?.jobName).toBe("accelerator.analytics-health.refresh");
    expect(getQueueJobDefinition("notifications.runtime")?.jobName).toBe("notifications.runtime");
  });

  it("keeps the shared queue registry as a boundary-only file", () => {
    const source = readFileSync(resolve(process.cwd(), "src/jobs/index.ts"), "utf8");
    expect(source.includes("./families/accelerator")).toBe(true);
    expect(source.includes("./families/hospitality")).toBe(true);
    expect(source.includes("./families/shared")).toBe(true);
    expect(source.includes("./accelerator-")).toBe(false);
    expect(source.includes("./live-deal-room-")).toBe(false);
    expect(source.includes("./notifications-runtime")).toBe(false);
  });

  it("keeps the shared controller dispatcher free of runtime-specific imports", () => {
    const source = readFileSync(resolve(process.cwd(), "src/lib/controller/dispatch-event.ts"), "utf8");
    expect(source.includes("@/lib/accelerator/")).toBe(false);
    expect(source.includes("@/lib/hospitality/")).toBe(false);
    expect(source.includes("resolveLegacyPortalAccessBySlug")).toBe(false);
    expect(source.includes("legacy-access")).toBe(false);
  });

  it("prevents hospitality imports from leaking into accelerator job and webhook files", () => {
    for (const file of ACCELERATOR_JOB_RUNTIME_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/hospitality"), file).toBe(false);
    }
  });

  it("prevents accelerator imports from leaking into hospitality job and webhook files", () => {
    for (const file of HOSPITALITY_JOB_RUNTIME_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/accelerator"), file).toBe(false);
      expect(source.includes("immigration_workspace"), file).toBe(false);
    }
  });
});
