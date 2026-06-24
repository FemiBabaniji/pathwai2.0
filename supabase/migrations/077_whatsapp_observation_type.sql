-- ============================================================================
-- 077: Allow WhatsApp observations in the live deal room
-- ============================================================================

ALTER TABLE public.raw_observations
  DROP CONSTRAINT IF EXISTS raw_observations_observation_type_check;

ALTER TABLE public.raw_observations
  ADD CONSTRAINT raw_observations_observation_type_check
  CHECK (observation_type IN (
    'meeting_transcript',
    'meeting_summary',
    'intake_form_submission',
    'portal_upload',
    'portal_interaction',
    'email_engagement',
    'workflow_event',
    'whatsapp_message'
  ));
