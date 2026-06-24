ALTER TABLE public.immigration_form_render_outputs
  ADD COLUMN IF NOT EXISTS content_sha256 TEXT;

CREATE INDEX IF NOT EXISTS immigration_form_render_outputs_sha_idx
  ON public.immigration_form_render_outputs (content_sha256)
  WHERE content_sha256 IS NOT NULL;
