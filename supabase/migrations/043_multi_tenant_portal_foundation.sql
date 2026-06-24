-- ============================================================================
-- 043: Multi-tenant portal foundation
-- ============================================================================
-- Introduces:
-- - platform admins
-- - tenants
-- - tenant-managed domains
-- - tenant members
-- - fleets
-- - tenant/fleet links on the current workspace, client, and engagement model
--
-- This migration is intentionally database-only. It preserves the current
-- workspace + engagement app model while creating the tenant/domain layer
-- needed for customer subdomains like customer.coarray.com.

-- ══════════════════════════════════════════════════════════════════════════════
-- Enums
-- ══════════════════════════════════════════════════════════════════════════════

DO $$ BEGIN
  CREATE TYPE tenant_status_enum AS ENUM (
    'provisioning',
    'active',
    'suspended',
    'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tenant_member_role_enum AS ENUM (
    'owner',
    'admin',
    'editor',
    'viewer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tenant_domain_kind_enum AS ENUM (
    'subdomain',
    'custom'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tenant_domain_ssl_status_enum AS ENUM (
    'pending',
    'active',
    'failed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fleet_status_enum AS ENUM (
    'draft',
    'active',
    'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fleet_category_enum AS ENUM (
    'sales',
    'onboarding',
    'engagement',
    'renewal',
    'custom'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ══════════════════════════════════════════════════════════════════════════════
-- Core tables
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS platform_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  legacy_workspace_owner_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  status tenant_status_enum NOT NULL DEFAULT 'provisioning',
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tenants_owner_user_id_idx ON tenants(owner_user_id);
CREATE INDEX IF NOT EXISTS tenants_status_idx ON tenants(status);

CREATE TABLE IF NOT EXISTS tenant_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  hostname TEXT NOT NULL UNIQUE,
  kind tenant_domain_kind_enum NOT NULL DEFAULT 'subdomain',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  verification_token TEXT,
  dns_target TEXT,
  ssl_status tenant_domain_ssl_status_enum NOT NULL DEFAULT 'pending',
  verified_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tenant_domains_hostname_lowercase CHECK (hostname = lower(hostname))
);

CREATE INDEX IF NOT EXISTS tenant_domains_tenant_id_idx ON tenant_domains(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS tenant_domains_primary_per_tenant_idx
  ON tenant_domains(tenant_id)
  WHERE is_primary;

CREATE TABLE IF NOT EXISTS tenant_members (
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role tenant_member_role_enum NOT NULL DEFAULT 'viewer',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS tenant_members_user_id_idx ON tenant_members(user_id);
CREATE INDEX IF NOT EXISTS tenant_members_role_idx ON tenant_members(role);

CREATE TABLE IF NOT EXISTS fleets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  category fleet_category_enum NOT NULL DEFAULT 'custom',
  status fleet_status_enum NOT NULL DEFAULT 'active',
  is_system BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);

CREATE INDEX IF NOT EXISTS fleets_tenant_id_idx ON fleets(tenant_id);
CREATE INDEX IF NOT EXISTS fleets_tenant_id_category_idx ON fleets(tenant_id, category);

-- ══════════════════════════════════════════════════════════════════════════════
-- Helper functions for RLS
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.has_any_platform_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    WHERE pa.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.claim_platform_admin(claim_note TEXT DEFAULT NULL)
RETURNS platform_admins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_row public.platform_admins;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF public.has_any_platform_admin() AND NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Only an existing platform admin can grant platform admin access';
  END IF;

  INSERT INTO public.platform_admins (user_id, granted_by, note)
  VALUES (
    auth.uid(),
    CASE
      WHEN public.is_platform_admin() THEN auth.uid()
      ELSE NULL
    END,
    claim_note
  )
  ON CONFLICT (user_id) DO UPDATE
  SET note = COALESCE(EXCLUDED.note, public.platform_admins.note)
  RETURNING * INTO admin_row;

  RETURN admin_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.user_has_tenant_access(target_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_platform_admin() THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.tenants t
    WHERE t.id = target_tenant_id
      AND t.owner_user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1
    FROM public.tenant_members tm
    WHERE tm.tenant_id = target_tenant_id
      AND tm.user_id = auth.uid()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.user_has_tenant_role(
  target_tenant_id UUID,
  allowed_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  member_role tenant_member_role_enum;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_platform_admin() THEN
    RETURN TRUE;
  END IF;

  SELECT tm.role
  INTO member_role
  FROM public.tenant_members tm
  WHERE tm.tenant_id = target_tenant_id
    AND tm.user_id = auth.uid()
  LIMIT 1;

  IF member_role IS NOT NULL AND member_role::TEXT = ANY (allowed_roles) THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.tenants t
    WHERE t.id = target_tenant_id
      AND t.owner_user_id = auth.uid()
      AND 'owner' = ANY (allowed_roles)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.has_any_platform_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.claim_platform_admin(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_has_tenant_access(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_has_tenant_role(UUID, TEXT[]) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.has_any_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_platform_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_tenant_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_tenant_role(UUID, TEXT[]) TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- Bridge current workspace / consulting records into tenant scope
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE workspace_settings
  ADD COLUMN IF NOT EXISTS tenant_id UUID;

DO $$ BEGIN
  ALTER TABLE workspace_settings
    ADD CONSTRAINT workspace_settings_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS workspace_settings_tenant_id_idx
  ON workspace_settings(tenant_id)
  WHERE tenant_id IS NOT NULL;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS tenant_id UUID;

DO $$ BEGIN
  ALTER TABLE clients
    ADD CONSTRAINT clients_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS clients_tenant_id_idx ON clients(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS clients_tenant_slug_key
  ON clients(tenant_id, slug)
  WHERE tenant_id IS NOT NULL;

ALTER TABLE engagements
  ADD COLUMN IF NOT EXISTS tenant_id UUID,
  ADD COLUMN IF NOT EXISTS fleet_id UUID;

DO $$ BEGIN
  ALTER TABLE engagements
    ADD CONSTRAINT engagements_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE engagements
    ADD CONSTRAINT engagements_fleet_id_fkey
    FOREIGN KEY (fleet_id) REFERENCES fleets(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS engagements_tenant_id_idx ON engagements(tenant_id);
CREATE INDEX IF NOT EXISTS engagements_fleet_id_idx ON engagements(fleet_id);
CREATE UNIQUE INDEX IF NOT EXISTS engagements_tenant_slug_key
  ON engagements(tenant_id, slug)
  WHERE tenant_id IS NOT NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- Backfill tenants from the current workspace owner model
-- ══════════════════════════════════════════════════════════════════════════════

WITH owner_pool AS (
  SELECT DISTINCT owner_user_id
  FROM (
    SELECT ws.user_id AS owner_user_id
    FROM workspace_settings ws
    WHERE ws.user_id IS NOT NULL

    UNION

    SELECT wm.workspace_owner_id AS owner_user_id
    FROM workspace_members wm
    WHERE wm.workspace_owner_id IS NOT NULL

    UNION

    SELECT c.owner_id AS owner_user_id
    FROM clients c
    WHERE c.owner_id IS NOT NULL

    UNION

    SELECT e.owner_id AS owner_user_id
    FROM engagements e
    WHERE e.owner_id IS NOT NULL
  ) owner_rows
),
prepared_tenants AS (
  SELECT
    op.owner_user_id,
    COALESCE(
      NULLIF(btrim(ws.company), ''),
      NULLIF(btrim(ws.full_name), ''),
      NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''),
      'Tenant'
    ) AS tenant_name,
    trim(BOTH '-' FROM regexp_replace(
      lower(
        COALESCE(
          NULLIF(btrim(ws.company), ''),
          NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''),
          'tenant'
        )
      ),
      '[^a-z0-9]+',
      '-',
      'g'
    )) AS slug_base
  FROM owner_pool op
  LEFT JOIN workspace_settings ws
    ON ws.user_id = op.owner_user_id
  LEFT JOIN auth.users u
    ON u.id = op.owner_user_id
)
INSERT INTO tenants (
  slug,
  name,
  owner_user_id,
  legacy_workspace_owner_id,
  status,
  created_by
)
SELECT
  left(COALESCE(NULLIF(slug_base, ''), 'tenant'), 40) || '-' || left(owner_user_id::TEXT, 8),
  tenant_name,
  owner_user_id,
  owner_user_id,
  'active',
  owner_user_id
FROM prepared_tenants
ON CONFLICT (legacy_workspace_owner_id) DO NOTHING;

UPDATE workspace_settings ws
SET tenant_id = t.id
FROM tenants t
WHERE t.legacy_workspace_owner_id = ws.user_id
  AND ws.tenant_id IS DISTINCT FROM t.id;

UPDATE clients c
SET tenant_id = t.id
FROM tenants t
WHERE t.legacy_workspace_owner_id = c.owner_id
  AND c.tenant_id IS DISTINCT FROM t.id;

UPDATE engagements e
SET tenant_id = t.id
FROM tenants t
WHERE t.legacy_workspace_owner_id = e.owner_id
  AND e.tenant_id IS DISTINCT FROM t.id;

UPDATE clients c
SET tenant_id = e.tenant_id
FROM (
  SELECT DISTINCT ON (client_id)
    client_id,
    tenant_id
  FROM engagements
  WHERE client_id IS NOT NULL
    AND tenant_id IS NOT NULL
  ORDER BY client_id, updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id DESC
) e
WHERE c.id = e.client_id
  AND c.tenant_id IS NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- Backfill tenant members and domains
-- ══════════════════════════════════════════════════════════════════════════════

INSERT INTO tenant_members (
  tenant_id,
  user_id,
  role,
  invited_by,
  joined_at
)
SELECT
  t.id,
  t.owner_user_id,
  'owner',
  t.owner_user_id,
  t.created_at
FROM tenants t
WHERE t.owner_user_id IS NOT NULL
ON CONFLICT (tenant_id, user_id) DO UPDATE
SET role = 'owner';

INSERT INTO tenant_members (
  tenant_id,
  user_id,
  role,
  invited_by,
  joined_at
)
SELECT
  t.id,
  wm.user_id,
  CASE wm.role
    WHEN 'owner' THEN 'owner'::tenant_member_role_enum
    WHEN 'editor' THEN 'editor'::tenant_member_role_enum
    ELSE 'viewer'::tenant_member_role_enum
  END,
  wm.invited_by,
  COALESCE(wm.created_at, now())
FROM workspace_members wm
JOIN tenants t
  ON t.legacy_workspace_owner_id = wm.workspace_owner_id
ON CONFLICT (tenant_id, user_id) DO UPDATE
SET
  role = EXCLUDED.role,
  invited_by = COALESCE(tenant_members.invited_by, EXCLUDED.invited_by);

INSERT INTO tenant_domains (
  tenant_id,
  hostname,
  kind,
  is_primary,
  ssl_status,
  verified_at,
  created_by
)
SELECT
  t.id,
  t.slug || '.coarray.com',
  'subdomain',
  true,
  'pending',
  now(),
  t.owner_user_id
FROM tenants t
WHERE NOT EXISTS (
  SELECT 1
  FROM tenant_domains td
  WHERE td.tenant_id = t.id
    AND td.is_primary
)
ON CONFLICT (hostname) DO NOTHING;

-- ══════════════════════════════════════════════════════════════════════════════
-- Seed fleets and attach existing engagements
-- ══════════════════════════════════════════════════════════════════════════════

INSERT INTO fleets (
  tenant_id,
  name,
  slug,
  category,
  status,
  is_system,
  sort_order,
  created_by
)
SELECT
  t.id,
  fleet_seed.name,
  fleet_seed.slug,
  fleet_seed.category,
  'active',
  true,
  fleet_seed.sort_order,
  t.owner_user_id
FROM tenants t
CROSS JOIN (
  VALUES
    ('Sales Fleet', 'sales', 'sales'::fleet_category_enum, 10),
    ('Onboarding Fleet', 'onboarding', 'onboarding'::fleet_category_enum, 20),
    ('Engagement Fleet', 'engagement', 'engagement'::fleet_category_enum, 30),
    ('Renewal Fleet', 'renewal', 'renewal'::fleet_category_enum, 40)
) AS fleet_seed(name, slug, category, sort_order)
ON CONFLICT (tenant_id, slug) DO NOTHING;

UPDATE engagements e
SET fleet_id = f.id
FROM fleets f
WHERE e.tenant_id = f.tenant_id
  AND f.slug = CASE
    WHEN e.phase IN ('proposal', 'negotiation') THEN 'sales'
    WHEN e.phase IN ('intake', 'qualification', 'signed') THEN 'onboarding'
    WHEN e.phase = 'delivery' THEN 'engagement'
    WHEN e.phase IN ('completed', 'archived') THEN 'renewal'
    ELSE 'onboarding'
  END
  AND e.fleet_id IS NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- Views updated with tenant scope
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE VIEW engagement_summary AS
SELECT
  e.id,
  e.slug,
  e.name,
  e.phase,
  e.value,
  e.currency,
  e.start_date,
  e.end_date,
  e.owner_id,
  e.created_at,
  e.updated_at,
  c.id AS client_id,
  c.name AS client_name,
  c.logo_url AS client_logo_url,
  (SELECT COUNT(*) FROM engagement_rooms er WHERE er.engagement_id = e.id) AS room_count,
  (SELECT COUNT(*) FROM engagement_participants ep WHERE ep.engagement_id = e.id) AS participant_count,
  (SELECT MAX(ee.created_at) FROM engagement_events ee WHERE ee.engagement_id = e.id) AS last_activity_at,
  e.source,
  e.tenant_id,
  e.fleet_id
FROM engagements e
LEFT JOIN clients c ON e.client_id = c.id;

CREATE OR REPLACE VIEW client_summary AS
SELECT
  c.id,
  c.name,
  c.slug,
  c.type,
  c.industry,
  c.logo_url,
  c.owner_id,
  c.created_at,
  (SELECT COUNT(*) FROM engagements e WHERE e.client_id = c.id) AS engagement_count,
  (SELECT COUNT(*) FROM engagements e WHERE e.client_id = c.id AND e.phase IN ('signed', 'delivery')) AS active_engagements,
  (SELECT MAX(e.updated_at) FROM engagements e WHERE e.client_id = c.id) AS last_engagement_date,
  (SELECT COALESCE(SUM(e.value), 0) FROM engagements e WHERE e.client_id = c.id AND e.phase = 'completed') AS total_value,
  c.tenant_id
FROM clients c;

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE fleets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_admins_select_access ON platform_admins;
CREATE POLICY platform_admins_select_access ON platform_admins
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS platform_admins_insert_bootstrap ON platform_admins;
CREATE POLICY platform_admins_insert_bootstrap ON platform_admins
  FOR INSERT WITH CHECK (
    public.is_platform_admin()
    OR (
      auth.uid() = user_id
      AND NOT public.has_any_platform_admin()
    )
  );

DROP POLICY IF EXISTS platform_admins_update_admin_only ON platform_admins;
CREATE POLICY platform_admins_update_admin_only ON platform_admins
  FOR UPDATE USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS platform_admins_delete_admin_only ON platform_admins;
CREATE POLICY platform_admins_delete_admin_only ON platform_admins
  FOR DELETE USING (public.is_platform_admin());

DROP POLICY IF EXISTS tenants_select_access ON tenants;
CREATE POLICY tenants_select_access ON tenants
  FOR SELECT USING (
    public.user_has_tenant_access(id)
  );

DROP POLICY IF EXISTS tenants_insert_platform_admin_only ON tenants;
CREATE POLICY tenants_insert_platform_admin_only ON tenants
  FOR INSERT WITH CHECK (
    public.is_platform_admin()
  );

DROP POLICY IF EXISTS tenants_update_owner_admin_or_platform ON tenants;
DROP POLICY IF EXISTS tenants_update_platform_admin_only ON tenants;
CREATE POLICY tenants_update_platform_admin_only ON tenants
  FOR UPDATE USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS tenants_delete_platform_admin_only ON tenants;
CREATE POLICY tenants_delete_platform_admin_only ON tenants
  FOR DELETE USING (
    public.is_platform_admin()
  );

DROP POLICY IF EXISTS tenant_domains_select_access ON tenant_domains;
CREATE POLICY tenant_domains_select_access ON tenant_domains
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS tenant_domains_insert_platform_admin_only ON tenant_domains;
CREATE POLICY tenant_domains_insert_platform_admin_only ON tenant_domains
  FOR INSERT WITH CHECK (
    public.is_platform_admin()
  );

DROP POLICY IF EXISTS tenant_domains_update_platform_admin_only ON tenant_domains;
CREATE POLICY tenant_domains_update_platform_admin_only ON tenant_domains
  FOR UPDATE USING (
    public.is_platform_admin()
  )
  WITH CHECK (
    public.is_platform_admin()
  );

DROP POLICY IF EXISTS tenant_domains_delete_platform_admin_only ON tenant_domains;
CREATE POLICY tenant_domains_delete_platform_admin_only ON tenant_domains
  FOR DELETE USING (
    public.is_platform_admin()
  );

DROP POLICY IF EXISTS tenant_members_select_access ON tenant_members;
CREATE POLICY tenant_members_select_access ON tenant_members
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS tenant_members_insert_owner_admin_or_platform ON tenant_members;
CREATE POLICY tenant_members_insert_owner_admin_or_platform ON tenant_members
  FOR INSERT WITH CHECK (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner'])
    OR (
      public.user_has_tenant_role(tenant_id, ARRAY['admin'])
      AND role IN ('editor', 'viewer')
    )
  );

DROP POLICY IF EXISTS tenant_members_update_owner_admin_or_platform ON tenant_members;
CREATE POLICY tenant_members_update_owner_admin_or_platform ON tenant_members
  FOR UPDATE USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner'])
    OR (
      public.user_has_tenant_role(tenant_id, ARRAY['admin'])
      AND role IN ('editor', 'viewer')
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner'])
    OR (
      public.user_has_tenant_role(tenant_id, ARRAY['admin'])
      AND role IN ('editor', 'viewer')
    )
  );

DROP POLICY IF EXISTS tenant_members_delete_owner_admin_or_platform ON tenant_members;
CREATE POLICY tenant_members_delete_owner_admin_or_platform ON tenant_members
  FOR DELETE USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner'])
    OR (
      public.user_has_tenant_role(tenant_id, ARRAY['admin'])
      AND role IN ('editor', 'viewer')
    )
  );

DROP POLICY IF EXISTS fleets_select_access ON fleets;
CREATE POLICY fleets_select_access ON fleets
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS fleets_insert_editor_or_above ON fleets;
CREATE POLICY fleets_insert_editor_or_above ON fleets
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS fleets_update_editor_or_above ON fleets;
CREATE POLICY fleets_update_editor_or_above ON fleets
  FOR UPDATE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS fleets_delete_owner_admin_or_platform ON fleets;
CREATE POLICY fleets_delete_owner_admin_or_platform ON fleets
  FOR DELETE USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
  );

-- ══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ══════════════════════════════════════════════════════════════════════════════

DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
CREATE TRIGGER update_tenants_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenant_domains_updated_at ON tenant_domains;
CREATE TRIGGER update_tenant_domains_updated_at
  BEFORE UPDATE ON tenant_domains
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenant_members_updated_at ON tenant_members;
CREATE TRIGGER update_tenant_members_updated_at
  BEFORE UPDATE ON tenant_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fleets_updated_at ON fleets;
CREATE TRIGGER update_fleets_updated_at
  BEFORE UPDATE ON fleets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
