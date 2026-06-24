import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("accelerator output routes RLS policy", () => {
  it("keeps output routes and materialization receipts behind tenant access policies", () => {
    const migration = readFileSync(
      resolve(process.cwd(), "supabase/migrations/207_accelerator_external_data_plane_runtime.sql"),
      "utf8",
    );

    expect(migration).toContain("ALTER TABLE public.accelerator_output_routes ENABLE ROW LEVEL SECURITY;");
    expect(migration).toContain("ALTER TABLE public.accelerator_output_materialization_receipts ENABLE ROW LEVEL SECURITY;");
    expect(migration).toContain("CREATE POLICY accelerator_output_routes_select_access");
    expect(migration).toContain("ON public.accelerator_output_routes FOR SELECT");
    expect(migration).toContain("CREATE POLICY accelerator_output_receipts_select_access");
    expect(migration).toContain("ON public.accelerator_output_materialization_receipts FOR SELECT");
    expect(migration.match(/USING \(public\.user_has_tenant_access\(tenant_id\)\);/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
