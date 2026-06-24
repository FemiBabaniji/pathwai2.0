import { describe, expect, it } from "vitest";
import { PUBLIC_RUNTIME_MAP } from "@/lib/public-runtime/runtime-map";

describe("PUBLIC_RUNTIME_MAP", () => {
  it("keeps canonical bases aligned to the active public runtime families", () => {
    expect(PUBLIC_RUNTIME_MAP.accelerator.canonicalPageBase).toBe("/t/portal");
    expect(PUBLIC_RUNTIME_MAP.accelerator.canonicalApiBase).toBe("/api/t/portal");

    expect(PUBLIC_RUNTIME_MAP.immigration.canonicalPageBase).toBe("/i/portal");
    expect(PUBLIC_RUNTIME_MAP.immigration.canonicalApiBase).toBe("/api/i/portal");
  });

  it("points every family at its own public-runtime handler folder", () => {
    expect(PUBLIC_RUNTIME_MAP.accelerator.page.handlerFiles.every((file) => file.includes("/accelerator/"))).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.accelerator.page.clientFiles.every((file) => file.includes("/accelerator/"))).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.accelerator.access.handlerFile.includes("/accelerator/")).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.accelerator.read.handlerFile.includes("/accelerator/")).toBe(true);

    expect(PUBLIC_RUNTIME_MAP.immigration.page.handlerFiles.every((file) => file.includes("/immigration/"))).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.immigration.page.clientFiles.every((file) => file.includes("/immigration/"))).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.immigration.access.handlerFile.includes("/immigration/")).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.immigration.read.handlerFile.includes("/immigration/")).toBe(true);
  });

  it("keeps canonical mutation routes inside the matching API namespace", () => {
    expect(PUBLIC_RUNTIME_MAP.accelerator.mutationRoutes.every((entry) => entry.route.startsWith("/api/t/portal/"))).toBe(true);
    expect(PUBLIC_RUNTIME_MAP.immigration.mutationRoutes.every((entry) => entry.route.startsWith("/api/i/portal/"))).toBe(true);
  });

  it("points family-owned mutation handlers back into the matching public-runtime folder when a handler file is declared", () => {
    expect(
      PUBLIC_RUNTIME_MAP.accelerator.mutationRoutes
        .filter((entry) => typeof entry.handlerFile === "string")
        .every((entry) => entry.handlerFile?.includes("/accelerator/")),
    ).toBe(true);

    expect(
      PUBLIC_RUNTIME_MAP.immigration.mutationRoutes
        .filter((entry) => typeof entry.handlerFile === "string")
        .every((entry) => entry.handlerFile?.includes("/immigration/")),
    ).toBe(true);
  });
});
