import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_PATH = join(
  process.cwd(),
  "supabase/migrations/199_accelerator_runtime_publish_service_role_writes.sql",
);
const SELECT_POLICY_MIGRATION_PATH = join(
  process.cwd(),
  "supabase/migrations/200_accelerator_portal_instance_relationship_select_rls.sql",
);
const DATA_PLANE_RLS_MIGRATION_PATH = join(
  process.cwd(),
  "supabase/migrations/201_accelerator_release_scoped_data_plane_rls.sql",
);
const COMMUNITY_SELF_SERVE_ACCESS_MIGRATION_PATH = join(
  process.cwd(),
  "supabase/migrations/205_accelerator_community_self_serve_membership_audit.sql",
);

describe("accelerator runtime publish RLS", () => {
  it("keeps generated runtime publish tables service-role writable only", () => {
    const sql = readFileSync(MIGRATION_PATH, "utf8");

    for (const table of [
      "accelerator_portal_instances",
      "accelerator_release_graph",
      "accelerator_runtime_state_transitions",
      "accelerator_projection_outbox",
    ]) {
      expect(sql).toContain(`DROP POLICY IF EXISTS ${table}_write_access`);
      expect(sql).toContain(`REVOKE INSERT, UPDATE, DELETE ON TABLE public.${table} FROM anon, authenticated;`);
    }
    expect(sql).not.toMatch(/CREATE POLICY accelerator_.*_write_access/);
  });

  it("enforces generated runtime reads through portal relationship tuples", () => {
    const sql = readFileSync(SELECT_POLICY_MIGRATION_PATH, "utf8");

    expect(sql).toContain("DROP POLICY IF EXISTS accelerator_portal_instances_select_access");
    expect(sql).toContain("relationship.user_id = auth.uid()");
    expect(sql).toContain("relationship.portal_id = accelerator_portal_instances.portal_id");
    expect(sql).toContain("relationship.object_id = accelerator_portal_instances.portal_id::text");
    expect(sql).toContain("access_policy_json #>> '{requiredRelationship,objectType}'");
    expect(sql).not.toContain("USING (public.user_has_tenant_access(tenant_id))");
  });

  it("release-scopes raw object-system and state-engine reads for AI/data-server context", () => {
    const sql = readFileSync(DATA_PLANE_RLS_MIGRATION_PATH, "utf8");

    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.accelerator_user_can_read_portal_release");
    expect(sql).toContain("relationship.user_id = auth.uid()");
    expect(sql).toContain("relationship.expires_at IS NULL OR relationship.expires_at > now()");
    expect(sql).toContain("blueprint_release_id = target_release_id");
    expect(sql).toContain("(policy ->> 'mode') = 'selected_users'");
    expect(sql).toContain("jsonb_array_elements_text(COALESCE(policy -> 'selectedUserIds', '[]'::jsonb))");
    expect(sql).toContain("selected_user.user_id = auth.uid()::text");
    for (const [table, predicate] of [
      ["accelerator_portal_instances", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, blueprint_release_id)"],
      ["accelerator_source_events", "public.accelerator_user_can_read_portal_source_event(tenant_id, portal_id, source_event_id)"],
      ["accelerator_portal_objects", "public.accelerator_user_can_read_portal_object(tenant_id, portal_id, object_id)"],
      ["accelerator_portal_object_events", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id)"],
      ["accelerator_object_projections", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id)"],
      ["accelerator_release_graph", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id)"],
      ["accelerator_runtime_state_transitions", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id)"],
      ["accelerator_projection_outbox", "public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id)"],
    ] as const) {
      expect(sql).toContain(`DROP POLICY IF EXISTS ${table}_select_access`);
      expect(sql).toContain(`USING (${predicate})`);
      expect(sql).toContain(`REVOKE INSERT, UPDATE, DELETE ON TABLE public.${table} FROM anon, authenticated;`);
    }
    expect(sql).toContain("CREATE POLICY accelerator_solution_connector_bindings_select_access");
    expect(sql).toContain("ON public.accelerator_solution_connector_bindings FOR SELECT\n  USING (public.is_platform_admin());");
    expect(sql).not.toContain("USING (public.is_platform_admin() OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))");
    expect(sql).toContain("WITH (security_invoker = true)");
    expect(sql).not.toContain("USING (public.user_has_tenant_access(tenant_id))");
  });

  it("activates community self-serve tenant membership and portal relationships through one audited server function", () => {
    const sql = readFileSync(COMMUNITY_SELF_SERVE_ACCESS_MIGRATION_PATH, "utf8");

    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.activate_accelerator_community_self_serve_access");
    expect(sql).toContain("FROM public.accelerator_portal_instances");
    expect(sql).toContain("AND blueprint_release_id = p_release_id");
    expect(sql).toContain("AND runtime_state = 'published'");
    expect(sql).toContain("v_access_policy ->> 'mode' <> 'tenant_members'");
    expect(sql).toContain("Generated portal community activation relationship does not match published access policy.");
    expect(sql).toContain("INSERT INTO public.tenant_members");
    expect(sql).toContain("'member_joined'");
    expect(sql).toContain("INSERT INTO public.tenant_relationship_tuples");
    expect(sql).toContain("'member_portal_access_granted'");
    expect(sql).toContain("ON CONFLICT (tenant_id, user_id, relation, object_type, object_id) DO UPDATE");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.activate_accelerator_community_self_serve_access");
    expect(sql).toContain("TO service_role");
    expect(sql).not.toContain("TO authenticated");
  });
});
