// ════════════════════════════════════════════════════════════════════════════
// Gmail Sync Client
// Fetches emails from Gmail API matching client domains
// ════════════════════════════════════════════════════════════════════════════

import type { EmailMessage } from "@/types/integration";
import { fetchGmailMessage } from "./gmail-message";

const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me";

type GmailMessageListResponse = {
  messages?: { id: string; threadId: string }[];
  nextPageToken?: string;
  resultSizeEstimate?: number;
};

export type GmailSyncOptions = {
  accessToken: string;
  clientDomains: string[];
  lastSyncAt?: string | null;
  maxResults?: number;
};

export type GmailSyncResult = {
  success: boolean;
  emails: EmailMessage[];
  errors: string[];
  nextSyncCursor?: string;
};

/**
 * Fetch emails from Gmail matching client domains
 */
export async function fetchGmailEmails(
  options: GmailSyncOptions
): Promise<GmailSyncResult> {
  const {
    accessToken,
    clientDomains,
    lastSyncAt,
    maxResults = 50,
  } = options;

  const errors: string[] = [];
  const emails: EmailMessage[] = [];

  try {
    // Build search query for emails from/to client domains
    const domainQueries = clientDomains.map(
      (domain) => `(from:${domain} OR to:${domain})`
    );
    let query = domainQueries.join(" OR ");

    // Add date filter if lastSyncAt provided
    if (lastSyncAt) {
      const afterDate = new Date(lastSyncAt);
      // Gmail uses epoch seconds for after: query
      const afterEpoch = Math.floor(afterDate.getTime() / 1000);
      query = `(${query}) after:${afterEpoch}`;
    }

    // List messages matching query
    const listUrl = new URL(`${GMAIL_API_BASE}/messages`);
    listUrl.searchParams.set("q", query);
    listUrl.searchParams.set("maxResults", String(maxResults));

    const listResponse = await fetch(listUrl.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!listResponse.ok) {
      const errorText = await listResponse.text();
      return {
        success: false,
        emails: [],
        errors: [`Failed to list messages: ${listResponse.status} - ${errorText}`],
      };
    }

    const listData: GmailMessageListResponse = await listResponse.json();

    if (!listData.messages || listData.messages.length === 0) {
      return { success: true, emails: [], errors: [] };
    }

    // Fetch each message
    for (const msg of listData.messages) {
      try {
        const email = await fetchGmailMessage(accessToken, msg.id);
        if (email) {
          emails.push(email);
        }
      } catch (error) {
        errors.push(`Failed to fetch message ${msg.id}: ${error}`);
      }
    }

    return {
      success: true,
      emails,
      errors,
    };
  } catch (error) {
    return {
      success: false,
      emails: [],
      errors: [`Gmail sync failed: ${error}`],
    };
  }
}

/**
 * Check if email is from/to a client domain
 */
export function matchesClientDomain(
  email: EmailMessage,
  clientDomains: string[]
): boolean {
  const domains = clientDomains.map((d) => d.toLowerCase());

  const fromDomain = email.from.email.split("@")[1]?.toLowerCase();
  if (fromDomain && domains.includes(fromDomain)) {
    return true;
  }

  for (const to of email.to) {
    const toDomain = to.email.split("@")[1]?.toLowerCase();
    if (toDomain && domains.includes(toDomain)) {
      return true;
    }
  }

  return false;
}
