-- ============================================================================
-- 119: Accelerator tenant mentors and founder assignments
-- ============================================================================
-- Adds a tenant-scoped mentor registry plus explicit founder assignment rows so
-- accelerator operators can manage mentors without relying on stub data.

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_mentors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  headline TEXT,
  email TEXT,
  linkedin_url TEXT,
  industries TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  expertise TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  strengths TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  topics TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  compatible_stages TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  availability TEXT NOT NULL DEFAULT 'available'
    CHECK (availability IN ('available', 'limited', 'paused')),
  capacity INTEGER
    CHECK (capacity IS NULL OR capacity >= 0),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(name)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_mentors_tenant_updated_idx
  ON public.accelerator_tenant_mentors (tenant_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_tenant_mentors_tenant_availability_idx
  ON public.accelerator_tenant_mentors (tenant_id, availability, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_mentors_updated_at
  ON public.accelerator_tenant_mentors;
CREATE TRIGGER accelerator_tenant_mentors_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_mentors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_mentors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_mentors_select_access
  ON public.accelerator_tenant_mentors;
CREATE POLICY accelerator_tenant_mentors_select_access
  ON public.accelerator_tenant_mentors
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentors_insert_access
  ON public.accelerator_tenant_mentors;
CREATE POLICY accelerator_tenant_mentors_insert_access
  ON public.accelerator_tenant_mentors
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentors_update_access
  ON public.accelerator_tenant_mentors;
CREATE POLICY accelerator_tenant_mentors_update_access
  ON public.accelerator_tenant_mentors
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentors_delete_access
  ON public.accelerator_tenant_mentors;
CREATE POLICY accelerator_tenant_mentors_delete_access
  ON public.accelerator_tenant_mentors
  FOR DELETE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_mentor_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES public.accelerator_tenant_mentors(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  notes TEXT,
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (tenant_id, mentor_id, portal_id)
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_mentor_assignments_tenant_portal_idx
  ON public.accelerator_tenant_mentor_assignments (tenant_id, portal_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_tenant_mentor_assignments_tenant_mentor_idx
  ON public.accelerator_tenant_mentor_assignments (tenant_id, mentor_id, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_mentor_assignments_updated_at
  ON public.accelerator_tenant_mentor_assignments;
CREATE TRIGGER accelerator_tenant_mentor_assignments_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_mentor_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_mentor_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_mentor_assignments_select_access
  ON public.accelerator_tenant_mentor_assignments;
CREATE POLICY accelerator_tenant_mentor_assignments_select_access
  ON public.accelerator_tenant_mentor_assignments
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentor_assignments_insert_access
  ON public.accelerator_tenant_mentor_assignments;
CREATE POLICY accelerator_tenant_mentor_assignments_insert_access
  ON public.accelerator_tenant_mentor_assignments
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentor_assignments_update_access
  ON public.accelerator_tenant_mentor_assignments;
CREATE POLICY accelerator_tenant_mentor_assignments_update_access
  ON public.accelerator_tenant_mentor_assignments
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_mentor_assignments_delete_access
  ON public.accelerator_tenant_mentor_assignments;
CREATE POLICY accelerator_tenant_mentor_assignments_delete_access
  ON public.accelerator_tenant_mentor_assignments
  FOR DELETE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
