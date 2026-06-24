type NotionSearchResult = {
  object: "page" | "database";
  id: string;
  url?: string;
  last_edited_time?: string;
  created_time?: string;
  icon?: { type?: string; emoji?: string };
  properties?: Record<string, unknown>;
  title?: Array<{ plain_text?: string }>;
  description?: Array<{ plain_text?: string }>;
};

type NotionBlock = {
  type: string;
  [key: string]: unknown;
};

export type NotionSyncItem = {
  id: string;
  objectType: "page" | "database";
  title: string;
  url?: string;
  lastEditedTime?: string;
  content: string;
  sourceData: Record<string, unknown>;
};

const NOTION_VERSION = "2026-03-11";

function notionHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "Notion-Version": NOTION_VERSION,
  };
}

async function notionRequest<T>(
  accessToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`https://api.notion.com${path}`, {
    ...init,
    headers: {
      ...notionHeaders(accessToken),
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Notion request failed (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<T>;
}

function extractRichTextText(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return "";
      return "plain_text" in item && typeof item.plain_text === "string" ? item.plain_text : "";
    })
    .filter(Boolean)
    .join(" ");
}

function extractTitle(result: NotionSearchResult): string {
  if (result.object === "database") {
    return extractRichTextText(result.title) || `Database ${result.id.slice(0, 8)}`;
  }

  const titleProp = Object.values(result.properties || {}).find((property) => (
    property && typeof property === "object" && "type" in property && (property as { type?: string }).type === "title"
  ));

  if (titleProp && typeof titleProp === "object" && "title" in titleProp) {
    const text = extractRichTextText((titleProp as { title?: unknown }).title);
    if (text) return text;
  }

  return `Page ${result.id.slice(0, 8)}`;
}

function normalizeSourceIds(sourceIds?: string[]): string[] {
  if (!sourceIds?.length) return [];

  return Array.from(new Set(sourceIds
    .map((item) => {
      const trimmed = item.trim();
      if (!trimmed) return "";
      const match = trimmed.match(/[0-9a-f]{32}/i);
      if (match) {
        const raw = match[0].toLowerCase();
        return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
      }
      return trimmed;
    })
    .filter(Boolean)));
}

function flattenBlockText(block: NotionBlock): string {
  const value = block[block.type];
  if (!value || typeof value !== "object") return "";

  if ("rich_text" in value) {
    return extractRichTextText((value as { rich_text?: unknown }).rich_text);
  }

  if ("caption" in value) {
    return extractRichTextText((value as { caption?: unknown }).caption);
  }

  return "";
}

async function fetchPageContent(accessToken: string, pageId: string): Promise<string> {
  const lines: string[] = [];
  let cursor: string | undefined;

  do {
    const page = await notionRequest<{
      results: NotionBlock[];
      has_more?: boolean;
      next_cursor?: string | null;
    }>(accessToken, `/v1/blocks/${pageId}/children?page_size=50${cursor ? `&start_cursor=${cursor}` : ""}`);

    for (const block of page.results || []) {
      const text = flattenBlockText(block);
      if (text) lines.push(text);
    }

    cursor = page.has_more ? (page.next_cursor || undefined) : undefined;
  } while (cursor && lines.length < 80);

  return lines.join("\n").trim();
}

export async function fetchNotionSyncItems(accessToken: string, options?: {
  sourceIds?: string[];
  lastSyncedAt?: string | null;
}): Promise<NotionSyncItem[]> {
  const sourceIds = normalizeSourceIds(options?.sourceIds);
  const seen = new Set<string>();
  const results: NotionSyncItem[] = [];

  const appendItem = async (result: NotionSearchResult) => {
    if (seen.has(result.id)) return;
    seen.add(result.id);

    const title = extractTitle(result);
    const lastEditedTime = result.last_edited_time || result.created_time;
    if (options?.lastSyncedAt && lastEditedTime && new Date(lastEditedTime) <= new Date(options.lastSyncedAt)) {
      return;
    }

    let content = "";
    if (result.object === "page") {
      content = await fetchPageContent(accessToken, result.id);
    } else {
      content = extractRichTextText(result.description);
    }

    results.push({
      id: result.id,
      objectType: result.object,
      title,
      url: result.url,
      lastEditedTime,
      content: content || title,
      sourceData: {
        title,
        url: result.url,
        notionObject: result.object,
        lastEditedTime,
      },
    });
  };

  if (sourceIds.length > 0) {
    for (const sourceId of sourceIds) {
      try {
        const page = await notionRequest<NotionSearchResult>(accessToken, `/v1/pages/${sourceId}`);
        await appendItem({ ...page, object: "page" });
        continue;
      } catch {
        const database = await notionRequest<NotionSearchResult>(accessToken, `/v1/databases/${sourceId}`);
        await appendItem({ ...database, object: "database" });
      }
    }
    return results;
  }

  let cursor: string | undefined;
  do {
    const response = await notionRequest<{
      results: NotionSearchResult[];
      has_more?: boolean;
      next_cursor?: string | null;
    }>(accessToken, "/v1/search", {
      method: "POST",
      body: JSON.stringify({
        page_size: 20,
        sort: {
          direction: "descending",
          timestamp: "last_edited_time",
        },
        ...(cursor ? { start_cursor: cursor } : {}),
      }),
    });

    for (const result of response.results || []) {
      if (result.object !== "page" && result.object !== "database") continue;
      await appendItem(result);
      if (results.length >= 20) return results;
    }

    cursor = response.has_more ? (response.next_cursor || undefined) : undefined;
  } while (cursor && results.length < 20);

  return results;
}
