-- Fix recursive RLS policies for engagements and related tables.
-- The original policies referenced engagements <-> engagement_participants
-- from each other, which causes "infinite recursion detected in policy".

CREATE OR REPLACE FUNCTION public.user_has_engagement_access(target_engagement_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.engagements e
    WHERE e.id = target_engagement_id
      AND e.owner_id = auth.uid()
  ) OR EXISTS (
    SELECT 1
    FROM public.engagement_participants ep
    WHERE ep.engagement_id = target_engagement_id
      AND ep.user_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.user_has_engagement_access(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_has_engagement_access(UUID) TO authenticated;

DROP POLICY IF EXISTS engagements_access ON public.engagements;
CREATE POLICY engagements_access ON public.engagements
  FOR ALL USING (
    owner_id = auth.uid() OR public.user_has_engagement_access(id)
  );

DROP POLICY IF EXISTS engagement_participants_access ON public.engagement_participants;
CREATE POLICY engagement_participants_access ON public.engagement_participants
  FOR ALL USING (
    public.user_has_engagement_access(engagement_id)
  );

DROP POLICY IF EXISTS engagement_rooms_access ON public.engagement_rooms;
CREATE POLICY engagement_rooms_access ON public.engagement_rooms
  FOR ALL USING (
    public.user_has_engagement_access(engagement_id)
  );

DROP POLICY IF EXISTS engagement_events_access ON public.engagement_events;
CREATE POLICY engagement_events_access ON public.engagement_events
  FOR ALL USING (
    public.user_has_engagement_access(engagement_id)
  );

DROP POLICY IF EXISTS engagement_phase_transitions_access ON public.engagement_phase_transitions;
CREATE POLICY engagement_phase_transitions_access ON public.engagement_phase_transitions
  FOR ALL USING (
    public.user_has_engagement_access(engagement_id)
  );

DROP POLICY IF EXISTS participant_invitations_access ON public.participant_invitations;
CREATE POLICY participant_invitations_access ON public.participant_invitations
  FOR ALL USING (
    public.user_has_engagement_access(engagement_id) OR email = auth.email()
  );

