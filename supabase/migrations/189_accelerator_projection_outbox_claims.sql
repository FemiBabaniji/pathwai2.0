ALTER TABLE public.accelerator_projection_outbox
  ADD COLUMN IF NOT EXISTS claimed_by_workflow_id TEXT,
  ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS accelerator_projection_outbox_claim_idx
  ON public.accelerator_projection_outbox (
    tenant_id,
    portal_id,
    release_id,
    status,
    claimed_by_workflow_id,
    source_event_id,
    object_id
  );
