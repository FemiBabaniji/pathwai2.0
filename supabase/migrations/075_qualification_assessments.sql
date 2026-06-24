-- ============================================================================
-- 075: Qualification assessments
-- ============================================================================
-- Per-domain qualification decisions and AI proposals that feed lifecycle
-- projection and customer/control-room rendering.

CREATE TABLE IF NOT EXISTS public.qualification_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  decision TEXT NOT NULL,
  rationale TEXT,
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(evidence_refs) = 'array'),
  source TEXT NOT NULL DEFAULT 'operator'
    CHECK (source IN ('operator', 'ai', 'system')),
  source_metadata JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(source_metadata) = 'object'),
  status TEXT NOT NULL DEFAULT 'applied'
    CHECK (status IN ('proposed', 'applied', 'rejected')),
  decided_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  override_of UUID REFERENCES public.qualification_assessments(id) ON DELETE SET NULL,
  superseded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(domain)) > 0),
  CHECK (length(trim(decision)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS qualification_current_per_domain_idx
  ON public.qualification_assessments (lifecycle_record_id, domain)
  WHERE superseded_at IS NULL AND status = 'applied';

CREATE INDEX IF NOT EXISTS qualification_record_domain_created_idx
  ON public.qualification_assessments (lifecycle_record_id, domain, created_at DESC);

CREATE INDEX IF NOT EXISTS qualification_proposed_queue_idx
  ON public.qualification_assessments (tenant_id, status, created_at DESC)
  WHERE status = 'proposed';

ALTER TABLE public.qualification_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS qualification_assessments_select_access ON public.qualification_assessments;
CREATE POLICY qualification_assessments_select_access ON public.qualification_assessments
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.lifecycle_records lr
      WHERE lr.id = lifecycle_record_id
        AND (
          public.user_can_access_live_deal_room(lr.tenant_id, lr.engagement_id)
          OR public.is_platform_admin()
        )
    )
  );

DROP POLICY IF EXISTS qualification_assessments_insert_access ON public.qualification_assessments;
CREATE POLICY qualification_assessments_insert_access ON public.qualification_assessments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.lifecycle_records lr
      WHERE lr.id = lifecycle_record_id
        AND (
          public.user_can_manage_live_deal_room(lr.tenant_id, lr.engagement_id)
          OR public.is_platform_admin()
        )
    )
  );

DROP POLICY IF EXISTS qualification_assessments_update_access ON public.qualification_assessments;
CREATE POLICY qualification_assessments_update_access ON public.qualification_assessments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.lifecycle_records lr
      WHERE lr.id = lifecycle_record_id
        AND (
          public.user_can_manage_live_deal_room(lr.tenant_id, lr.engagement_id)
          OR public.is_platform_admin()
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.lifecycle_records lr
      WHERE lr.id = lifecycle_record_id
        AND (
          public.user_can_manage_live_deal_room(lr.tenant_id, lr.engagement_id)
          OR public.is_platform_admin()
        )
    )
  );
