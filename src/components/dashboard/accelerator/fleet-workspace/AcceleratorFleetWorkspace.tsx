"use client";

import { Suspense, use, useMemo, useState } from "react";
import type { AcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/types";
import { FleetWorkspaceDetail } from "./FleetWorkspaceDetail";
import { FleetWorkspaceHeader } from "./FleetWorkspaceHeader";
import { FleetWorkspaceShell } from "./PathwaiFleetWorkspacePrimitives";
import { FleetWorkspaceRail } from "./FleetWorkspaceRail";

export function AcceleratorFleetWorkspace({
  data,
  dataPromise,
  directoryHref = null,
  tenantSlug = null,
  canManagePortals = false,
}: {
  data?: AcceleratorFleetWorkspaceData;
  dataPromise?: Promise<AcceleratorFleetWorkspaceData>;
  directoryHref?: string | null;
  tenantSlug?: string | null;
  canManagePortals?: boolean;
}) {
  const [selectedFleetId, setSelectedFleetId] = useState<string>("");

  return (
    <FleetWorkspaceShell
      header={(
        <Suspense fallback={<FleetSectionLoading height={96} />}>
          <FleetWorkspaceHeaderContent
            data={data}
            dataPromise={dataPromise}
            directoryHref={directoryHref}
          />
        </Suspense>
      )}
      rail={(
        <Suspense fallback={<FleetSectionLoading height={360} />}>
          <FleetWorkspaceRailContent
            data={data}
            dataPromise={dataPromise}
            onSelectFleet={setSelectedFleetId}
            selectedFleetId={selectedFleetId}
          />
        </Suspense>
      )}
      detail={(
        <Suspense fallback={<FleetSectionLoading height={360} />}>
          <FleetWorkspaceDetailContent
            data={data}
            dataPromise={dataPromise}
            selectedFleetId={selectedFleetId}
            tenantSlug={tenantSlug}
            canManagePortals={canManagePortals}
          />
        </Suspense>
      )}
    />
  );
}

function resolveFleetData(args: {
  data?: AcceleratorFleetWorkspaceData;
  dataPromise?: Promise<AcceleratorFleetWorkspaceData>;
}) {
  if (args.dataPromise) {
    return use(args.dataPromise);
  }

  if (args.data) {
    return args.data;
  }

  throw new Error("AcceleratorFleetWorkspace requires either data or dataPromise.");
}

function FleetWorkspaceHeaderContent(args: {
  data?: AcceleratorFleetWorkspaceData;
  dataPromise?: Promise<AcceleratorFleetWorkspaceData>;
  directoryHref?: string | null;
}) {
  const data = resolveFleetData(args);

  return (
    <FleetWorkspaceHeader
      data={data}
      directoryHref={args.directoryHref}
    />
  );
}

function FleetWorkspaceRailContent(args: {
  data?: AcceleratorFleetWorkspaceData;
  dataPromise?: Promise<AcceleratorFleetWorkspaceData>;
  onSelectFleet: (fleetId: string) => void;
  selectedFleetId: string;
}) {
  const data = resolveFleetData(args);

  return (
    <FleetWorkspaceRail
      data={data}
      selectedFleetId={args.selectedFleetId || (data.fleets[0]?.id ?? "")}
      onSelectFleet={args.onSelectFleet}
    />
  );
}

function FleetWorkspaceDetailContent(args: {
  data?: AcceleratorFleetWorkspaceData;
  dataPromise?: Promise<AcceleratorFleetWorkspaceData>;
  selectedFleetId: string;
  tenantSlug?: string | null;
  canManagePortals?: boolean;
}) {
  const data = resolveFleetData(args);
  const selectedFleet = data.fleets.find((fleet) => fleet.id === args.selectedFleetId) ?? data.fleets[0] ?? null;
  const visiblePortals = useMemo(() => {
    if (!selectedFleet) return data.unassignedPortals;
    return data.portals.filter((portal) => portal.fleetId === selectedFleet.id);
  }, [data.portals, data.unassignedPortals, selectedFleet]);

  return (
    <FleetWorkspaceDetail
      canManagePortals={args.canManagePortals}
      selectedFleet={selectedFleet}
      tenantSlug={args.tenantSlug}
      visiblePortals={visiblePortals}
    />
  );
}

function FleetSectionLoading({ height }: { height: number }) {
  return (
    <div
      style={{
        minHeight: height,
        borderRadius: 24,
        border: "1px solid rgba(255,255,255,0.65)",
        background: "rgba(255,255,255,0.72)",
        boxShadow: "0 1px 2px rgba(27,27,24,0.04)",
        padding: 18,
      }}
    >
      <div className="space-y-3">
        <div className="h-4 w-28 animate-pulse rounded-full bg-white/80" />
        <div className="h-7 w-48 animate-pulse rounded-full bg-white/90" />
        <div className="h-3 w-full animate-pulse rounded-full bg-white/70" />
      </div>
    </div>
  );
}
