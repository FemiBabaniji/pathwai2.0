CREATE TABLE IF NOT EXISTS public.immigration_browser_extension_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  connected_output_id UUID NOT NULL REFERENCES public.immigration_form_render_outputs(id) ON DELETE RESTRICT,
  pairing_code_hash TEXT,
  pairing_expires_at TIMESTAMPTZ,
  session_token_hash TEXT,
  session_expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  paired_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  paired_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT immigration_browser_extension_sessions_metadata_object
    CHECK (jsonb_typeof(metadata) = 'object'),
  CONSTRAINT immigration_browser_extension_sessions_pairing_or_session
    CHECK (pairing_code_hash IS NOT NULL OR session_token_hash IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_browser_extension_sessions_active_matter_idx
  ON public.immigration_browser_extension_sessions (matter_id)
  WHERE revoked_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS immigration_browser_extension_sessions_pairing_hash_idx
  ON public.immigration_browser_extension_sessions (pairing_code_hash)
  WHERE pairing_code_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS immigration_browser_extension_sessions_token_hash_idx
  ON public.immigration_browser_extension_sessions (session_token_hash)
  WHERE session_token_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS immigration_browser_extension_sessions_portal_idx
  ON public.immigration_browser_extension_sessions (portal_id, created_at DESC);

ALTER TABLE public.immigration_browser_extension_sessions ENABLE ROW LEVEL SECURITY;
