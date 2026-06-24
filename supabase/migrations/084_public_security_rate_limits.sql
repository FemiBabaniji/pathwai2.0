-- ============================================================================
-- 084: Public request security rate limits
-- ============================================================================
-- Adds:
-- - security_rate_limits (persistent counters for public route and webhook limits)
-- - consume_security_rate_limit (atomic-ish counter consume for middleware / edge use)

CREATE TABLE IF NOT EXISTS public.security_rate_limits (
  namespace TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (namespace, key_hash, window_start)
);

CREATE INDEX IF NOT EXISTS security_rate_limits_window_start_idx
  ON public.security_rate_limits(window_start DESC);

CREATE OR REPLACE FUNCTION public.consume_security_rate_limit(
  p_namespace TEXT,
  p_key_hash TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER,
  p_increment INTEGER DEFAULT 1,
  p_now TIMESTAMPTZ DEFAULT now()
)
RETURNS TABLE (
  allowed BOOLEAN,
  current_count INTEGER,
  limit_value INTEGER,
  remaining INTEGER,
  window_seconds INTEGER,
  reset_at TIMESTAMPTZ,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_window_start TIMESTAMPTZ;
  v_reset_at TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  IF COALESCE(length(trim(p_namespace)), 0) = 0 THEN
    RAISE EXCEPTION 'p_namespace is required';
  END IF;

  IF COALESCE(length(trim(p_key_hash)), 0) = 0 THEN
    RAISE EXCEPTION 'p_key_hash is required';
  END IF;

  IF p_limit <= 0 THEN
    RAISE EXCEPTION 'p_limit must be positive';
  END IF;

  IF p_window_seconds <= 0 THEN
    RAISE EXCEPTION 'p_window_seconds must be positive';
  END IF;

  IF p_increment <= 0 THEN
    RAISE EXCEPTION 'p_increment must be positive';
  END IF;

  v_window_start := to_timestamp(floor(extract(epoch FROM p_now) / p_window_seconds) * p_window_seconds);
  v_reset_at := v_window_start + make_interval(secs => p_window_seconds);

  LOOP
    INSERT INTO public.security_rate_limits (
      namespace,
      key_hash,
      window_start,
      count,
      updated_at
    )
    VALUES (
      p_namespace,
      p_key_hash,
      v_window_start,
      p_increment,
      p_now
    )
    ON CONFLICT DO NOTHING;

    IF FOUND THEN
      v_count := p_increment;
      EXIT;
    END IF;

    UPDATE public.security_rate_limits
    SET count = count + p_increment,
        updated_at = p_now
    WHERE namespace = p_namespace
      AND key_hash = p_key_hash
      AND window_start = v_window_start
      AND count + p_increment <= p_limit
    RETURNING count INTO v_count;

    IF FOUND THEN
      EXIT;
    END IF;

    SELECT count
    INTO v_count
    FROM public.security_rate_limits
    WHERE namespace = p_namespace
      AND key_hash = p_key_hash
      AND window_start = v_window_start;

    EXIT;
  END LOOP;

  allowed := v_count <= p_limit;
  current_count := v_count;
  limit_value := p_limit;
  remaining := GREATEST(p_limit - LEAST(v_count, p_limit), 0);
  window_seconds := p_window_seconds;
  reset_at := v_reset_at;
  retry_after_seconds := CASE
    WHEN allowed THEN 0
    ELSE GREATEST(1, CEIL(extract(epoch FROM (v_reset_at - p_now))))::INTEGER
  END;

  RETURN NEXT;
END;
$$;

ALTER TABLE public.security_rate_limits ENABLE ROW LEVEL SECURITY;
