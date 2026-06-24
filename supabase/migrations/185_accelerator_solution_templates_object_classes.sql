-- Let Super Admin solution templates seed real portal blueprints, not only
-- client-portal drafts. Runtime still publishes through the root instantiation
-- primitive; this table now stores the starting portal kind/object class.

ALTER TABLE public.accelerator_solution_design_sessions
  DROP CONSTRAINT IF EXISTS accelerator_solution_design_sessions_solution_type_check;

ALTER TABLE public.accelerator_solution_design_sessions
  ADD CONSTRAINT accelerator_solution_design_sessions_solution_type_check
  CHECK (solution_type IN ('client_portal', 'member_portal', 'network_portal'));

ALTER TABLE public.accelerator_solution_design_sessions
  DROP CONSTRAINT IF EXISTS accelerator_solution_design_sessions_object_class_check;

ALTER TABLE public.accelerator_solution_design_sessions
  ADD CONSTRAINT accelerator_solution_design_sessions_object_class_check
  CHECK (object_class IN (
    'member',
    'honoree_member',
    'client',
    'company',
    'event',
    'speaker_profile',
    'nomination',
    'request',
    'document',
    'document_asset',
    'evidence',
    'sponsor_client'
  ));
