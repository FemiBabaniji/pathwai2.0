ALTER TABLE workspace_settings
ADD COLUMN IF NOT EXISTS onboarding_started BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS onboarding_step INTEGER NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS onboarding_completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb;
