-- ============================================================================
-- 135: Accelerator Ask copilot threads and messages
-- ============================================================================
-- Persists tenant-scoped Ask threads plus durable answer payloads so the
-- operator Ask surface can replay history, save useful questions, and export
-- grounded result sets.

CREATE TABLE IF NOT EXISTS public.accelerator_ask_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  latest_question_text TEXT,
  latest_intent_id TEXT,
  latest_status TEXT NOT NULL DEFAULT 'idle'
    CHECK (latest_status IN ('idle', 'supported', 'unsupported', 'warning')),
  latest_confidence_label TEXT
    CHECK (latest_confidence_label IS NULL OR latest_confidence_label IN ('high', 'medium', 'low')),
  latest_message_at TIMESTAMPTZ,
  message_count INTEGER NOT NULL DEFAULT 0
    CHECK (message_count >= 0),
  saved BOOLEAN NOT NULL DEFAULT false,
  export_count INTEGER NOT NULL DEFAULT 0
    CHECK (export_count >= 0),
  last_exported_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(title)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_ask_threads_tenant_latest_idx
  ON public.accelerator_ask_threads (tenant_id, latest_message_at DESC NULLS LAST, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_ask_threads_tenant_saved_idx
  ON public.accelerator_ask_threads (tenant_id, saved DESC, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_ask_threads_updated_at
  ON public.accelerator_ask_threads;
CREATE TRIGGER accelerator_ask_threads_updated_at
  BEFORE UPDATE ON public.accelerator_ask_threads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_ask_threads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_ask_threads_select_access
  ON public.accelerator_ask_threads;
CREATE POLICY accelerator_ask_threads_select_access
  ON public.accelerator_ask_threads
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_threads_insert_access
  ON public.accelerator_ask_threads;
CREATE POLICY accelerator_ask_threads_insert_access
  ON public.accelerator_ask_threads
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_threads_update_access
  ON public.accelerator_ask_threads;
CREATE POLICY accelerator_ask_threads_update_access
  ON public.accelerator_ask_threads
  FOR UPDATE
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_threads_delete_access
  ON public.accelerator_ask_threads;
CREATE POLICY accelerator_ask_threads_delete_access
  ON public.accelerator_ask_threads
  FOR DELETE
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

CREATE TABLE IF NOT EXISTS public.accelerator_ask_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  thread_id UUID NOT NULL REFERENCES public.accelerator_ask_threads(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  role TEXT NOT NULL
    CHECK (role IN ('user', 'assistant')),
  content_text TEXT NOT NULL DEFAULT '',
  question_text TEXT,
  resolved_intent_id TEXT,
  answer_status TEXT
    CHECK (answer_status IS NULL OR answer_status IN ('supported', 'unsupported', 'warning')),
  confidence_label TEXT
    CHECK (confidence_label IS NULL OR confidence_label IN ('high', 'medium', 'low')),
  confidence_score DOUBLE PRECISION,
  scope_summary TEXT,
  freshness_label TEXT,
  freshness_generated_at TIMESTAMPTZ,
  latency_ms INTEGER
    CHECK (latency_ms IS NULL OR latency_ms >= 0),
  answer_payload_json JSONB
    CHECK (answer_payload_json IS NULL OR jsonb_typeof(answer_payload_json) = 'object'),
  export_json JSONB
    CHECK (export_json IS NULL OR jsonb_typeof(export_json) = 'object'),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(content_text)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_ask_messages_thread_created_idx
  ON public.accelerator_ask_messages (thread_id, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS accelerator_ask_messages_tenant_intent_idx
  ON public.accelerator_ask_messages (tenant_id, resolved_intent_id, created_at DESC);

DROP TRIGGER IF EXISTS accelerator_ask_messages_updated_at
  ON public.accelerator_ask_messages;
CREATE TRIGGER accelerator_ask_messages_updated_at
  BEFORE UPDATE ON public.accelerator_ask_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_ask_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_ask_messages_select_access
  ON public.accelerator_ask_messages;
CREATE POLICY accelerator_ask_messages_select_access
  ON public.accelerator_ask_messages
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_messages_insert_access
  ON public.accelerator_ask_messages;
CREATE POLICY accelerator_ask_messages_insert_access
  ON public.accelerator_ask_messages
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_messages_update_access
  ON public.accelerator_ask_messages;
CREATE POLICY accelerator_ask_messages_update_access
  ON public.accelerator_ask_messages
  FOR UPDATE
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_ask_messages_delete_access
  ON public.accelerator_ask_messages;
CREATE POLICY accelerator_ask_messages_delete_access
  ON public.accelerator_ask_messages
  FOR DELETE
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );
