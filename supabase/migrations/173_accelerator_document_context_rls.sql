-- ============================================================================
-- 173: Harden accelerator document context tables with RLS
-- ============================================================================
-- `accelerator_document_contexts` and its chunk table are shared by the
-- accelerator and immigration runtimes. Lock them behind tenant-scoped RLS so
-- authenticated clients cannot read or mutate rows outside their tenant.

ALTER TABLE public.accelerator_document_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_document_context_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_document_contexts_select_access
  ON public.accelerator_document_contexts;
CREATE POLICY accelerator_document_contexts_select_access
  ON public.accelerator_document_contexts
  FOR SELECT
  USING (
    (
      public.user_has_tenant_access(tenant_id)
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_contexts.portal_id
        AND portal.tenant_id = accelerator_document_contexts.tenant_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_contexts_insert_access
  ON public.accelerator_document_contexts;
CREATE POLICY accelerator_document_contexts_insert_access
  ON public.accelerator_document_contexts
  FOR INSERT
  WITH CHECK (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_contexts.portal_id
        AND portal.tenant_id = accelerator_document_contexts.tenant_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_contexts_update_access
  ON public.accelerator_document_contexts;
CREATE POLICY accelerator_document_contexts_update_access
  ON public.accelerator_document_contexts
  FOR UPDATE
  USING (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_contexts.portal_id
        AND portal.tenant_id = accelerator_document_contexts.tenant_id
    )
  )
  WITH CHECK (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_contexts.portal_id
        AND portal.tenant_id = accelerator_document_contexts.tenant_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_contexts_delete_access
  ON public.accelerator_document_contexts;
CREATE POLICY accelerator_document_contexts_delete_access
  ON public.accelerator_document_contexts
  FOR DELETE
  USING (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_contexts.portal_id
        AND portal.tenant_id = accelerator_document_contexts.tenant_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_context_chunks_select_access
  ON public.accelerator_document_context_chunks;
CREATE POLICY accelerator_document_context_chunks_select_access
  ON public.accelerator_document_context_chunks
  FOR SELECT
  USING (
    (
      public.user_has_tenant_access(tenant_id)
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.accelerator_document_contexts AS contexts
      WHERE contexts.id = accelerator_document_context_chunks.context_id
        AND contexts.tenant_id = accelerator_document_context_chunks.tenant_id
        AND contexts.portal_id = accelerator_document_context_chunks.portal_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_context_chunks_insert_access
  ON public.accelerator_document_context_chunks;
CREATE POLICY accelerator_document_context_chunks_insert_access
  ON public.accelerator_document_context_chunks
  FOR INSERT
  WITH CHECK (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.accelerator_document_contexts AS contexts
      WHERE contexts.id = accelerator_document_context_chunks.context_id
        AND contexts.tenant_id = accelerator_document_context_chunks.tenant_id
        AND contexts.portal_id = accelerator_document_context_chunks.portal_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_context_chunks_update_access
  ON public.accelerator_document_context_chunks;
CREATE POLICY accelerator_document_context_chunks_update_access
  ON public.accelerator_document_context_chunks
  FOR UPDATE
  USING (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.accelerator_document_contexts AS contexts
      WHERE contexts.id = accelerator_document_context_chunks.context_id
        AND contexts.tenant_id = accelerator_document_context_chunks.tenant_id
        AND contexts.portal_id = accelerator_document_context_chunks.portal_id
    )
  )
  WITH CHECK (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.accelerator_document_contexts AS contexts
      WHERE contexts.id = accelerator_document_context_chunks.context_id
        AND contexts.tenant_id = accelerator_document_context_chunks.tenant_id
        AND contexts.portal_id = accelerator_document_context_chunks.portal_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_context_chunks_delete_access
  ON public.accelerator_document_context_chunks;
CREATE POLICY accelerator_document_context_chunks_delete_access
  ON public.accelerator_document_context_chunks
  FOR DELETE
  USING (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.accelerator_document_contexts AS contexts
      WHERE contexts.id = accelerator_document_context_chunks.context_id
        AND contexts.tenant_id = accelerator_document_context_chunks.tenant_id
        AND contexts.portal_id = accelerator_document_context_chunks.portal_id
    )
  );
