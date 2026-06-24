-- Repair source linkage columns required by failed primitive projection records.

ALTER TABLE public.accelerator_projection_statuses
  ADD COLUMN IF NOT EXISTS source_primitive_run_id UUID REFERENCES public.accelerator_primitive_runs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_workflow_run_id UUID REFERENCES public.accelerator_workflow_runs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_error TEXT;

CREATE INDEX IF NOT EXISTS accelerator_projection_statuses_source_idx
  ON public.accelerator_projection_statuses (source_primitive_run_id)
  WHERE source_primitive_run_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';
