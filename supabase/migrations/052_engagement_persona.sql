-- Hospitality Brand persona routing.
-- Adds a nullable `persona` column to engagements so portals can be grouped
-- and rendered by customer category: corporate client, property owner, or investor.
-- Nullable + backward compatible; existing consultant engagements stay unaffected.

ALTER TABLE engagements
  ADD COLUMN IF NOT EXISTS persona TEXT;

DO $$ BEGIN
  ALTER TABLE engagements
    ADD CONSTRAINT engagements_persona_check
    CHECK (persona IS NULL OR persona IN ('corporate', 'owner', 'investor'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS engagements_persona_idx ON engagements(persona);
