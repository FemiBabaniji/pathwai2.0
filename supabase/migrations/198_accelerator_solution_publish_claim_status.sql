-- Allow Super Admin signed publish to claim a draft before Temporal side effects.

ALTER TABLE public.accelerator_solution_design_sessions
  DROP CONSTRAINT IF EXISTS accelerator_solution_design_sessions_status_check;

ALTER TABLE public.accelerator_solution_design_sessions
  ADD CONSTRAINT accelerator_solution_design_sessions_status_check
  CHECK (status IN (
    'draft',
    'validated',
    'publishing',
    'published',
    'instantiated',
    'failed',
    'archived'
  ));
