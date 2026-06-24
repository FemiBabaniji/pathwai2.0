const prefetchedClientRoutes = new Set<string>();

function hasIgnoredScheme(href: string) {
  return /^(data:|javascript:|mailto:|sms:|tel:)/i.test(href);
}

export function normalizeInternalRouteHref(
  href: string,
  origin: string = typeof window === "undefined" ? "https://coarray.local" : window.location.origin,
) {
  const trimmedHref = href.trim();
  if (trimmedHref.length === 0 || trimmedHref.startsWith("#") || hasIgnoredScheme(trimmedHref)) {
    return null;
  }

  try {
    const resolvedUrl = new URL(trimmedHref, origin);
    const resolvedOrigin = new URL(origin);
    if (resolvedUrl.origin !== resolvedOrigin.origin) {
      return null;
    }

    return `${resolvedUrl.pathname}${resolvedUrl.search}`;
  } catch {
    return trimmedHref.startsWith("/") ? trimmedHref : null;
  }
}

export function prefetchInternalRouteOnce(args: {
  download?: boolean | string | null;
  href: string;
  router: {
    prefetch: (href: string) => Promise<void> | void;
  };
  target?: string | null;
}) {
  if (args.download) {
    return false;
  }

  if (args.target && args.target !== "_self") {
    return false;
  }

  const normalizedHref = normalizeInternalRouteHref(args.href);
  if (!normalizedHref || prefetchedClientRoutes.has(normalizedHref)) {
    return false;
  }

  prefetchedClientRoutes.add(normalizedHref);
  void args.router.prefetch(normalizedHref);
  return true;
}

export function resetPrefetchedClientRoutesForTests() {
  prefetchedClientRoutes.clear();
}
