-- Ensure runtime roles can execute the audit helpers introduced in 086.
-- 086 was already applied on some linked databases before these grants were added.

GRANT EXECUTE ON FUNCTION public.compute_audit_hash(TEXT, UUID, BIGINT, TIMESTAMPTZ, TEXT, JSONB)
TO service_role, audit_admin;

GRANT EXECUTE ON FUNCTION public.apply_audit_chain_columns()
TO service_role, audit_admin;

GRANT EXECUTE ON FUNCTION public.enforce_audit_append_only()
TO audit_admin;

GRANT EXECUTE ON FUNCTION public.backfill_audit_chain_scope(TEXT)
TO service_role, audit_admin;
