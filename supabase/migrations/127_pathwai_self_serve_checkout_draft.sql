ALTER TABLE public.workspace_settings
  ADD COLUMN IF NOT EXISTS pathwai_checkout_draft JSONB;

CREATE INDEX IF NOT EXISTS workspace_settings_pathwai_checkout_session_idx
  ON public.workspace_settings ((pathwai_checkout_draft->>'checkoutSessionId'))
  WHERE pathwai_checkout_draft IS NOT NULL;
