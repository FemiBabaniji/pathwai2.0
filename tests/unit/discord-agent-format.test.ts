import { describe, expect, it } from "vitest";
import {
  buildDiscordCreateMessagePayload,
  buildDiscordInteractionResponsePayload,
  formatDiscordReplyText,
} from "@/lib/accelerator/discord-agent/format";

describe("discord agent format helpers", () => {
  it("builds a safe Discord reply payload", () => {
    expect(buildDiscordCreateMessagePayload({
      content: "Jordan Lee is building Atlas Health.",
      replyToMessageId: "message-1",
    })).toEqual({
      content: "Jordan Lee is building Atlas Health.",
      allowed_mentions: {
        parse: [],
      },
      message_reference: {
        message_id: "message-1",
        fail_if_not_exists: false,
      },
    });
  });

  it("builds a Discord interaction callback payload", () => {
    expect(buildDiscordInteractionResponsePayload({ content: "Focus: tighten pilot conversion." })).toEqual({
      type: 4,
      data: {
        content: "Focus: tighten pilot conversion.",
        allowed_mentions: {
          parse: [],
        },
      },
    });
  });

  it("normalizes and truncates reply text for Discord", () => {
    const longText = `## Summary\n\n${"A".repeat(1900)}`;
    const formatted = formatDiscordReplyText(longText);

    expect(formatted.startsWith("Summary")).toBe(true);
    expect(formatted.length).toBeLessThanOrEqual(1800);
    expect(formatted.endsWith("…")).toBe(true);
  });
});
