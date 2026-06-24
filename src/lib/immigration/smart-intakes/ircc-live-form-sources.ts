import { JSDOM } from "jsdom";

export const IRCC_APPLICATION_FORMS_INDEX_URL = "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides.html";
const IRCC_FETCH_TIMEOUT_MS = 30_000;

export type LiveIrccFormIndexEntry = {
  formCode: string;
  title: string;
  pageUrl: string;
  dateModified: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeFormCode(value: string) {
  return normalizeWhitespace(
    value
      .replace(/\(\d+\)\s*$/, "")
      .replace(/\s+/g, " ")
      .toUpperCase(),
  );
}

function buildLooseFormCodeKey(value: string) {
  return normalizeFormCode(value).replace(/[^A-Z0-9]+/g, "");
}

export function parseLiveIrccFormsIndex(args: {
  html: string;
  baseUrl?: string;
}) {
  const dom = new JSDOM(args.html, {
    url: args.baseUrl ?? IRCC_APPLICATION_FORMS_INDEX_URL,
  });

  const entries: LiveIrccFormIndexEntry[] = [];
  dom.window.document.querySelectorAll("tr").forEach((row) => {
    const cells = row.querySelectorAll("td");
    if (cells.length < 2) {
      return;
    }

    const code = readString(cells[0]?.textContent);
    const link = cells[1]?.querySelector("a[href]");
    const title = readString(link?.textContent);
    const href = link?.getAttribute("href");
    if (!code || !title || !href) {
      return;
    }

    entries.push({
      formCode: normalizeFormCode(code),
      title,
      pageUrl: new URL(href, dom.window.location.href).toString(),
      dateModified: readString(cells[2]?.textContent),
    });
  });

  return entries;
}

export function extractPdfLinksFromIrccFormPage(args: {
  html: string;
  pageUrl: string;
}) {
  const dom = new JSDOM(args.html, { url: args.pageUrl });
  const links = [...dom.window.document.querySelectorAll<HTMLAnchorElement>("a[href]")].map((anchor) => ({
    label: normalizeWhitespace(anchor.textContent ?? ""),
    href: anchor.href,
  }));

  return links.filter((link) => /\.pdf($|[?#])/i.test(link.href));
}

export async function loadLiveIrccFormsIndex() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IRCC_FETCH_TIMEOUT_MS);
  const response = await fetch(IRCC_APPLICATION_FORMS_INDEX_URL, {
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeout);
  });
  if (!response.ok) {
    throw new Error(`Failed to load the live IRCC forms index (${response.status}).`);
  }

  const html = await response.text();
  return parseLiveIrccFormsIndex({
    html,
    baseUrl: IRCC_APPLICATION_FORMS_INDEX_URL,
  });
}

export async function resolveLiveIrccFormPage(args: {
  formCode: string;
}) {
  const entries = await loadLiveIrccFormsIndex();
  const normalizedFormCode = normalizeFormCode(args.formCode);
  const exact = entries.find((entry) => entry.formCode === normalizedFormCode);
  if (exact) {
    return exact;
  }

  const looseTarget = buildLooseFormCodeKey(args.formCode);
  return entries.find((entry) => buildLooseFormCodeKey(entry.formCode) === looseTarget) ?? null;
}

export async function resolvePrimaryPdfLinkForLiveIrccForm(args: {
  formPageUrl: string;
  preferredFormCode?: string | null;
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IRCC_FETCH_TIMEOUT_MS);
  const response = await fetch(args.formPageUrl, {
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeout);
  });
  if (!response.ok) {
    throw new Error(`Failed to load ${args.formPageUrl} (${response.status}).`);
  }

  const html = await response.text();
  const pdfLinks = extractPdfLinksFromIrccFormPage({
    html,
    pageUrl: args.formPageUrl,
  });

  if (pdfLinks.length === 0) {
    return null;
  }

  const normalizedFormCode = readString(args.preferredFormCode)?.toUpperCase() ?? null;
  if (normalizedFormCode) {
    const directMatch = pdfLinks.find((link) => link.label.toUpperCase().includes(normalizedFormCode));
    if (directMatch) {
      return directMatch;
    }
  }

  return pdfLinks[0] ?? null;
}
