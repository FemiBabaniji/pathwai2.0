"use client";

import { useEffect, useState } from "react";
import {
  readCachedAcceleratorTerminologyProfileKey,
  writeCachedAcceleratorTerminologyProfileKey,
} from "@/lib/accelerator/workspace-client-cache";
import { buildAcceleratorWorkspaceSubtitle } from "@/lib/accelerator/workspace-subtitle";

type TenantContextResponse = {
  tenant?: {
    terminologyProfileKey?: string | null;
  };
};

export function AcceleratorSidebarTenantSubtitle({
  tenantSlug,
}: {
  tenantSlug: string;
}) {
  const [terminologyProfileKey, setTerminologyProfileKey] = useState<string | null>(() => {
    const cached = readCachedAcceleratorTerminologyProfileKey(tenantSlug);
    return cached !== undefined ? cached : null;
  });

  useEffect(() => {
    let isCancelled = false;
    const cached = readCachedAcceleratorTerminologyProfileKey(tenantSlug);
    if (cached !== undefined) {
      queueMicrotask(() => {
        if (!isCancelled) {
          setTerminologyProfileKey(cached);
        }
      });
      return () => {
        isCancelled = true;
      };
    }

    async function loadTenantContext() {
      try {
        const response = await fetch("/api/tenant/context", { credentials: "include" });
        if (!response.ok) return;
        const data = await response.json() as TenantContextResponse;
        const nextProfileKey = typeof data.tenant?.terminologyProfileKey === "string"
          ? data.tenant.terminologyProfileKey
          : null;
        writeCachedAcceleratorTerminologyProfileKey(tenantSlug, nextProfileKey);
        if (!isCancelled) {
          setTerminologyProfileKey(nextProfileKey);
        }
      } catch {
        // Best effort only. Fall back to the default subtitle when the
        // client cannot resolve tenant context.
      }
    }

    void loadTenantContext();

    return () => {
      isCancelled = true;
    };
  }, [tenantSlug]);

  return buildAcceleratorWorkspaceSubtitle({
    tenantSlug,
    terminologyProfileKey,
  });
}
