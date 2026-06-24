import { describe, expect, it, vi } from "vitest";
import type { ScopeOwnershipKey } from "@/lib/hospitality/scope/types";
import {
  FleetOverridePermissionError,
  type FleetStorageClient,
} from "@/lib/hospitality/fleet-storage/types";
import {
  assertFleetOverrideWriteAllowed,
  saveFleetOverride,
  saveFleetOverrideSession,
} from "@/lib/hospitality/fleet-storage/writer";

describe("fleet override writer", () => {
  it("rejects template-owned audience surfaces at fleet write time", () => {
    expect(() => assertFleetOverrideWriteAllowed("surface.consultation_summary")).toThrow(
      FleetOverridePermissionError,
    );
  });

  it("rejects engagement-owned portal fields at fleet write time", () => {
    expect(() => assertFleetOverrideWriteAllowed("field.portal.document_groups")).toThrow(
      'engagement-scoped',
    );
  });

  it("accepts the live fleet stage-label key", () => {
    expect(assertFleetOverrideWriteAllowed("field.fleet.stage_labels")).toBe(
      "field.fleet.stage_labels",
    );
  });

  it("writes a single override through the fleet session RPC", async () => {
    const db = {
      rpc: vi.fn().mockResolvedValue({
        data: {
          sessionId: "session-1",
          auditEventId: "audit-1",
        },
        error: null,
      }),
    } as unknown as FleetStorageClient;

    const result = await saveFleetOverride({
      db,
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      actorId: "user-1",
      key: "field.fleet.stage_labels",
      value: {
        proposal: "Proposal ready",
      },
      rationale: "Tighten proposal label",
    });

    expect(result).toMatchObject({
      provenance: "fleet",
      sessionId: "session-1",
      auditEventId: "audit-1",
    });
    expect(db.rpc).toHaveBeenCalledWith("apply_fleet_override_session", {
      p_tenant_id: "tenant-1",
      p_fleet_id: "fleet-1",
      p_actor_id: "user-1",
      p_changes: [
        {
          ownershipKey: "field.fleet.stage_labels",
          value: {
            proposal: "Proposal ready",
          },
          clear: false,
          rationale: "Tighten proposal label",
        },
      ],
      p_rationale: "Tighten proposal label",
    });
  });

  it("rejects the removed legacy fleet surface-policy key", async () => {
    const db = {
      rpc: vi.fn(),
    } as unknown as FleetStorageClient;

    await expect(saveFleetOverride({
      db,
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      actorId: "user-1",
      key: "field.fleet.surface_policy" as ScopeOwnershipKey,
      value: {
        stageLabels: {
          proposal: "Proposal ready",
        },
      },
      rationale: "Legacy write should fail",
    })).rejects.toThrow('Unknown hospitality scope ownership key: field.fleet.surface_policy');
  });

  it("normalizes multi-change sessions before calling the RPC", async () => {
    const db = {
      rpc: vi.fn().mockResolvedValue({
        data: {
          sessionId: "session-2",
          auditEventId: "audit-2",
        },
        error: null,
      }),
    } as unknown as FleetStorageClient;

    const result = await saveFleetOverrideSession({
      db,
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      actorId: "user-1",
      rationale: "Quarterly policy cleanup",
      changes: [
        {
          ownershipKey: "field.fleet.next_steps",
          value: {
            proposal: ["Book walkthrough"],
          },
        },
        {
          ownershipKey: "field.fleet.stage_guidance",
          clear: true,
          rationale: "Revert unused override",
        },
      ],
    });

    expect(result.sessionId).toBe("session-2");
    expect(db.rpc).toHaveBeenCalledTimes(1);
  });
});
