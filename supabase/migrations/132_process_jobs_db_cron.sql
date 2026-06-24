-- ============================================================================
-- 132: Database-driven process-jobs cron
-- ============================================================================
-- Adds:
-- - a private config table for the background-job sweep endpoint
-- - SECURITY DEFINER helpers to configure, inspect, and invoke the cron target
-- - a pg_cron schedule that can be managed from the database instead of only
--   relying on hosting-layer cron wiring

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE SCHEMA IF NOT EXISTS internal;

CREATE TABLE IF NOT EXISTS internal.process_jobs_db_cron_config (
  job_name TEXT PRIMARY KEY DEFAULT 'coarray-process-jobs',
  target_base_url TEXT,
  target_path TEXT NOT NULL DEFAULT '/api/cron/process-jobs',
  bearer_secret TEXT,
  schedule TEXT NOT NULL DEFAULT '* * * * *',
  max_jobs INTEGER NOT NULL DEFAULT 20 CHECK (max_jobs >= 1 AND max_jobs <= 200),
  timeout_milliseconds INTEGER NOT NULL DEFAULT 10000 CHECK (
    timeout_milliseconds >= 1000 AND timeout_milliseconds <= 60000
  ),
  enabled BOOLEAN NOT NULL DEFAULT false,
  last_request_id BIGINT,
  last_request_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT process_jobs_db_cron_config_job_name_check CHECK (
    job_name = 'coarray-process-jobs'
  ),
  CONSTRAINT process_jobs_db_cron_config_target_base_url_check CHECK (
    target_base_url IS NULL OR target_base_url ~* '^https?://'
  ),
  CONSTRAINT process_jobs_db_cron_config_target_path_check CHECK (
    target_path = '/api/cron/process-jobs'
  )
);

CREATE OR REPLACE FUNCTION internal.process_jobs_db_cron_config_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS process_jobs_db_cron_config_set_updated_at
  ON internal.process_jobs_db_cron_config;
CREATE TRIGGER process_jobs_db_cron_config_set_updated_at
  BEFORE UPDATE ON internal.process_jobs_db_cron_config
  FOR EACH ROW
  EXECUTE FUNCTION internal.process_jobs_db_cron_config_set_updated_at();

INSERT INTO internal.process_jobs_db_cron_config (job_name)
VALUES ('coarray-process-jobs')
ON CONFLICT (job_name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.invoke_process_jobs_db_cron()
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, internal
AS $$
DECLARE
  v_config internal.process_jobs_db_cron_config%ROWTYPE;
  v_headers JSONB := jsonb_build_object('Content-Type', 'application/json');
  v_target_url TEXT;
  v_request_id BIGINT;
BEGIN
  SELECT *
  INTO v_config
  FROM internal.process_jobs_db_cron_config
  WHERE job_name = 'coarray-process-jobs'
  LIMIT 1;

  IF v_config.job_name IS NULL
    OR NOT v_config.enabled
    OR COALESCE(btrim(v_config.target_base_url), '') = ''
  THEN
    RETURN NULL;
  END IF;

  IF COALESCE(btrim(v_config.bearer_secret), '') <> '' THEN
    v_headers := v_headers || jsonb_build_object(
      'Authorization',
      'Bearer ' || btrim(v_config.bearer_secret)
    );
  END IF;

  v_target_url := regexp_replace(v_config.target_base_url, '/+$', '') || v_config.target_path;

  SELECT net.http_post(
    url := v_target_url,
    body := '{}'::jsonb,
    params := jsonb_build_object(
      'maxJobs', v_config.max_jobs,
      'workerId', 'db-cron-process-jobs'
    ),
    headers := v_headers,
    timeout_milliseconds := v_config.timeout_milliseconds
  )
  INTO v_request_id;

  UPDATE internal.process_jobs_db_cron_config
  SET
    last_request_id = v_request_id,
    last_request_at = now()
  WHERE job_name = v_config.job_name;

  RETURN v_request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_process_jobs_db_cron_status()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, internal
AS $$
DECLARE
  v_config internal.process_jobs_db_cron_config%ROWTYPE;
  v_cron_job_id BIGINT;
  v_cron_schedule TEXT;
  v_cron_active BOOLEAN;
  v_http_status INTEGER;
  v_http_error TEXT;
  v_http_created_at TIMESTAMPTZ;
BEGIN
  SELECT *
  INTO v_config
  FROM internal.process_jobs_db_cron_config
  WHERE job_name = 'coarray-process-jobs'
  LIMIT 1;

  BEGIN
    SELECT
      jobid,
      schedule,
      active
    INTO
      v_cron_job_id,
      v_cron_schedule,
      v_cron_active
    FROM cron.job
    WHERE jobname = 'coarray-process-jobs'
    ORDER BY jobid DESC
    LIMIT 1;
  EXCEPTION
    WHEN undefined_table THEN
      v_cron_job_id := NULL;
      v_cron_schedule := NULL;
      v_cron_active := NULL;
  END;

  IF v_config.last_request_id IS NOT NULL THEN
    BEGIN
      SELECT
        status_code,
        error_msg,
        created
      INTO
        v_http_status,
        v_http_error,
        v_http_created_at
      FROM net._http_response
      WHERE id = v_config.last_request_id
      ORDER BY created DESC
      LIMIT 1;
    EXCEPTION
      WHEN undefined_table THEN
        v_http_status := NULL;
        v_http_error := NULL;
        v_http_created_at := NULL;
    END;
  END IF;

  RETURN jsonb_build_object(
    'configured', v_config.job_name IS NOT NULL,
    'enabled', COALESCE(v_config.enabled, false),
    'targetBaseUrl', v_config.target_base_url,
    'targetPath', COALESCE(v_config.target_path, '/api/cron/process-jobs'),
    'schedule', COALESCE(v_cron_schedule, v_config.schedule),
    'maxJobs', v_config.max_jobs,
    'timeoutMilliseconds', v_config.timeout_milliseconds,
    'hasBearerSecret', COALESCE(btrim(v_config.bearer_secret), '') <> '',
    'cronJobId', v_cron_job_id,
    'cronActive', v_cron_active,
    'lastRequestId', v_config.last_request_id,
    'lastRequestAt', v_config.last_request_at,
    'lastHttpStatusCode', v_http_status,
    'lastHttpError', v_http_error,
    'lastHttpCreatedAt', v_http_created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_process_jobs_db_cron()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, internal
AS $$
DECLARE
  v_config internal.process_jobs_db_cron_config%ROWTYPE;
  v_job RECORD;
BEGIN
  SELECT *
  INTO v_config
  FROM internal.process_jobs_db_cron_config
  WHERE job_name = 'coarray-process-jobs'
  LIMIT 1;

  BEGIN
    FOR v_job IN
      SELECT jobid
      FROM cron.job
      WHERE jobname = 'coarray-process-jobs'
    LOOP
      PERFORM cron.unschedule(v_job.jobid);
    END LOOP;
  EXCEPTION
    WHEN undefined_table THEN
      RETURN public.get_process_jobs_db_cron_status();
  END;

  IF v_config.job_name IS NULL
    OR NOT v_config.enabled
    OR COALESCE(btrim(v_config.target_base_url), '') = ''
  THEN
    RETURN public.get_process_jobs_db_cron_status();
  END IF;

  PERFORM cron.schedule(
    v_config.job_name,
    v_config.schedule,
    'select public.invoke_process_jobs_db_cron();'
  );

  RETURN public.get_process_jobs_db_cron_status();
END;
$$;

CREATE OR REPLACE FUNCTION public.configure_process_jobs_db_cron(
  p_base_url TEXT DEFAULT NULL,
  p_bearer_secret TEXT DEFAULT NULL,
  p_schedule TEXT DEFAULT '* * * * *',
  p_enabled BOOLEAN DEFAULT true,
  p_max_jobs INTEGER DEFAULT 20,
  p_timeout_milliseconds INTEGER DEFAULT 10000
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, internal
AS $$
DECLARE
  v_existing internal.process_jobs_db_cron_config%ROWTYPE;
  v_base_url TEXT;
  v_bearer_secret TEXT;
  v_schedule TEXT;
  v_enabled BOOLEAN;
  v_max_jobs INTEGER;
  v_timeout_milliseconds INTEGER;
BEGIN
  SELECT *
  INTO v_existing
  FROM internal.process_jobs_db_cron_config
  WHERE job_name = 'coarray-process-jobs'
  LIMIT 1;

  v_base_url := NULLIF(btrim(COALESCE(p_base_url, v_existing.target_base_url)), '');
  v_bearer_secret := CASE
    WHEN p_bearer_secret IS NULL THEN v_existing.bearer_secret
    ELSE NULLIF(btrim(p_bearer_secret), '')
  END;
  v_schedule := COALESCE(NULLIF(btrim(p_schedule), ''), v_existing.schedule, '* * * * *');
  v_enabled := COALESCE(p_enabled, v_existing.enabled, true);
  v_max_jobs := GREATEST(1, LEAST(COALESCE(p_max_jobs, v_existing.max_jobs, 20), 200));
  v_timeout_milliseconds := GREATEST(
    1000,
    LEAST(COALESCE(p_timeout_milliseconds, v_existing.timeout_milliseconds, 10000), 60000)
  );

  IF v_enabled AND v_base_url IS NULL THEN
    RAISE EXCEPTION 'A public base URL is required before enabling database cron.';
  END IF;

  INSERT INTO internal.process_jobs_db_cron_config (
    job_name,
    target_base_url,
    target_path,
    bearer_secret,
    schedule,
    max_jobs,
    timeout_milliseconds,
    enabled
  )
  VALUES (
    'coarray-process-jobs',
    v_base_url,
    '/api/cron/process-jobs',
    v_bearer_secret,
    v_schedule,
    v_max_jobs,
    v_timeout_milliseconds,
    v_enabled
  )
  ON CONFLICT (job_name) DO UPDATE
  SET
    target_base_url = EXCLUDED.target_base_url,
    target_path = EXCLUDED.target_path,
    bearer_secret = EXCLUDED.bearer_secret,
    schedule = EXCLUDED.schedule,
    max_jobs = EXCLUDED.max_jobs,
    timeout_milliseconds = EXCLUDED.timeout_milliseconds,
    enabled = EXCLUDED.enabled;

  RETURN public.sync_process_jobs_db_cron();
END;
$$;

REVOKE ALL ON SCHEMA internal FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA internal FROM PUBLIC;

REVOKE ALL ON FUNCTION public.invoke_process_jobs_db_cron() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_process_jobs_db_cron_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_process_jobs_db_cron() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.configure_process_jobs_db_cron(
  TEXT,
  TEXT,
  TEXT,
  BOOLEAN,
  INTEGER,
  INTEGER
) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.get_process_jobs_db_cron_status() TO service_role;
    GRANT EXECUTE ON FUNCTION public.configure_process_jobs_db_cron(
      TEXT,
      TEXT,
      TEXT,
      BOOLEAN,
      INTEGER,
      INTEGER
    ) TO service_role;
  END IF;
END;
$$;
