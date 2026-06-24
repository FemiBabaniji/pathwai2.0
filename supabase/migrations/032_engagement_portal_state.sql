-- Persist dashboard portal editor state on engagements so it survives devices/sessions.

ALTER TABLE engagements
ADD COLUMN IF NOT EXISTS portal_state JSONB NOT NULL DEFAULT '{}'::jsonb;
