import { afterEach, describe, expect, it } from "vitest";
import {
  getFleetStageNotificationOwnershipKey,
  getFleetStageReminderOwnershipKey,
  mapFleetStageNotificationOverrides,
  mapFleetStageReminderOverrides,
  parseFleetStageNotificationRules,
  parseFleetStageReminderRules,
  sanitizeNotificationEmail,
} from "@/lib/hospitality/notifications/config";
import {
  signNotificationUnsubscribeTarget,
  verifyNotificationUnsubscribeTarget,
} from "@/lib/hospitality/notifications/signing";

describe("hospitality notifications config", () => {
  const originalSecret = process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET;

  afterEach(() => {
    process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET = originalSecret;
  });

  it("maps per-stage notification and reminder override keys", () => {
    const overrides = {
      [getFleetStageNotificationOwnershipKey("inquiry")]: [
        { on: "enter", channels: ["email", "in_app"], recipients: "operator" },
      ],
      [getFleetStageReminderOwnershipKey("inquiry")]: [
        { trigger: "stuck_after_days", days: 10, channels: ["email"], recipients: "customer" },
      ],
    };

    expect(mapFleetStageNotificationOverrides(overrides)).toMatchObject({
      inquiry: [
        { on: "enter", channels: ["email", "in_app"], recipients: "operator" },
      ],
    });
    expect(mapFleetStageReminderOverrides(overrides)).toMatchObject({
      inquiry: [
        { trigger: "stuck_after_days", days: 10, channels: ["email"], recipients: "customer" },
      ],
    });
  });

  it("drops malformed notification rules", () => {
    expect(parseFleetStageNotificationRules([
      { on: "enter", channels: ["email"], recipients: "operator" },
      { on: "unknown", channels: ["email"], recipients: "operator" },
      { on: "stuck", channels: [], recipients: "customer" },
    ])).toEqual([
      { on: "enter", channels: ["email"], recipients: "operator" },
    ]);

    expect(parseFleetStageReminderRules([
      { trigger: "stuck_after_days", days: 7, channels: ["in_app"], recipients: "both" },
      { trigger: "stuck_after_days", channels: ["email"], recipients: "operator" },
    ])).toEqual([
      { trigger: "stuck_after_days", days: 7, channels: ["in_app"], recipients: "both" },
    ]);
  });

  it("normalizes notification emails and verifies unsubscribe signatures", () => {
    process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET = "test-secret";

    const email = sanitizeNotificationEmail("  Owner@Example.com  ");
    expect(email).toBe("owner@example.com");

    const signature = signNotificationUnsubscribeTarget({
      tenantId: "tenant-1",
      channel: "email",
      recipient: email!,
    });

    expect(signature).toBeTruthy();
    expect(verifyNotificationUnsubscribeTarget({
      tenantId: "tenant-1",
      channel: "email",
      recipient: email!,
      signature: signature!,
    })).toBe(true);
    expect(verifyNotificationUnsubscribeTarget({
      tenantId: "tenant-1",
      channel: "email",
      recipient: email!,
      signature: `${signature}x`,
    })).toBe(false);
  });
});
