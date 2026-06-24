-- ============================================================================
-- 203: Tenant domain provisioning contracts
-- ============================================================================
-- Platform subdomains are owned by CoArray and may route immediately, but only
-- as active, verified, tokenless rows. Custom domains must carry DNS proof
-- instructions and may only be active once verification has completed.
-- ----------------------------------------------------------------------------

UPDATE public.tenant_domains
SET
  ssl_status = 'active',
  verified_at = COALESCE(verified_at, now()),
  verification_token = NULL,
  dns_target = NULL
WHERE kind = 'subdomain';

ALTER TABLE public.tenant_domains
  DROP CONSTRAINT IF EXISTS tenant_domains_provisioning_contract;

ALTER TABLE public.tenant_domains
  ADD CONSTRAINT tenant_domains_provisioning_contract
  CHECK (
    (
      kind = 'subdomain'
      AND ssl_status = 'active'
      AND verified_at IS NOT NULL
      AND verification_token IS NULL
      AND dns_target IS NULL
    )
    OR
    (
      kind = 'custom'
      AND verification_token IS NOT NULL
      AND btrim(verification_token) <> ''
      AND dns_target IS NOT NULL
      AND btrim(dns_target) <> ''
      AND (
        (ssl_status = 'active' AND verified_at IS NOT NULL)
        OR
        (ssl_status <> 'active' AND verified_at IS NULL)
      )
    )
  )
  NOT VALID;
