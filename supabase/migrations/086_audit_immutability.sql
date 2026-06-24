-- ============================================================================
-- 083: Audit immutability
-- ============================================================================
-- Adds:
-- - audit_admin break-glass role
-- - append-only enforcement + cryptographic chain columns for audit tables
-- - archive cursor/batch tables for immutable exports
-- - verification and break-glass alert stores

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'audit_admin'
  ) THEN
    CREATE ROLE audit_admin NOLOGIN NOINHERIT;
  END IF;
END;
$$;

GRANT audit_admin TO postgres;
COMMENT ON ROLE audit_admin IS
  'Break-glass-only role for manual maintenance of append-only audit tables.';

GRANT USAGE ON SCHEMA public TO audit_admin;

CREATE TABLE IF NOT EXISTS public.audit_chain_scopes (
  chain_scope TEXT PRIMARY KEY,
  table_schema TEXT NOT NULL DEFAULT 'public',
  table_name TEXT NOT NULL,
  id_column TEXT NOT NULL DEFAULT 'id',
  created_at_column TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (chain_scope = table_schema || '.' || table_name),
  CHECK (length(trim(table_name)) > 0),
  CHECK (length(trim(id_column)) > 0),
  CHECK (length(trim(created_at_column)) > 0)
);

CREATE TABLE IF NOT EXISTS public.audit_chain_heads (
  chain_scope TEXT PRIMARY KEY
    REFERENCES public.audit_chain_scopes(chain_scope)
    ON DELETE CASCADE,
  latest_position BIGINT NOT NULL DEFAULT 0
    CHECK (latest_position >= 0),
  latest_hash TEXT,
  latest_row_id UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (latest_position = 0 AND latest_hash IS NULL AND latest_row_id IS NULL)
    OR (latest_position > 0 AND latest_hash IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.audit_archive_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_scope TEXT NOT NULL
    REFERENCES public.audit_chain_scopes(chain_scope)
    ON DELETE CASCADE,
  bucket_name TEXT NOT NULL,
  object_key TEXT NOT NULL,
  object_version_id TEXT,
  row_count INTEGER NOT NULL CHECK (row_count > 0),
  chain_position_start BIGINT NOT NULL CHECK (chain_position_start > 0),
  chain_position_end BIGINT NOT NULL CHECK (chain_position_end >= chain_position_start),
  payload_sha256 TEXT NOT NULL,
  first_created_at TIMESTAMPTZ,
  last_created_at TIMESTAMPTZ,
  retain_until TIMESTAMPTZ NOT NULL,
  uploaded_by TEXT NOT NULL DEFAULT current_user,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  UNIQUE (chain_scope, chain_position_start, chain_position_end),
  UNIQUE (bucket_name, object_key)
);

CREATE INDEX IF NOT EXISTS audit_archive_batches_scope_uploaded_idx
  ON public.audit_archive_batches (chain_scope, uploaded_at DESC);

CREATE INDEX IF NOT EXISTS audit_archive_batches_scope_position_idx
  ON public.audit_archive_batches (chain_scope, chain_position_end DESC);

CREATE TABLE IF NOT EXISTS public.audit_archive_cursors (
  chain_scope TEXT PRIMARY KEY
    REFERENCES public.audit_chain_scopes(chain_scope)
    ON DELETE CASCADE,
  archived_through_position BIGINT NOT NULL DEFAULT 0
    CHECK (archived_through_position >= 0),
  archived_through_hash TEXT,
  last_batch_id UUID
    REFERENCES public.audit_archive_batches(id)
    ON DELETE SET NULL,
  archived_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (archived_through_position = 0 AND archived_through_hash IS NULL)
    OR (archived_through_position > 0 AND archived_through_hash IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.audit_verification_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_scope TEXT NOT NULL
    REFERENCES public.audit_chain_scopes(chain_scope)
    ON DELETE CASCADE,
  alert_type TEXT NOT NULL
    CHECK (
      alert_type IN (
        'position_gap',
        'previous_hash_mismatch',
        'row_hash_mismatch',
        'archive_payload_mismatch',
        'archive_object_missing'
      )
    ),
  row_id UUID,
  chain_position BIGINT,
  archive_batch_id UUID
    REFERENCES public.audit_archive_batches(id)
    ON DELETE SET NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(details_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_verification_alerts_scope_created_idx
  ON public.audit_verification_alerts (chain_scope, created_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_break_glass_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_scope TEXT NOT NULL
    REFERENCES public.audit_chain_scopes(chain_scope)
    ON DELETE CASCADE,
  table_name TEXT NOT NULL,
  row_id UUID,
  action TEXT NOT NULL CHECK (action IN ('UPDATE', 'DELETE')),
  actor_role TEXT NOT NULL,
  session_role TEXT NOT NULL,
  reason TEXT,
  previous_row_json JSONB,
  next_row_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_break_glass_events_scope_created_idx
  ON public.audit_break_glass_events (chain_scope, created_at DESC);

REVOKE ALL ON TABLE
  public.audit_chain_scopes,
  public.audit_chain_heads,
  public.audit_archive_batches,
  public.audit_archive_cursors,
  public.audit_verification_alerts,
  public.audit_break_glass_events
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.audit_chain_scopes,
  public.audit_chain_heads,
  public.audit_archive_batches,
  public.audit_archive_cursors,
  public.audit_verification_alerts,
  public.audit_break_glass_events
TO audit_admin;

GRANT INSERT ON TABLE public.audit_break_glass_events TO audit_admin;
GRANT SELECT ON TABLE public.audit_chain_scopes, public.audit_chain_heads TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE
  public.audit_archive_batches,
  public.audit_archive_cursors,
  public.audit_verification_alerts
TO service_role;

INSERT INTO public.audit_chain_scopes (
  chain_scope,
  table_name,
  created_at_column
)
VALUES
  ('public.lifecycle_events', 'lifecycle_events', 'created_at'),
  ('public.fleet_override_history', 'fleet_override_history', 'recorded_at'),
  ('public.fleet_override_audit_events', 'fleet_override_audit_events', 'created_at'),
  ('public.engagement_phase_transitions', 'engagement_phase_transitions', 'created_at'),
  ('public.stage_transitions', 'stage_transitions', 'created_at'),
  ('public.engagement_block_versions', 'engagement_block_versions', 'changed_at')
ON CONFLICT (chain_scope) DO UPDATE
SET
  table_schema = EXCLUDED.table_schema,
  table_name = EXCLUDED.table_name,
  id_column = EXCLUDED.id_column,
  created_at_column = EXCLUDED.created_at_column,
  active = true;

CREATE OR REPLACE FUNCTION public.compute_audit_hash(
  p_chain_scope TEXT,
  p_row_id UUID,
  p_chain_position BIGINT,
  p_created_at TIMESTAMPTZ,
  p_previous_hash TEXT,
  p_payload JSONB
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT encode(
    extensions.digest(
      convert_to(
        jsonb_build_object(
          'createdAt',
          to_char(timezone('UTC', p_created_at), 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
          'id',
          p_row_id::text,
          'payload',
          COALESCE(p_payload, '{}'::jsonb),
          'position',
          p_chain_position,
          'previousHash',
          COALESCE(p_previous_hash, repeat('0', 64)),
          'scope',
          p_chain_scope
        )::text,
        'UTF8'
      ),
      'sha256'
    ),
    'hex'
  );
$$;

CREATE OR REPLACE FUNCTION public.apply_audit_chain_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_scope TEXT := TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME;
  v_head public.audit_chain_heads%ROWTYPE;
  v_created_at_column TEXT;
  v_row_id UUID;
  v_created_at TIMESTAMPTZ;
  v_payload JSONB;
BEGIN
  IF NEW.audit_chain_position IS NOT NULL
    OR NEW.audit_prev_hash IS NOT NULL
    OR NEW.audit_hash IS NOT NULL THEN
    RAISE EXCEPTION 'Audit chain columns are managed by the database';
  END IF;

  SELECT created_at_column
  INTO v_created_at_column
  FROM public.audit_chain_scopes
  WHERE chain_scope = v_scope
    AND active = true;

  IF v_created_at_column IS NULL THEN
    RAISE EXCEPTION 'Audit chain scope % is not registered', v_scope;
  END IF;

  v_row_id := NEW.id;

  IF v_row_id IS NULL THEN
    RAISE EXCEPTION 'Audit row id is required for %', v_scope;
  END IF;

  EXECUTE format('SELECT ($1).%I::timestamptz', v_created_at_column)
  INTO v_created_at
  USING NEW;

  IF v_created_at IS NULL THEN
    v_created_at := now();
  END IF;

  INSERT INTO public.audit_chain_heads (chain_scope)
  VALUES (v_scope)
  ON CONFLICT (chain_scope) DO NOTHING;

  SELECT *
  INTO v_head
  FROM public.audit_chain_heads
  WHERE chain_scope = v_scope
  FOR UPDATE;

  NEW.audit_chain_position := COALESCE(v_head.latest_position, 0) + 1;
  NEW.audit_prev_hash := COALESCE(v_head.latest_hash, repeat('0', 64));
  v_payload := to_jsonb(NEW) - ARRAY['audit_chain_position', 'audit_prev_hash', 'audit_hash'];
  NEW.audit_hash := public.compute_audit_hash(
    v_scope,
    v_row_id,
    NEW.audit_chain_position,
    v_created_at,
    NEW.audit_prev_hash,
    v_payload
  );

  UPDATE public.audit_chain_heads
  SET
    latest_position = NEW.audit_chain_position,
    latest_hash = NEW.audit_hash,
    latest_row_id = v_row_id,
    updated_at = now()
  WHERE chain_scope = v_scope;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_audit_append_only()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_scope TEXT := TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME;
  v_row_id UUID := COALESCE(OLD.id, NEW.id);
BEGIN
  IF current_user <> 'audit_admin' THEN
    RAISE EXCEPTION
      'Table %.% is append-only. Use SET ROLE audit_admin for approved break-glass maintenance only.',
      TG_TABLE_SCHEMA,
      TG_TABLE_NAME;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.audit_chain_position := OLD.audit_chain_position;
    NEW.audit_prev_hash := OLD.audit_prev_hash;
    NEW.audit_hash := OLD.audit_hash;
  END IF;

  INSERT INTO public.audit_break_glass_events (
    chain_scope,
    table_name,
    row_id,
    action,
    actor_role,
    session_role,
    reason,
    previous_row_json,
    next_row_json
  )
  VALUES (
    v_scope,
    TG_TABLE_NAME,
    v_row_id,
    TG_OP,
    current_user,
    session_user,
    current_setting('audit.break_glass_reason', true),
    to_jsonb(OLD),
    CASE
      WHEN TG_OP = 'UPDATE' THEN to_jsonb(NEW)
      ELSE NULL
    END
  );

  IF TG_OP = 'UPDATE' THEN
    RETURN NEW;
  END IF;

  RETURN OLD;
END;
$$;

CREATE OR REPLACE FUNCTION public.backfill_audit_chain_scope(
  p_chain_scope TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_config public.audit_chain_scopes%ROWTYPE;
  v_row RECORD;
  v_position BIGINT := 0;
  v_prev_hash TEXT := repeat('0', 64);
  v_row_hash TEXT;
  v_last_row_id UUID;
BEGIN
  SELECT *
  INTO v_config
  FROM public.audit_chain_scopes
  WHERE chain_scope = p_chain_scope
    AND active = true;

  IF v_config.chain_scope IS NULL THEN
    RAISE EXCEPTION 'Unknown audit chain scope %', p_chain_scope;
  END IF;

  EXECUTE format(
    'UPDATE %I.%I
        SET audit_chain_position = NULL,
            audit_prev_hash = NULL,
            audit_hash = NULL',
    v_config.table_schema,
    v_config.table_name
  );

  FOR v_row IN EXECUTE format(
    'SELECT %1$I::uuid AS row_id,
            %2$I AS occurred_at,
            to_jsonb(t) - ARRAY[''audit_chain_position'', ''audit_prev_hash'', ''audit_hash''] AS row_json
       FROM %3$I.%4$I t
      ORDER BY %2$I ASC, %1$I ASC',
    v_config.id_column,
    v_config.created_at_column,
    v_config.table_schema,
    v_config.table_name
  )
  LOOP
    v_position := v_position + 1;
    v_row_hash := public.compute_audit_hash(
      p_chain_scope,
      v_row.row_id,
      v_position,
      v_row.occurred_at,
      v_prev_hash,
      v_row.row_json
    );

    EXECUTE format(
      'UPDATE %I.%I
          SET audit_chain_position = $1,
              audit_prev_hash = $2,
              audit_hash = $3
        WHERE %I = $4',
      v_config.table_schema,
      v_config.table_name,
      v_config.id_column
    )
    USING v_position, v_prev_hash, v_row_hash, v_row.row_id;

    v_prev_hash := v_row_hash;
    v_last_row_id := v_row.row_id;
  END LOOP;

  INSERT INTO public.audit_chain_heads (
    chain_scope,
    latest_position,
    latest_hash,
    latest_row_id,
    updated_at
  )
  VALUES (
    p_chain_scope,
    v_position,
    CASE WHEN v_position = 0 THEN NULL ELSE v_prev_hash END,
    CASE WHEN v_position = 0 THEN NULL ELSE v_last_row_id END,
    now()
  )
  ON CONFLICT (chain_scope) DO UPDATE
  SET
    latest_position = EXCLUDED.latest_position,
    latest_hash = EXCLUDED.latest_hash,
    latest_row_id = EXCLUDED.latest_row_id,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.audit_archive_cursors (chain_scope)
  VALUES (p_chain_scope)
  ON CONFLICT (chain_scope) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.audit_load_chain_rows(
  p_chain_scope TEXT,
  p_after_position BIGINT DEFAULT 0,
  p_limit INTEGER DEFAULT 1000
)
RETURNS TABLE (
  row_id UUID,
  occurred_at TIMESTAMPTZ,
  chain_position BIGINT,
  previous_hash TEXT,
  row_hash TEXT,
  row_json JSONB
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_config public.audit_chain_scopes%ROWTYPE;
BEGIN
  SELECT *
  INTO v_config
  FROM public.audit_chain_scopes
  WHERE chain_scope = p_chain_scope
    AND active = true;

  IF v_config.chain_scope IS NULL THEN
    RAISE EXCEPTION 'Unknown audit chain scope %', p_chain_scope;
  END IF;

  RETURN QUERY EXECUTE format(
    'SELECT %1$I::uuid AS row_id,
            %2$I AS occurred_at,
            audit_chain_position AS chain_position,
            audit_prev_hash AS previous_hash,
            audit_hash AS row_hash,
            to_jsonb(t) - ARRAY[''audit_chain_position'', ''audit_prev_hash'', ''audit_hash''] AS row_json
       FROM %3$I.%4$I t
      WHERE audit_chain_position > $1
      ORDER BY audit_chain_position ASC
      LIMIT $2',
    v_config.id_column,
    v_config.created_at_column,
    v_config.table_schema,
    v_config.table_name
  )
  USING GREATEST(COALESCE(p_after_position, 0), 0), GREATEST(COALESCE(p_limit, 1000), 1);
END;
$$;

CREATE OR REPLACE FUNCTION public.audit_verify_chain_scope(
  p_chain_scope TEXT
)
RETURNS TABLE (
  row_id UUID,
  chain_position BIGINT,
  mismatch_reason TEXT,
  stored_hash TEXT,
  expected_hash TEXT,
  stored_previous_hash TEXT,
  expected_previous_hash TEXT
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_config public.audit_chain_scopes%ROWTYPE;
BEGIN
  SELECT *
  INTO v_config
  FROM public.audit_chain_scopes
  WHERE chain_scope = p_chain_scope
    AND active = true;

  IF v_config.chain_scope IS NULL THEN
    RAISE EXCEPTION 'Unknown audit chain scope %', p_chain_scope;
  END IF;

  RETURN QUERY EXECUTE format(
    $sql$
      WITH ordered AS (
        SELECT
          t.%1$I::uuid AS row_id,
          t.%2$I AS occurred_at,
          t.audit_chain_position,
          t.audit_prev_hash,
          t.audit_hash,
          to_jsonb(t) - ARRAY['audit_chain_position', 'audit_prev_hash', 'audit_hash'] AS row_json
        FROM %3$I.%4$I t
        ORDER BY t.audit_chain_position ASC
      ),
      checks AS (
        SELECT
          row_id,
          occurred_at,
          audit_chain_position,
          audit_prev_hash,
          audit_hash,
          row_json,
          public.compute_audit_hash(
            %5$L,
            row_id,
            audit_chain_position,
            occurred_at,
            audit_prev_hash,
            row_json
          ) AS expected_hash,
          COALESCE(LAG(audit_hash) OVER (ORDER BY audit_chain_position ASC), repeat('0', 64)) AS expected_previous_hash,
          COALESCE(LAG(audit_chain_position) OVER (ORDER BY audit_chain_position ASC), 0) + 1 AS expected_position
        FROM ordered
      )
      SELECT
        row_id,
        audit_chain_position AS chain_position,
        CASE
          WHEN audit_chain_position IS DISTINCT FROM expected_position THEN 'position_gap'
          WHEN audit_prev_hash IS DISTINCT FROM expected_previous_hash THEN 'previous_hash_mismatch'
          WHEN audit_hash IS DISTINCT FROM expected_hash THEN 'row_hash_mismatch'
          ELSE 'unknown'
        END AS mismatch_reason,
        audit_hash AS stored_hash,
        expected_hash,
        audit_prev_hash AS stored_previous_hash,
        expected_previous_hash
      FROM checks
      WHERE audit_chain_position IS DISTINCT FROM expected_position
         OR audit_prev_hash IS DISTINCT FROM expected_previous_hash
         OR audit_hash IS DISTINCT FROM expected_hash
    $sql$,
    v_config.id_column,
    v_config.created_at_column,
    v_config.table_schema,
    v_config.table_name,
    p_chain_scope
  );
END;
$$;

REVOKE ALL ON FUNCTION public.compute_audit_hash(TEXT, UUID, BIGINT, TIMESTAMPTZ, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_audit_chain_columns() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_audit_append_only() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.backfill_audit_chain_scope(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.audit_load_chain_rows(TEXT, BIGINT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.audit_verify_chain_scope(TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.audit_load_chain_rows(TEXT, BIGINT, INTEGER) TO service_role, audit_admin;
GRANT EXECUTE ON FUNCTION public.audit_verify_chain_scope(TEXT) TO service_role, audit_admin;
GRANT EXECUTE ON FUNCTION public.compute_audit_hash(TEXT, UUID, BIGINT, TIMESTAMPTZ, TEXT, JSONB) TO service_role, audit_admin;
GRANT EXECUTE ON FUNCTION public.apply_audit_chain_columns() TO service_role, audit_admin;
GRANT EXECUTE ON FUNCTION public.enforce_audit_append_only() TO audit_admin;
GRANT EXECUTE ON FUNCTION public.backfill_audit_chain_scope(TEXT) TO service_role, audit_admin;

ALTER TABLE public.lifecycle_events
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

ALTER TABLE public.fleet_override_history
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

ALTER TABLE public.fleet_override_audit_events
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

ALTER TABLE public.engagement_phase_transitions
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

ALTER TABLE public.stage_transitions
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

ALTER TABLE public.engagement_block_versions
  ADD COLUMN IF NOT EXISTS audit_chain_position BIGINT,
  ADD COLUMN IF NOT EXISTS audit_prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS audit_hash TEXT;

SELECT public.backfill_audit_chain_scope('public.lifecycle_events');
SELECT public.backfill_audit_chain_scope('public.fleet_override_history');
SELECT public.backfill_audit_chain_scope('public.fleet_override_audit_events');
SELECT public.backfill_audit_chain_scope('public.engagement_phase_transitions');
SELECT public.backfill_audit_chain_scope('public.stage_transitions');
SELECT public.backfill_audit_chain_scope('public.engagement_block_versions');

ALTER TABLE public.lifecycle_events
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.fleet_override_history
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.fleet_override_audit_events
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.engagement_phase_transitions
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.stage_transitions
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.engagement_block_versions
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS lifecycle_events_audit_chain_position_idx
  ON public.lifecycle_events (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS fleet_override_history_audit_chain_position_idx
  ON public.fleet_override_history (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS fleet_override_audit_events_audit_chain_position_idx
  ON public.fleet_override_audit_events (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS engagement_phase_transitions_audit_chain_position_idx
  ON public.engagement_phase_transitions (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS stage_transitions_audit_chain_position_idx
  ON public.stage_transitions (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS engagement_block_versions_audit_chain_position_idx
  ON public.engagement_block_versions (audit_chain_position);

DROP TRIGGER IF EXISTS apply_lifecycle_events_audit_chain ON public.lifecycle_events;
CREATE TRIGGER apply_lifecycle_events_audit_chain
  BEFORE INSERT ON public.lifecycle_events
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_fleet_override_history_audit_chain ON public.fleet_override_history;
CREATE TRIGGER apply_fleet_override_history_audit_chain
  BEFORE INSERT ON public.fleet_override_history
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_fleet_override_audit_events_audit_chain ON public.fleet_override_audit_events;
CREATE TRIGGER apply_fleet_override_audit_events_audit_chain
  BEFORE INSERT ON public.fleet_override_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_engagement_phase_transitions_audit_chain ON public.engagement_phase_transitions;
CREATE TRIGGER apply_engagement_phase_transitions_audit_chain
  BEFORE INSERT ON public.engagement_phase_transitions
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_stage_transitions_audit_chain ON public.stage_transitions;
CREATE TRIGGER apply_stage_transitions_audit_chain
  BEFORE INSERT ON public.stage_transitions
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_engagement_block_versions_audit_chain ON public.engagement_block_versions;
CREATE TRIGGER apply_engagement_block_versions_audit_chain
  BEFORE INSERT ON public.engagement_block_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS aa_lifecycle_events_append_only ON public.lifecycle_events;
CREATE TRIGGER aa_lifecycle_events_append_only
  BEFORE UPDATE OR DELETE ON public.lifecycle_events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_fleet_override_history_append_only ON public.fleet_override_history;
CREATE TRIGGER aa_fleet_override_history_append_only
  BEFORE UPDATE OR DELETE ON public.fleet_override_history
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_fleet_override_audit_events_append_only ON public.fleet_override_audit_events;
CREATE TRIGGER aa_fleet_override_audit_events_append_only
  BEFORE UPDATE OR DELETE ON public.fleet_override_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_engagement_phase_transitions_append_only ON public.engagement_phase_transitions;
CREATE TRIGGER aa_engagement_phase_transitions_append_only
  BEFORE UPDATE OR DELETE ON public.engagement_phase_transitions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_stage_transitions_append_only ON public.stage_transitions;
CREATE TRIGGER aa_stage_transitions_append_only
  BEFORE UPDATE OR DELETE ON public.stage_transitions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_engagement_block_versions_append_only ON public.engagement_block_versions;
CREATE TRIGGER aa_engagement_block_versions_append_only
  BEFORE UPDATE OR DELETE ON public.engagement_block_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

REVOKE UPDATE, DELETE, TRUNCATE ON TABLE
  public.lifecycle_events,
  public.fleet_override_history,
  public.fleet_override_audit_events,
  public.engagement_phase_transitions,
  public.stage_transitions,
  public.engagement_block_versions
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.lifecycle_events,
  public.fleet_override_history,
  public.fleet_override_audit_events,
  public.engagement_phase_transitions,
  public.stage_transitions,
  public.engagement_block_versions
TO audit_admin;

DROP POLICY IF EXISTS lifecycle_events_audit_admin_select ON public.lifecycle_events;
CREATE POLICY lifecycle_events_audit_admin_select ON public.lifecycle_events
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS lifecycle_events_audit_admin_insert ON public.lifecycle_events;
CREATE POLICY lifecycle_events_audit_admin_insert ON public.lifecycle_events
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS lifecycle_events_audit_admin_update ON public.lifecycle_events;
CREATE POLICY lifecycle_events_audit_admin_update ON public.lifecycle_events
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS lifecycle_events_audit_admin_delete ON public.lifecycle_events;
CREATE POLICY lifecycle_events_audit_admin_delete ON public.lifecycle_events
  FOR DELETE USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_history_audit_admin_select ON public.fleet_override_history;
CREATE POLICY fleet_override_history_audit_admin_select ON public.fleet_override_history
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_history_audit_admin_insert ON public.fleet_override_history;
CREATE POLICY fleet_override_history_audit_admin_insert ON public.fleet_override_history
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_history_audit_admin_update ON public.fleet_override_history;
CREATE POLICY fleet_override_history_audit_admin_update ON public.fleet_override_history
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_history_audit_admin_delete ON public.fleet_override_history;
CREATE POLICY fleet_override_history_audit_admin_delete ON public.fleet_override_history
  FOR DELETE USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_audit_events_audit_admin_select ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_audit_admin_select ON public.fleet_override_audit_events
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_audit_events_audit_admin_insert ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_audit_admin_insert ON public.fleet_override_audit_events
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_audit_events_audit_admin_update ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_audit_admin_update ON public.fleet_override_audit_events
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS fleet_override_audit_events_audit_admin_delete ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_audit_admin_delete ON public.fleet_override_audit_events
  FOR DELETE USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_phase_transitions_audit_admin_select ON public.engagement_phase_transitions;
CREATE POLICY engagement_phase_transitions_audit_admin_select ON public.engagement_phase_transitions
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_phase_transitions_audit_admin_insert ON public.engagement_phase_transitions;
CREATE POLICY engagement_phase_transitions_audit_admin_insert ON public.engagement_phase_transitions
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_phase_transitions_audit_admin_update ON public.engagement_phase_transitions;
CREATE POLICY engagement_phase_transitions_audit_admin_update ON public.engagement_phase_transitions
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_phase_transitions_audit_admin_delete ON public.engagement_phase_transitions;
CREATE POLICY engagement_phase_transitions_audit_admin_delete ON public.engagement_phase_transitions
  FOR DELETE USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS stage_transitions_audit_admin_select ON public.stage_transitions;
CREATE POLICY stage_transitions_audit_admin_select ON public.stage_transitions
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS stage_transitions_audit_admin_insert ON public.stage_transitions;
CREATE POLICY stage_transitions_audit_admin_insert ON public.stage_transitions
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS stage_transitions_audit_admin_update ON public.stage_transitions;
CREATE POLICY stage_transitions_audit_admin_update ON public.stage_transitions
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS stage_transitions_audit_admin_delete ON public.stage_transitions;
CREATE POLICY stage_transitions_audit_admin_delete ON public.stage_transitions
  FOR DELETE USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_block_versions_audit_admin_select ON public.engagement_block_versions;
CREATE POLICY engagement_block_versions_audit_admin_select ON public.engagement_block_versions
  FOR SELECT USING (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_block_versions_audit_admin_insert ON public.engagement_block_versions;
CREATE POLICY engagement_block_versions_audit_admin_insert ON public.engagement_block_versions
  FOR INSERT WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_block_versions_audit_admin_update ON public.engagement_block_versions;
CREATE POLICY engagement_block_versions_audit_admin_update ON public.engagement_block_versions
  FOR UPDATE USING (current_user = 'audit_admin')
  WITH CHECK (current_user = 'audit_admin');

DROP POLICY IF EXISTS engagement_block_versions_audit_admin_delete ON public.engagement_block_versions;
CREATE POLICY engagement_block_versions_audit_admin_delete ON public.engagement_block_versions
  FOR DELETE USING (current_user = 'audit_admin');

ALTER TABLE public.lifecycle_events FORCE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_override_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_override_audit_events FORCE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_phase_transitions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stage_transitions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_block_versions FORCE ROW LEVEL SECURITY;
