"use client";

import { useEffect, useState } from "react";
import {
  ACCELERATOR_WORKSPACE_SHELL_STALE_MS,
  type CachedAcceleratorWorkspaceShellSnapshot,
  type AcceleratorWorkspaceShellSnapshot,
} from "@/lib/accelerator/workspace-shell";
import {
  readCachedAcceleratorWorkspaceShellSnapshot,
  writeCachedAcceleratorWorkspaceShellSnapshot,
} from "@/lib/accelerator/workspace-client-cache";

type WorkspaceShellRouteResponse = {
  shell?: AcceleratorWorkspaceShellSnapshot | null;
};

const inFlightWorkspaceShellRequests = new Map<string, Promise<AcceleratorWorkspaceShellSnapshot | null>>();

function normalizeTenantSlug(tenantSlug: string) {
  return tenantSlug.trim().toLowerCase();
}

function isWorkspaceShellSnapshotStale(
  fetchedAt: number,
  staleAfterMs = ACCELERATOR_WORKSPACE_SHELL_STALE_MS,
) {
  return Date.now() - fetchedAt >= staleAfterMs;
}

function resolveSeededWorkspaceShellSnapshot(
  tenantSlug: string,
  initialSnapshot?: CachedAcceleratorWorkspaceShellSnapshot,
) {
  if (!initialSnapshot) {
    return undefined;
  }

  const normalizedTenantSlug = normalizeTenantSlug(tenantSlug);
  const snapshotTenantSlug = initialSnapshot.shell?.tenantSlug;
  if (snapshotTenantSlug && normalizeTenantSlug(snapshotTenantSlug) !== normalizedTenantSlug) {
    return undefined;
  }

  return initialSnapshot;
}

function resolveCurrentWorkspaceShellSnapshot(
  tenantSlug: string,
  initialSnapshot?: CachedAcceleratorWorkspaceShellSnapshot,
) {
  return readCachedAcceleratorWorkspaceShellSnapshot(tenantSlug)
    ?? resolveSeededWorkspaceShellSnapshot(tenantSlug, initialSnapshot);
}

async function fetchAcceleratorWorkspaceShell(
  tenantSlug: string,
): Promise<AcceleratorWorkspaceShellSnapshot | null> {
  const normalizedTenantSlug = normalizeTenantSlug(tenantSlug);
  const existingRequest = inFlightWorkspaceShellRequests.get(normalizedTenantSlug);
  if (existingRequest) {
    return existingRequest;
  }

  const request = fetch(
    `/api/accelerator/workspace-shell?tenantSlug=${encodeURIComponent(tenantSlug)}`,
    {
      credentials: "include",
    },
  ).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Failed to load workspace shell (${response.status})`);
    }

    const payload = await response.json() as WorkspaceShellRouteResponse;
    return payload.shell ?? null;
  }).finally(() => {
    inFlightWorkspaceShellRequests.delete(normalizedTenantSlug);
  });

  inFlightWorkspaceShellRequests.set(normalizedTenantSlug, request);
  return request;
}

export function useAcceleratorWorkspaceShellData(
  tenantSlug: string,
  initialSnapshot?: CachedAcceleratorWorkspaceShellSnapshot,
) {
  const [shell, setShell] = useState<AcceleratorWorkspaceShellSnapshot | null>(() => (
    resolveCurrentWorkspaceShellSnapshot(tenantSlug, initialSnapshot)?.shell ?? null
  ));
  const [resolved, setResolved] = useState(() => (
    resolveCurrentWorkspaceShellSnapshot(tenantSlug, initialSnapshot) !== undefined
  ));

  useEffect(() => {
    let isCancelled = false;

    const seededSnapshot = resolveSeededWorkspaceShellSnapshot(tenantSlug, initialSnapshot);
    let cachedSnapshot = readCachedAcceleratorWorkspaceShellSnapshot(tenantSlug);

    if (
      seededSnapshot
      && (!cachedSnapshot || cachedSnapshot.fetchedAt < seededSnapshot.fetchedAt)
    ) {
      cachedSnapshot = writeCachedAcceleratorWorkspaceShellSnapshot(
        tenantSlug,
        seededSnapshot.shell,
        seededSnapshot.fetchedAt,
      );
    }

    if (cachedSnapshot) {
      setShell(cachedSnapshot.shell);
      setResolved(true);
    } else {
      setResolved(false);
    }

    async function revalidate(force = false) {
      const currentSnapshot = resolveCurrentWorkspaceShellSnapshot(tenantSlug, initialSnapshot);
      if (!force && currentSnapshot && !isWorkspaceShellSnapshotStale(currentSnapshot.fetchedAt)) {
        if (!isCancelled) {
          setShell(currentSnapshot.shell);
          setResolved(true);
        }
        return;
      }

      try {
        const nextShell = await fetchAcceleratorWorkspaceShell(tenantSlug);
        const snapshot = writeCachedAcceleratorWorkspaceShellSnapshot(tenantSlug, nextShell);
        if (!isCancelled) {
          setShell(snapshot.shell);
          setResolved(true);
        }
      } catch {
        if (!isCancelled) {
          setResolved(currentSnapshot !== undefined);
          if (currentSnapshot) {
            setShell(currentSnapshot.shell);
          }
        }
      }
    }

    void revalidate();

    const intervalId = window.setInterval(() => {
      void revalidate();
    }, ACCELERATOR_WORKSPACE_SHELL_STALE_MS);

    function handleWindowFocus() {
      if (document.visibilityState === "hidden") {
        return;
      }
      void revalidate();
    }

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleWindowFocus);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleWindowFocus);
    };
  }, [initialSnapshot, tenantSlug]);

  return {
    resolved,
    shell,
  };
}
