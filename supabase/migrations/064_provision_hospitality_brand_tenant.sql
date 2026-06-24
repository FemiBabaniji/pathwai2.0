-- Provision the Hospitality Brand tenant at hospitality-brand.coarray.com.
--
-- Idempotent: inserts by stable slug. owner_user_id is left NULL so that
-- access is controlled by platform_admins / tenant_members (set ownership
-- later from the admin console once a human owner exists).
--
-- The 053 fleets trigger and the 063 portal_templates trigger will
-- auto-seed hospitality fleets and templates on insert. For pre-existing
-- rows the ON CONFLICT branches keep us safe to re-run.

DO $$
DECLARE
  hb_tenant_id UUID;
BEGIN
  INSERT INTO tenants (slug, name, status, settings, metadata)
  VALUES (
    'hospitality-brand',
    'Hospitality Brand',
    'active',
    '{"managementMode":"platform_managed","managedByPlatform":true,"notifications":{"hospitalityLifecycle":{"enabled":true}}}'::jsonb,
    '{"notes":"Seeded by migration 064"}'::jsonb
  )
  ON CONFLICT (slug) DO UPDATE
    SET status = EXCLUDED.status
  RETURNING id INTO hb_tenant_id;

  IF hb_tenant_id IS NULL THEN
    SELECT id INTO hb_tenant_id FROM tenants WHERE slug = 'hospitality-brand';
  END IF;

  INSERT INTO tenant_domains (tenant_id, hostname, kind, is_primary, ssl_status, verified_at)
  VALUES (
    hb_tenant_id,
    'hospitality-brand.coarray.com',
    'subdomain',
    true,
    'active',
    now()
  )
  ON CONFLICT (hostname) DO NOTHING;

  -- Make sure templates are seeded even if the trigger hadn't existed when
  -- the tenant row was first created.
  PERFORM public.seed_portal_templates_for_tenant(hb_tenant_id);
END $$;
