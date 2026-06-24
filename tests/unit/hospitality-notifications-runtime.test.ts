import { describe, expect, it } from "vitest";
import { getFleetStageNotificationRules } from "@/lib/hospitality/notifications/config";
import { buildEventTriggerCopy, isNotificationsEnabled } from "@/lib/hospitality/notifications/runtime-helpers";

describe("hospitality notifications runtime event copy", () => {
  const engagement = {
    id: "eng-1",
    tenant_id: "tenant-1",
    fleet_id: "fleet-1",
    name: "Harborview Loft",
    slug: "harborview-loft",
  };

  it("formats owner follow-up notifications from lifecycle payload metadata", () => {
    const copy = buildEventTriggerCopy({
      engagement,
      event: {
        id: "event-1",
        engagement_id: "eng-1",
        lifecycle_record_id: "record-1",
        event_code: "operator_follow_up_requested",
        payload_json: {
          metadata: {
            requestTitle: "Negotiation note",
            preview: "Please confirm whether the guarantee floor is still acceptable.",
          },
        },
        created_at: "2026-04-28T12:00:00.000Z",
      },
    });

    expect(copy).toEqual({
      subject: "Harborview Loft: Negotiation note",
      body: "Harborview Loft has a new follow-up request from The Hospitality Brand.\n\nPlease confirm whether the guarantee floor is still acceptable.",
      label: "follow-up request sent",
    });
  });

  it("formats owner reply notifications for operators", () => {
    const copy = buildEventTriggerCopy({
      engagement,
      event: {
        id: "event-2",
        engagement_id: "eng-1",
        lifecycle_record_id: "record-1",
        event_code: "client_context_submitted",
        payload_json: {
          contextType: "owner_continuity",
          metadata: {
            preview: "The minimum term works, but we need weekly reporting included.",
          },
        },
        created_at: "2026-04-28T12:05:00.000Z",
      },
    });

    expect(copy).toEqual({
      subject: "Harborview Loft received an owner reply",
      body: "Harborview Loft received a new owner update.\n\nThe minimum term works, but we need weekly reporting included.",
      label: "owner reply received",
    });
  });

  it("falls back to the default customer email rule when a stage has no explicit notification override", () => {
    expect(getFleetStageNotificationRules("qualification", {})).toEqual([
      {
        on: "enter",
        channels: ["email"],
        recipients: "customer",
      },
    ]);
    expect(getFleetStageNotificationRules("intake", {})).toEqual([]);
  });

  it("treats hospitality tenants as enabled by default unless explicitly disabled", () => {
    expect(isNotificationsEnabled({
      settings: {
        managementMode: "platform_managed",
      },
      metadata: {
        vertical: "hospitality",
      },
    })).toBe(true);

    expect(isNotificationsEnabled({
      settings: {
        notifications: {
          hospitalityLifecycle: {
            enabled: false,
          },
        },
      },
      metadata: {
        vertical: "hospitality",
      },
    })).toBe(false);
  });
});
