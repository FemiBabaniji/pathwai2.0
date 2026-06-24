export type ResolvedContextSource = {
  fileRef: string;
  kind: "pdf" | "html" | "text" | "unsupported";
  contentType: string | null;
  title: string | null;
  extractedText: string;
};

const CONTEXT_SOURCE_FETCH_TIMEOUT_MS = 8_000;

function normalizeWhitespace(value: string) {
  return value
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ ]{2,}/g, " ")
    .trim();
}

function stripHtml(html: string) {
  return normalizeWhitespace(
    html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<\/(p|div|h[1-6]|li|tr|br|section|article)[^>]*>/gi, "\n")
      .replace(/<(br|hr)[^>]*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'"),
  );
}

function titleFromHtml(html: string) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1] ? normalizeWhitespace(match[1]) : null;
}

async function extractPdfText(bytes: Uint8Array) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: bytes });
  const textResult = await parser.getText();
  const text = normalizeWhitespace(
    textResult.pages.map((page: { text: string }) => page.text).join("\n\n") || textResult.text || "",
  );
  await parser.destroy();
  return text;
}

export async function resolvePortfolioContextSource(fileRef: string): Promise<ResolvedContextSource | null> {
  let parsed: URL;

  try {
    parsed = new URL(fileRef);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const response = await fetch(parsed.toString(), {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; CoArrayBot/1.0; +http://localhost:3000)",
      Accept: "text/html,application/pdf,text/plain,application/xhtml+xml;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(CONTEXT_SOURCE_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    return null;
  }

  const contentType = response.headers.get("content-type");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const looksLikePdf = contentType?.includes("pdf") || parsed.pathname.toLowerCase().endsWith(".pdf");
  const looksLikeOfficeDocument = (
    contentType?.includes("word")
    || contentType?.includes("wordprocessingml")
    || contentType?.includes("presentation")
    || contentType?.includes("powerpoint")
    || contentType?.includes("spreadsheet")
    || contentType?.includes("excel")
    || /\.(doc|docx|ppt|pptx|xls|xlsx)$/i.test(parsed.pathname)
  );

  if (looksLikePdf) {
    const extractedText = await extractPdfText(bytes).catch(() => "");
    if (!extractedText) return null;

    return {
      fileRef,
      kind: "pdf",
      contentType,
      title: parsed.pathname.split("/").filter(Boolean).pop() ?? null,
      extractedText: extractedText.slice(0, 12000),
    };
  }

  if (looksLikeOfficeDocument) {
    return {
      fileRef,
      kind: "unsupported",
      contentType,
      title: parsed.pathname.split("/").filter(Boolean).pop() ?? null,
      extractedText: "",
    };
  }

  const rawText = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  const isHtml = contentType?.includes("html") || rawText.includes("<html") || rawText.includes("<body");
  const extractedText = (isHtml ? stripHtml(rawText) : normalizeWhitespace(rawText)).slice(0, 12000);

  if (!extractedText) return null;

  return {
    fileRef,
    kind: isHtml ? "html" : "text",
    contentType,
    title: isHtml ? titleFromHtml(rawText) : parsed.pathname.split("/").filter(Boolean).pop() ?? null,
    extractedText,
  };
}
