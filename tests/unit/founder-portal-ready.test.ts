import { describe, expect, it } from "vitest";
import {
  buildFounderPortalReadyState,
  recordFounderPortalReadyEvents,
} from "@/lib/accelerator/intake/founder-portal-ready";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";

describe("founder portal ready helpers", () => {
  it("builds a founder-facing ready state with stable networking copy", () => {
    expect(buildFounderPortalReadyState({
      founderName: "Naomi Clarke",
      founderEmail: "naomi@example.com",
      startupName: "Sora Health",
      portalUrl: "https://bfn-uoft.coarray.com/sora-health?token=share-123",
      portalSlug: "sora-health",
      portalToken: "share-123",
      source: "public_founder_intake",
      status: "delivered_in_app",
    })).toMatchObject({
      status: "delivered_in_app",
      source: "public_founder_intake",
      delivery: "in_app_response",
      title: "Sora Health networking portal is ready",
      ctaLabel: "Open networking portal",
      ctaUrl: "https://bfn-uoft.coarray.com/sora-health?token=share-123",
    });
  });

  it("records bootstrap plus requested/sent events for an in-app founder-ready experience", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: { ok: true }, error: null }),
    );
    const portalReady = buildFounderPortalReadyState({
      founderName: "Naomi Clarke",
      founderEmail: "naomi@example.com",
      startupName: "Sora Health",
      portalUrl: "https://bfn-uoft.coarray.com/sora-health?token=share-123",
      portalSlug: "sora-health",
      portalToken: "share-123",
      source: "public_founder_intake",
      status: "delivered_in_app",
    });

    await recordFounderPortalReadyEvents({
      db,
      portalId: "portal-1",
      actorId: "reviewer-1",
      founderName: "Naomi Clarke",
      founderEmail: "naomi@example.com",
      startupName: "Sora Health",
      observationId: "observation-1",
      templateVersionId: "template-version-1",
      mode: "created",
      portalReady,
    });

    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_requested"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_sent"
    ))).toBeTruthy();
  });

  it("skips notification events when no founder-ready delivery is requested", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: { ok: true }, error: null }),
    );
    const portalReady = buildFounderPortalReadyState({
      founderName: "Operator Entered Founder",
      founderEmail: null,
      startupName: "Northline Robotics",
      portalUrl: "https://bfn-incubator.coarray.com/northline-robotics",
      portalSlug: "northline-robotics",
      portalToken: null,
      source: "accelerator_intake",
      status: "not_requested",
    });

    await recordFounderPortalReadyEvents({
      db,
      portalId: "portal-2",
      actorId: "user-1",
      founderName: "Operator Entered Founder",
      founderEmail: null,
      startupName: "Northline Robotics",
      templateVersionId: "template-version-1",
      mode: "created",
      portalReady,
    });

    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_bootstrapped"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_requested"
    ))).toBeFalsy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_sent"
    ))).toBeFalsy();
  });
});
