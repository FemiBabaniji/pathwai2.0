CREATE TABLE IF NOT EXISTS operation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_type TEXT NOT NULL
    CHECK (operation_type IN ('sync_integrations', 'process_jobs', 'check_health')),
  status TEXT NOT NULL
    CHECK (status IN ('succeeded', 'failed')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_operation_runs_type_created_at
  ON operation_runs(operation_type, created_at DESC);
