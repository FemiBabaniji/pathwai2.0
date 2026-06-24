export const DISCORD_REPLY_CONTENT_LIMIT = 1800;

type DiscordAllowedMentions = {
  parse: [];
};

export type DiscordButtonComponent = {
  type: 2;
  style: 1 | 5;
  label: string;
  custom_id?: string;
  url?: string;
};

export type DiscordTextInputComponent = {
  type: 4;
  custom_id: string;
  label: string;
  style: 1 | 2;
  required?: boolean;
  placeholder?: string;
  value?: string;
  max_length?: number;
};

export type DiscordActionRowComponent = {
  type: 1;
  components: DiscordButtonComponent[] | [DiscordTextInputComponent];
};

export type DiscordCreateMessagePayload = {
  content: string;
  allowed_mentions: DiscordAllowedMentions;
  message_reference?: {
    message_id: string;
    fail_if_not_exists: false;
  };
  components?: DiscordActionRowComponent[];
};

export type DiscordInteractionResponsePayload = {
  type: 4;
  data: {
    content: string;
    allowed_mentions: DiscordAllowedMentions;
    components?: DiscordActionRowComponent[];
  };
};

export type DiscordModalInteractionResponsePayload = {
  type: 9;
  data: {
    custom_id: string;
    title: string;
    components: Array<{
      type: 1;
      components: [DiscordTextInputComponent];
    }>;
  };
};

export function formatDiscordReplyText(value: string) {
  const normalized = value
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .trim();

  if (normalized.length <= DISCORD_REPLY_CONTENT_LIMIT) {
    return normalized;
  }

  return `${normalized.slice(0, DISCORD_REPLY_CONTENT_LIMIT - 1).trimEnd()}…`;
}

export function buildDiscordCreateMessagePayload(args: {
  content: string;
  replyToMessageId?: string | null;
  components?: DiscordActionRowComponent[];
}): DiscordCreateMessagePayload {
  return {
    content: formatDiscordReplyText(args.content),
    allowed_mentions: { parse: [] },
    ...(args.components?.length ? { components: args.components } : {}),
    ...(args.replyToMessageId
      ? {
          message_reference: {
            message_id: args.replyToMessageId,
            fail_if_not_exists: false as const,
          },
        }
      : {}),
  };
}

export function buildDiscordInteractionResponsePayload(args: {
  content: string;
  components?: DiscordActionRowComponent[];
}): DiscordInteractionResponsePayload {
  return {
    type: 4,
    data: {
      content: formatDiscordReplyText(args.content),
      allowed_mentions: { parse: [] },
      ...(args.components?.length ? { components: args.components } : {}),
    },
  };
}

export function buildDiscordModalInteractionResponsePayload(args: {
  customId: string;
  title: string;
  components: Array<{
    type: 1;
    components: [DiscordTextInputComponent];
  }>;
}): DiscordModalInteractionResponsePayload {
  return {
    type: 9,
    data: {
      custom_id: args.customId,
      title: args.title,
      components: args.components,
    },
  };
}
