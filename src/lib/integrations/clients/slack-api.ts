import { getLogger } from "@/lib/observability/logger";

const SLACK_API_BASE = "https://slack.com/api";

type SlackConversationsHistoryResponse = {
  ok: boolean;
  messages?: SlackMessage[];
  has_more?: boolean;
  response_metadata?: { next_cursor?: string };
  error?: string;
};

type SlackConversationsListResponse = {
  ok: boolean;
  channels?: SlackChannel[];
  response_metadata?: { next_cursor?: string };
  error?: string;
};

export type SlackMessage = {
  type: string;
  user?: string;
  text: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
};

type SlackChannel = {
  id: string;
  name: string;
  is_channel: boolean;
  is_group: boolean;
  is_private: boolean;
  is_member: boolean;
};

type SlackUserInfo = {
  ok: boolean;
  user?: {
    id: string;
    name: string;
    real_name?: string;
    profile?: {
      image_72?: string;
      display_name?: string;
    };
  };
  error?: string;
};

const userCache = new Map<string, { name: string; avatar?: string }>();

export async function fetchChannelHistory(accessToken: string, channelId: string, oldest?: string, limit: number = 100): Promise<SlackMessage[]> {
  const url = new URL(`${SLACK_API_BASE}/conversations.history`);
  url.searchParams.set("channel", channelId);
  url.searchParams.set("limit", String(limit));
  if (oldest) {
    url.searchParams.set("oldest", oldest);
  }

  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data: SlackConversationsHistoryResponse = await response.json();

  if (!data.ok) {
    throw new Error(data.error || "Failed to fetch channel history");
  }

  return data.messages || [];
}

export async function getChannelName(accessToken: string, channelId: string): Promise<string | undefined> {
  try {
    const url = new URL(`${SLACK_API_BASE}/conversations.info`);
    url.searchParams.set("channel", channelId);

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    return data.ok ? data.channel?.name : undefined;
  } catch {
    return undefined;
  }
}

export async function getUserInfo(accessToken: string, userId: string): Promise<{ name: string; avatar?: string } | null> {
  if (userCache.has(userId)) {
    return userCache.get(userId)!;
  }

  try {
    const url = new URL(`${SLACK_API_BASE}/users.info`);
    url.searchParams.set("user", userId);

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data: SlackUserInfo = await response.json();

    if (data.ok && data.user) {
      const info = {
        name: data.user.profile?.display_name || data.user.real_name || data.user.name,
        avatar: data.user.profile?.image_72,
      };
      userCache.set(userId, info);
      return info;
    }
  } catch {
    // Ignore errors, return null.
  }

  return null;
}

export async function listSlackChannels(accessToken: string): Promise<{ id: string; name: string; isPrivate: boolean }[]> {
  const channels: { id: string; name: string; isPrivate: boolean }[] = [];
  let cursor: string | undefined;

  do {
    const url = new URL(`${SLACK_API_BASE}/conversations.list`);
    url.searchParams.set("types", "public_channel,private_channel");
    url.searchParams.set("exclude_archived", "true");
    url.searchParams.set("limit", "200");
    if (cursor) {
      url.searchParams.set("cursor", cursor);
    }

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data: SlackConversationsListResponse = await response.json();

    if (!data.ok) {
      getLogger({ component: "integrations.slack" }).warn({ error: data.error ?? "unknown_error" }, "Failed to list Slack channels");
      break;
    }

    for (const channel of data.channels || []) {
      if (channel.is_member) {
        channels.push({
          id: channel.id,
          name: channel.name,
          isPrivate: channel.is_private,
        });
      }
    }

    cursor = data.response_metadata?.next_cursor;
  } while (cursor);

  return channels;
}

export async function getSlackTeamInfo(accessToken: string): Promise<{ id: string; name: string } | null> {
  try {
    const response = await fetch(`${SLACK_API_BASE}/team.info`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    if (data.ok) {
      return { id: data.team.id, name: data.team.name };
    }
  } catch {
    // Ignore.
  }

  return null;
}
