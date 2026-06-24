-- Remove the legacy 5-argument overload so PostgREST resolves
-- insert_engagement_event against the automation-aware signature.
DROP FUNCTION IF EXISTS public.insert_engagement_event(UUID, TEXT, JSONB, UUID, TEXT);
