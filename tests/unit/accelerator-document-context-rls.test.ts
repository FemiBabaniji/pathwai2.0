import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const migrationsDir = path.join(process.cwd(), "supabase/migrations");
const migrationPath = path.join(migrationsDir, "173_accelerator_document_context_rls.sql");

describe("accelerator document context RLS migration", () => {
  it("enables RLS and defines tenant-scoped policies for both document tables", () => {
    expect(fs.existsSync(migrationPath)).toBe(true);

    const sql = fs.readFileSync(migrationPath, "utf8");

    expect(sql).toContain("ALTER TABLE public.accelerator_document_contexts ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("ALTER TABLE public.accelerator_document_context_chunks ENABLE ROW LEVEL SECURITY;");

    expect(sql).toContain("CREATE POLICY accelerator_document_contexts_select_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_contexts_insert_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_contexts_update_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_contexts_delete_access");

    expect(sql).toContain("CREATE POLICY accelerator_document_context_chunks_select_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_context_chunks_insert_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_context_chunks_update_access");
    expect(sql).toContain("CREATE POLICY accelerator_document_context_chunks_delete_access");

    expect(sql).toContain("public.user_has_tenant_access(tenant_id)");
    expect(sql).toContain("public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])");
    expect(sql).toContain("FROM public.engagements AS portal");
    expect(sql).toContain("FROM public.accelerator_document_contexts AS contexts");
  });
});
