import { describe, expect, it } from "vitest";
import { assertEngagementTenantScope } from "@/jobs/shared";
import { createSupabaseMock } from "../helpers/supabase";

describe("queue tenant scope", () => {
  it("accepts a matching tenant scope", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", tenant_id: "tenant-1" } };
      }

      return { data: null };
    });

    await expect(
      assertEngagementTenantScope(db as never, "eng-1", "tenant-1"),
    ).resolves.toMatchObject({
      id: "eng-1",
      tenant_id: "tenant-1",
    });
  });

  it("rejects cross-tenant execution", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return { data: { id: "eng-1", tenant_id: "tenant-2" } };
      }

      return { data: null };
    });

    await expect(
      assertEngagementTenantScope(db as never, "eng-1", "tenant-1"),
    ).rejects.toThrow("does not belong to tenant tenant-1");
  });
});
