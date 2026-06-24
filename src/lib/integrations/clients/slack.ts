import type { ChatMessage } from "@/types/integration";
import {
  fetchChannelHistory,
  getChannelName,
  getUserInfo,
} from "./slack-api";

export type SlackSyncOptions = {
  accessToken: string;
  channelIds: string[];
  lastSyncAt?: string | null;
  maxMessagesPerChannel?: number;
};

export type SlackSyncResult = {
  success: boolean;
  messages: ChatMessage[];
  errors: string[];
};
export { getSlackTeamInfo, listSlackChannels } from "./slack-api";

export async function fetchSlackMessages(options: SlackSyncOptions): Promise<SlackSyncResult> {
  const {
    accessToken,
    channelIds,
    lastSyncAt,
    maxMessagesPerChannel = 100,
  } = options;

  const errors: string[] = [];
  const messages: ChatMessage[] = [];
  const oldest = lastSyncAt
    ? String(Math.floor(new Date(lastSyncAt).getTime() / 1000))
    : undefined;

  for (const channelId of channelIds) {
    try {
      const channelMessages = await fetchChannelHistory(accessToken, channelId, oldest, maxMessagesPerChannel);
      const channelName = await getChannelName(accessToken, channelId);

      for (const msg of channelMessages) {
        if (msg.type !== "message" || !msg.user) continue;
        const userInfo = await getUserInfo(accessToken, msg.user);

        messages.push({
          id: msg.ts,
          channelId,
          channelName,
          author: {
            id: msg.user,
            name: userInfo?.name || msg.user,
            avatar: userInfo?.avatar,
          },
          content: msg.text,
          timestamp: new Date(parseFloat(msg.ts) * 1000).toISOString(),
          threadId: msg.thread_ts,
          replyCount: msg.reply_count,
        });
      }
    } catch (error) {
      errors.push(`Failed to fetch channel ${channelId}: ${error}`);
    }
  }

  return {
    success: errors.length === 0,
    messages,
    errors,
  };
}
