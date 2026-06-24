-- ============================================================================
-- 206: Tenant domain hostname authority
-- ============================================================================
-- The table-level provisioning constraint defines what subdomain/custom rows
-- must look like. This trigger closes the remaining authority gap: a platform
-- subdomain row must be exactly {tenant.slug}.coarray.com for that tenant, and
-- custom-domain rows may not claim CoArray-owned hostnames.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.tenant_domains_enforce_hostname_authority()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_slug TEXT;
  v_canonical_hostname TEXT;
BEGIN
  SELECT slug
  INTO v_tenant_slug
  FROM public.tenants
  WHERE id = NEW.tenant_id;

  IF v_tenant_slug IS NULL OR btrim(v_tenant_slug) = '' THEN
    RAISE EXCEPTION 'Tenant domain rows require a tenant with a slug.';
  END IF;

  v_canonical_hostname := lower(v_tenant_slug) || '.coarray.com';

  IF NEW.kind = 'subdomain' AND NEW.hostname <> v_canonical_hostname THEN
    RAISE EXCEPTION 'Tenant platform subdomains must match the tenant canonical hostname.';
  END IF;

  IF NEW.kind = 'custom' AND (
    NEW.hostname = 'coarray.com'
    OR NEW.hostname LIKE '%.coarray.com'
  ) THEN
    RAISE EXCEPTION 'CoArray-owned hostnames cannot be provisioned as custom tenant domains.';
  END IF;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.tenant_domains domain
    JOIN public.tenants tenant
      ON tenant.id = domain.tenant_id
    WHERE (
      domain.kind = 'subdomain'
      AND domain.hostname <> lower(tenant.slug) || '.coarray.com'
    )
    OR (
      domain.kind = 'custom'
      AND (
        domain.hostname = 'coarray.com'
        OR domain.hostname LIKE '%.coarray.com'
      )
    )
  ) THEN
    RAISE EXCEPTION 'Existing tenant domain rows violate hostname authority contract.';
  END IF;
END
$$;

DROP TRIGGER IF EXISTS tenant_domains_hostname_authority ON public.tenant_domains;
CREATE TRIGGER tenant_domains_hostname_authority
  BEFORE INSERT OR UPDATE OF tenant_id, hostname, kind
  ON public.tenant_domains
  FOR EACH ROW
  EXECUTE FUNCTION public.tenant_domains_enforce_hostname_authority();

REVOKE ALL ON FUNCTION public.tenant_domains_enforce_hostname_authority() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tenant_domains_enforce_hostname_authority() FROM anon;
REVOKE ALL ON FUNCTION public.tenant_domains_enforce_hostname_authority() FROM authenticated;
