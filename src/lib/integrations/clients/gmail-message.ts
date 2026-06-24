import type { EmailAddress, EmailMessage } from "@/types/integration";
import { getLogger } from "@/lib/observability/logger";

const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me";

type GmailMessage = {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: { name: string; value: string }[];
    parts?: GmailPart[];
    body?: { data?: string; size: number };
    mimeType: string;
  };
  internalDate: string;
};

type GmailPart = {
  mimeType: string;
  body: { data?: string; size: number };
  parts?: GmailPart[];
};

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function parseEmailAddress(header: string): EmailAddress {
  const match = header.match(/^(?:"?([^"<]*)"?\s*)?<?([^>]+)>?$/);
  if (match) {
    return {
      email: match[2].trim(),
      name: match[1]?.trim() || undefined,
    };
  }
  return { email: header.trim() };
}

function parseEmailAddresses(header: string): EmailAddress[] {
  const addresses: EmailAddress[] = [];
  let current = "";
  let inQuotes = false;

  for (const char of header) {
    if (char === '"') {
      inQuotes = !inQuotes;
      current += char;
    } else if (char === "," && !inQuotes) {
      if (current.trim()) {
        addresses.push(parseEmailAddress(current.trim()));
      }
      current = "";
    } else {
      current += char;
    }
  }

  if (current.trim()) {
    addresses.push(parseEmailAddress(current.trim()));
  }

  return addresses;
}

function extractBodyFromParts(parts: GmailPart[], result: { plain?: string; html?: string }): void {
  for (const part of parts) {
    if (part.mimeType === "text/plain" && part.body?.data) {
      result.plain = decodeBase64Url(part.body.data);
    } else if (part.mimeType === "text/html" && part.body?.data) {
      result.html = decodeBase64Url(part.body.data);
    } else if (part.parts) {
      extractBodyFromParts(part.parts, result);
    }
  }
}

function extractBody(payload: GmailMessage["payload"]): { plain?: string; html?: string } {
  const result: { plain?: string; html?: string } = {};

  if (payload.body?.data) {
    const content = decodeBase64Url(payload.body.data);
    if (payload.mimeType === "text/plain") {
      result.plain = content;
    } else if (payload.mimeType === "text/html") {
      result.html = content;
    }
  }

  if (payload.parts) {
    extractBodyFromParts(payload.parts, result);
  }

  return result;
}

export async function fetchGmailMessage(accessToken: string, messageId: string): Promise<EmailMessage | null> {
  const url = `${GMAIL_API_BASE}/messages/${messageId}?format=full`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    getLogger({ component: "integrations.gmail" }).warn(
      { messageId, statusCode: response.status },
      "Failed to fetch Gmail message",
    );
    return null;
  }

  const message: GmailMessage = await response.json();
  const headers = message.payload.headers;
  const getHeader = (name: string): string =>
    headers.find((header) => header.name.toLowerCase() === name.toLowerCase())?.value || "";

  const from = parseEmailAddress(getHeader("From"));
  const to = parseEmailAddresses(getHeader("To"));
  const ccHeader = getHeader("Cc");
  const cc = ccHeader ? parseEmailAddresses(ccHeader) : undefined;
  const body = extractBody(message.payload);

  return {
    id: message.id,
    threadId: message.threadId,
    subject: getHeader("Subject"),
    from,
    to,
    cc,
    date: new Date(parseInt(message.internalDate)).toISOString(),
    snippet: message.snippet,
    body: body.plain || body.html || message.snippet,
    bodyHtml: body.html,
  };
}
