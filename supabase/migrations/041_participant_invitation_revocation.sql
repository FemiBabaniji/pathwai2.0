ALTER TABLE public.participant_invitations
ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES auth.users(id);

CREATE INDEX IF NOT EXISTS participant_invitations_revoked_at_idx
  ON public.participant_invitations(revoked_at);
