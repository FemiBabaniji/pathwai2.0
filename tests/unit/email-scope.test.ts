import { describe, expect, it } from "vitest";
import {
  buildEngagementEmailScope,
  emailMatchesEngagementScope,
  extractEmails,
  validateEngagementEmailScope,
} from "@/lib/integrations/email-scope";

describe("email scope", () => {
  it("extracts normalized email addresses from headers", () => {
    expect(extractEmails("Client Name <Client@Example.com>, team@example.com")).toEqual([
      "client@example.com",
      "team@example.com",
    ]);
  });

  it("validates required engagement mailbox scope", () => {
    const scope = buildEngagementEmailScope({
      connectedMailbox: "owner@example.com",
      participantEmails: ["owner@example.com"],
      engagementStartDate: null,
    });

    expect(validateEngagementEmailScope(scope)).toEqual([
      "Engagement start date is missing. Set the engagement start date before syncing mailbox comms.",
      "No engagement participant emails were found besides the connected mailbox. Add client or consultant participants before syncing.",
    ]);
  });

  it("matches only engagement-scoped mailbox comms", () => {
    const scope = buildEngagementEmailScope({
      connectedMailbox: "owner@example.com",
      participantEmails: [
        "owner@example.com",
        "client@example.com",
        "advisor@example.com",
      ],
      engagementStartDate: "2026-03-01T00:00:00.000Z",
      clientDomains: ["example.com"],
    });

    expect(emailMatchesEngagementScope({
      from: "Owner <owner@example.com>",
      to: "Client <client@example.com>",
      date: "2026-03-05T10:00:00.000Z",
    }, scope)).toBe(true);

    expect(emailMatchesEngagementScope({
      from: "Owner <owner@example.com>",
      to: "Friend <friend@other.com>",
      date: "2026-03-05T10:00:00.000Z",
    }, scope)).toBe(false);

    expect(emailMatchesEngagementScope({
      from: "Owner <owner@example.com>",
      to: "Client <client@example.com>",
      date: "2026-02-20T10:00:00.000Z",
    }, scope)).toBe(false);
  });
});
