import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertOperatorWorkspaceActionScope,
  patchWhatsappListener,
  requestQualificationAssist,
  updateQualificationDecision,
} from "@/lib/hospitality/operator-workspace/actions";
import type { ScopedOperatorActionDefinition } from "@/lib/hospitality/scope/types";

describe("operator workspace actions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes WhatsApp listener updates through the action wrapper", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        listener: {
          enabled: true,
          provider: "whatsapp",
          portalPhoneNumber: "+14165550123",
        },
        workspaceChannel: {
          enabled: true,
          provider: "whatsapp",
          primaryNumber: "+14165550123",
          connectionStatus: "connected",
          triggerStatus: "active",
        },
        recentMessages: [
          {
            id: "message-1",
            occurredAt: "2026-04-26T00:00:00.000Z",
            preview: "Need proposal update",
            provider: "whatsapp",
            mediaCount: 0,
          },
        ],
      }),
    }));

    const result = await patchWhatsappListener({
      engagementId: "eng-1",
      enabled: true,
      portalPhoneNumber: "+14165550123",
    });

    expect(result.whatsappListener?.portalPhoneNumber).toBe("+14165550123");
    expect(result.workspaceWhatsappChannel?.primaryNumber).toBe("+14165550123");
    expect(result.whatsappMessages).toHaveLength(1);
  });

  it("throws the route error when a qualification mutation fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        error: "Qualification write rejected",
      }),
    }));

    await expect(updateQualificationDecision({
      recordId: "record-1",
      domain: "legal_viability",
      decision: "needs_compliance_docs",
      rationale: "Need HOA docs",
    })).rejects.toThrow("Qualification write rejected");
  });

  it("sends evidence-linked operator decisions to the qualification route", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await updateQualificationDecision({
      recordId: "record-1",
      domain: "legal_viability",
      decision: "ok",
      rationale: "Live documents match the packet.",
      evidenceRefs: [
        { type: "event", id: "live-hospitality-data-packet", label: "Live hospitality data packet" },
        { type: "file", id: "block-1", label: "hoa-bylaws.pdf" },
      ],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/records/record-1/qualification",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          domain: "legal_viability",
          decision: "ok",
          rationale: "Live documents match the packet.",
          evidenceRefs: [
            { type: "event", id: "live-hospitality-data-packet", label: "Live hospitality data packet" },
            { type: "file", id: "block-1", label: "hoa-bylaws.pdf" },
          ],
        }),
      }),
    );
  });

  it("routes AI qualification assist through the dedicated proposal endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ proposal: { id: "proposal-1" } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await requestQualificationAssist({
      recordId: "record-1",
      domain: "legal_viability",
      evidenceRefs: [
        { type: "file", id: "block-1", label: "hoa-bylaws.pdf" },
      ],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/records/record-1/qualification/assist",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          domain: "legal_viability",
          evidenceRefs: [
            { type: "file", id: "block-1", label: "hoa-bylaws.pdf" },
          ],
        }),
      }),
    );
  });

  it("rejects a fleet-scoped action in a portal-only context", () => {
    const definition = {
      id: "fleetSurfacePolicy",
      label: "Fleet surface policy",
      targetScope: "fleet",
      affectedKeys: ["field.fleet.stage_labels"],
    } as const satisfies ScopedOperatorActionDefinition;

    expect(() => assertOperatorWorkspaceActionScope(definition)).toThrow(
      'targets fleet scope but active scope is portal',
    );
  });

  it("rejects a portal-scoped action that targets a template-owned field", () => {
    const definition = {
      id: "badPortalMutation",
      label: "Bad portal mutation",
      targetScope: "portal",
      affectedKeys: ["surface.consultation_summary"],
    } as const satisfies ScopedOperatorActionDefinition;

    expect(() =>
      assertOperatorWorkspaceActionScope(definition, {
        activeScope: "portal",
        availableScopes: ["portal"],
      }),
    ).toThrow('field "surface.consultation_summary" is owned by template');
  });
});
