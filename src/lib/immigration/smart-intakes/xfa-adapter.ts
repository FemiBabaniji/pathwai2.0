import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib";
import type {
  JsonRecord,
  SmartIntakeFormTemplateVersion,
  SmartIntakeGenerationFieldWrite,
  SmartIntakeRenderArtifact,
} from "./types";

const DEFAULT_FORM_ASSET_BUCKET = "immigration-form-assets";
const XFA_DATASETS_NAMESPACE = "http://www.xfa.org/schema/xfa-data/1.0/";
const PYTHON_XFA_RUNTIME_PACKAGES = [
  "pikepdf==10.5.1",
  "lxml==6.1.0",
  "PyMuPDF==1.26.5",
] as const;

type StorageCapableDb = Pick<SupabaseClient, "storage">;
type StorageLocator = {
  bucket: string;
  path: string;
};

type XmlEncoding = "utf-8" | "utf-16le" | "utf-16be";
type XfaAdapterProvider = "pdf-lib-xfa" | "python-pikepdf-xfa";

type XfaXmlNode = {
  name: string;
  children: XfaXmlNode[];
  text?: string;
};

export type SmartIntakeBinaryArtifact = {
  formTemplateVersionId: string;
  formCode: string;
  title: string;
  outputType: "pdf" | "preview_page_image";
  label: string;
  fileName: string;
  contentType: string;
  bytes: Uint8Array;
  outputJson: JsonRecord;
  contentSha256: string;
};

type PreviewPageImageManifestEntry = {
  pageNumber: number;
  fileName: string;
  width: number | null;
  height: number | null;
};

type FillXfaPdfResult = {
  bytes: Uint8Array;
  adapterProvider: XfaAdapterProvider;
};

let cachedPythonExecutable: string | null | undefined;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function sanitizeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.-]+/g, "_").replace(/^_+|_+$/g, "") || "smart-intake";
}

function parseStorageLocator(args: {
  storagePath: string;
  bucketHint?: string | null;
}): StorageLocator {
  const storagePath = args.storagePath.trim();
  const bucketHint = readString(args.bucketHint);

  if (storagePath.startsWith("storage://")) {
    const withoutScheme = storagePath.slice("storage://".length);
    const slashIndex = withoutScheme.indexOf("/");
    if (slashIndex <= 0) {
      return {
        bucket: bucketHint ?? DEFAULT_FORM_ASSET_BUCKET,
        path: withoutScheme.replace(/^\/+/, ""),
      };
    }

    return {
      bucket: withoutScheme.slice(0, slashIndex),
      path: withoutScheme.slice(slashIndex + 1).replace(/^\/+/, ""),
    };
  }

  if (/^https?:\/\//i.test(storagePath) || storagePath.startsWith("/storage/")) {
    const parsed = new URL(storagePath, "http://localhost");
    const segments = parsed.pathname.split("/").filter(Boolean);
    const objectIndex = segments.findIndex((segment) => segment === "object");
    if (objectIndex >= 0 && segments.length > objectIndex + 2) {
      const bucket = segments[objectIndex + 2];
      const path = segments.slice(objectIndex + 3).join("/");
      if (bucket && path) {
        return { bucket, path };
      }
    }
  }

  const colonIndex = storagePath.indexOf(":");
  if (colonIndex > 0 && !storagePath.startsWith("engagements/")) {
    return {
      bucket: storagePath.slice(0, colonIndex),
      path: storagePath.slice(colonIndex + 1).replace(/^\/+/, ""),
    };
  }

  return {
    bucket: bucketHint ?? DEFAULT_FORM_ASSET_BUCKET,
    path: storagePath.replace(/^\/+/, ""),
  };
}

async function downloadStorageBytes(args: {
  db: StorageCapableDb;
  locator: StorageLocator;
}) {
  const { data, error } = await args.db.storage
    .from(args.locator.bucket)
    .download(args.locator.path);

  if (error || !data) {
    throw new Error(error?.message || `Failed to download form asset ${args.locator.bucket}/${args.locator.path}.`);
  }

  return new Uint8Array(await data.arrayBuffer());
}

function detectXmlEncoding(bytes: Uint8Array) {
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return {
      encoding: "utf-16be" as const,
      hasBom: true,
    };
  }

  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return {
      encoding: "utf-16le" as const,
      hasBom: true,
    };
  }

  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return {
      encoding: "utf-8" as const,
      hasBom: true,
    };
  }

  const probe = Buffer.from(bytes.slice(0, Math.min(bytes.length, 256))).toString("utf8");
  const declared = probe.match(/encoding=["']([^"']+)["']/i)?.[1]?.toLowerCase() ?? null;
  if (declared === "utf-16" || declared === "utf-16le") {
    return {
      encoding: "utf-16le" as const,
      hasBom: false,
    };
  }
  if (declared === "utf-16be") {
    return {
      encoding: "utf-16be" as const,
      hasBom: false,
    };
  }

  return {
    encoding: "utf-8" as const,
    hasBom: false,
  };
}

function decodeXml(bytes: Uint8Array) {
  const { encoding, hasBom } = detectXmlEncoding(bytes);

  if (encoding === "utf-16be") {
    const view = Buffer.from(bytes.slice(hasBom ? 2 : 0));
    const swapped = Buffer.alloc(view.length);
    for (let index = 0; index < view.length; index += 2) {
      swapped[index] = view[index + 1] ?? 0;
      swapped[index + 1] = view[index];
    }
    return {
      encoding,
      hasBom,
      text: swapped.toString("utf16le"),
    };
  }

  const text = Buffer.from(bytes.slice(hasBom && encoding === "utf-8" ? 3 : hasBom ? 2 : 0)).toString(
    encoding === "utf-8" ? "utf8" : "utf16le",
  );

  return {
    encoding,
    hasBom,
    text,
  };
}

function encodeXml(args: {
  text: string;
  encoding: XmlEncoding;
  hasBom: boolean;
}) {
  if (args.encoding === "utf-16be") {
    const utf16le = Buffer.from(args.text, "utf16le");
    const swapped = Buffer.alloc(utf16le.length + (args.hasBom ? 2 : 0));
    let offset = 0;
    if (args.hasBom) {
      swapped[0] = 0xfe;
      swapped[1] = 0xff;
      offset = 2;
    }

    for (let index = 0; index < utf16le.length; index += 2) {
      swapped[offset + index] = utf16le[index + 1] ?? 0;
      swapped[offset + index + 1] = utf16le[index];
    }
    return new Uint8Array(swapped);
  }

  if (args.encoding === "utf-16le") {
    const prefix = args.hasBom ? Buffer.from([0xff, 0xfe]) : Buffer.alloc(0);
    return new Uint8Array(Buffer.concat([prefix, Buffer.from(args.text, "utf16le")]));
  }

  const prefix = args.hasBom ? Buffer.from([0xef, 0xbb, 0xbf]) : Buffer.alloc(0);
  return new Uint8Array(Buffer.concat([prefix, Buffer.from(args.text, "utf8")]));
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function ensureChildNode(args: {
  parent: XfaXmlNode;
  name: string;
  index: number;
}) {
  const matches = args.parent.children.filter((child) => child.name === args.name);
  while (matches.length <= args.index) {
    const child: XfaXmlNode = {
      name: args.name,
      children: [],
    };
    args.parent.children.push(child);
    matches.push(child);
  }

  return matches[args.index]!;
}

function normalizeDatasetSegments(datasetPath: string) {
  return datasetPath
    .replace(/^\$record\/?/i, "")
    .replace(/^xfa:data\/?/i, "")
    .replace(/^data\/?/i, "")
    .replace(/^\/+/, "")
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      const match = segment.match(/^([^\[]+)(?:\[(\d+)\])?$/);
      return {
        name: match?.[1] ?? segment,
        index: match?.[2] ? Number.parseInt(match[2], 10) : 0,
      };
    });
}

function buildDatasetsInnerXml(fieldWrites: readonly SmartIntakeGenerationFieldWrite[]) {
  const root: XfaXmlNode = {
    name: "$root",
    children: [],
  };

  fieldWrites
    .filter((write) => readString(write.datasetPath))
    .forEach((write) => {
      const datasetPath = readString(write.datasetPath);
      if (!datasetPath) {
        return;
      }

      const segments = normalizeDatasetSegments(datasetPath);
      if (segments.length === 0) {
        return;
      }

      let cursor = root;
      segments.forEach((segment, index) => {
        cursor = ensureChildNode({
          parent: cursor,
          name: segment.name,
          index: segment.index,
        });

        if (index === segments.length - 1) {
          cursor.text = write.value;
        }
      });
    });

  const renderNode = (node: XfaXmlNode): string => {
    const childrenXml = node.children.map(renderNode).join("");
    const textXml = childrenXml.length === 0 ? escapeXml(node.text ?? "") : "";
    return `<${node.name}>${textXml}${childrenXml}</${node.name}>`;
  };

  return root.children.map(renderNode).join("");
}

function replaceDatasetsPacketXml(args: {
  existingXml: string | null;
  fieldWrites: readonly SmartIntakeGenerationFieldWrite[];
}) {
  const bodyXml = buildDatasetsInnerXml(args.fieldWrites);
  const fallback = `<?xml version="1.0" encoding="UTF-8"?><xfa:datasets xmlns:xfa="${XFA_DATASETS_NAMESPACE}"><xfa:data>${bodyXml}</xfa:data></xfa:datasets>`;

  if (!args.existingXml) {
    return fallback;
  }

  const datasetsMatch = args.existingXml.match(/([\s\S]*?<([A-Za-z0-9:_-]*datasets)\b[^>]*>)([\s\S]*?)(<\/\2>[\s\S]*)/i);
  if (!datasetsMatch) {
    return fallback;
  }

  const datasetsOpen = datasetsMatch[1];
  const datasetsInner = datasetsMatch[3];
  const datasetsClose = datasetsMatch[4];
  const dataMatch = datasetsInner.match(/(<([A-Za-z0-9:_-]*data)\b[^>]*>)([\s\S]*?)(<\/\2>)/i);

  if (!dataMatch) {
    return `${datasetsOpen}${bodyXml}${datasetsClose}`;
  }

  return `${datasetsOpen}${dataMatch[1]}${bodyXml}${dataMatch[4]}${datasetsClose}`;
}

function copyStreamDictEntries(stream: PDFRawStream) {
  const dict: Record<string, PDFObject> = {};
  stream.dict.entries().forEach(([key, value]) => {
    const name = key.decodeText();
    if (name === "Length" || name === "Filter" || name === "DecodeParms") {
      return;
    }
    dict[name] = value;
  });
  return dict;
}

function findXfaDatasetsEntry(xfaArray: PDFArray) {
  for (let index = 0; index < xfaArray.size() - 1; index += 2) {
    const packetName = xfaArray.lookupMaybe(index, PDFString, PDFHexString)?.decodeText()?.toLowerCase() ?? null;
    if (packetName === "datasets") {
      return {
        index: index + 1,
        ref: xfaArray.get(index + 1) instanceof PDFRef ? xfaArray.get(index + 1) as PDFRef : null,
        stream: xfaArray.lookup(index + 1, PDFRawStream),
      };
    }
  }

  return null;
}

function findXfaPacketInsertionIndex(xfaArray: PDFArray) {
  for (let index = 0; index < xfaArray.size() - 1; index += 2) {
    const packetName = xfaArray.lookupMaybe(index, PDFString, PDFHexString)?.decodeText()?.toLowerCase() ?? null;
    if (packetName === "postamble" || packetName === "</xdp:xdp>") {
      return index;
    }
  }

  return xfaArray.size();
}

function extractFieldWritesForVersion(args: {
  formTemplateVersionId: string;
  artifacts: readonly SmartIntakeRenderArtifact[];
}) {
  const artifact = args.artifacts.find((entry) => (
    entry.formTemplateVersionId === args.formTemplateVersionId
    && entry.outputType === "xfa_dataset_preview"
  ));

  if (!artifact) {
    return [] as SmartIntakeGenerationFieldWrite[];
  }

  const fieldWrites = (artifact.outputJson.fieldWrites ?? []);
  if (!Array.isArray(fieldWrites)) {
    return [] as SmartIntakeGenerationFieldWrite[];
  }

  return fieldWrites
    .map((entry) => readRecord(entry))
    .filter((entry): entry is JsonRecord => Boolean(entry))
    .map((entry) => ({
      canonicalPath: readString(entry.canonicalPath) ?? "unknown",
      xfaPathTemplate: readString(entry.xfaPathTemplate) ?? "unknown",
      datasetPath: readString(entry.datasetPath),
      formatter: readString(entry.formatter),
      repeatIndexStrategy: readString(entry.repeatIndexStrategy),
      value: typeof entry.value === "string" ? entry.value : String(entry.value ?? ""),
      rawValueJson: entry.rawValueJson,
    }));
}

function buildGeneratedPdfFileName(version: SmartIntakeFormTemplateVersion) {
  const baseName = readString(version.assetFileName)?.replace(/\.pdf$/i, "")
    ?? `${version.officialFormCode}-${version.versionLabel}`;
  return `${sanitizeFileName(baseName)}-filled.pdf`;
}

function buildPreviewPageImageFileName(version: SmartIntakeFormTemplateVersion, pageNumber: number) {
  const baseName = readString(version.assetFileName)?.replace(/\.pdf$/i, "")
    ?? `${version.officialFormCode}-${version.versionLabel}`;
  return `${sanitizeFileName(baseName)}-preview-page-${pageNumber}.png`;
}

function formatCanonicalLabel(value: string) {
  return value
    .replace(/\./g, " · ")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPreviewFieldRows(version: SmartIntakeFormTemplateVersion, fieldWrites: readonly SmartIntakeGenerationFieldWrite[]) {
  const valuesByCanonicalPath = new Map<string, string[]>();
  fieldWrites.forEach((write) => {
    const nextValue = write.value.trim();
    if (!nextValue) {
      return;
    }
    const bucket = valuesByCanonicalPath.get(write.canonicalPath) ?? [];
    if (!bucket.includes(nextValue)) {
      bucket.push(nextValue);
    }
    valuesByCanonicalPath.set(write.canonicalPath, bucket);
  });

  const orderedRequirements = [...(version.bankRequirements ?? [])].sort((left, right) => left.sortOrder - right.sortOrder);
  const usedPaths = new Set<string>();
  const fields = orderedRequirements.map((requirement) => {
    usedPaths.add(requirement.canonicalIdentifier);
    return {
      canonicalPath: requirement.canonicalIdentifier,
      label: requirement.prompt,
      value: (valuesByCanonicalPath.get(requirement.canonicalIdentifier) ?? []).join("\n"),
    };
  });

  valuesByCanonicalPath.forEach((_value, canonicalPath) => {
    if (usedPaths.has(canonicalPath)) {
      return;
    }
    fields.push({
      canonicalPath,
      label: formatCanonicalLabel(canonicalPath),
      value: (valuesByCanonicalPath.get(canonicalPath) ?? []).join("\n"),
    });
  });

  return fields;
}

function buildPreviewPdfHtml(args: {
  version: SmartIntakeFormTemplateVersion;
  fieldWrites: readonly SmartIntakeGenerationFieldWrite[];
}) {
  const fields = buildPreviewFieldRows(args.version, args.fieldWrites);
  const midpoint = Math.ceil(fields.length / 2);
  const sections = [
    {
      title: "Section 1 · Applicant information",
      fields: fields.slice(0, midpoint),
    },
    {
      title: "Section 2 · Additional details",
      fields: fields.slice(midpoint),
    },
  ].filter((section) => section.fields.length > 0);
  const generatedLabel = new Intl.DateTimeFormat("en-CA", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const sectionHtml = sections.map((section) => `
    <section class="section">
      <div class="section-title">${escapeHtml(section.title)}</div>
      <div class="rows">
        ${section.fields.map((field) => {
          const displayValue = field.value.trim().length > 0 ? field.value : "— blank —";
          const lines = displayValue
            .split("\n")
            .filter((line) => line.trim().length > 0)
            .map((line) => `<div>${escapeHtml(line)}</div>`)
            .join("");
          return `
            <div class="row">
              <div class="label">${escapeHtml(field.label)}</div>
              <div class="value ${field.value.trim().length > 0 ? "" : "empty"}">${lines || "<div>— blank —</div>"}</div>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `).join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <style>
      @page { size: Letter; margin: 0.72in; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #111111;
        background: #ffffff;
        -webkit-font-smoothing: antialiased;
      }
      .page {
        border: 1px solid rgba(17,17,17,0.08);
        border-radius: 20px;
        padding: 44px 46px 32px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 24px;
        border-bottom: 1px solid rgba(17,17,17,0.08);
        padding-bottom: 20px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .brand-mark {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: #111111;
        color: #ffffff;
        display: grid;
        place-items: center;
        font-size: 22px;
        font-weight: 600;
      }
      .brand-title {
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 4px;
      }
      .brand-subtitle,
      .meta {
        font-size: 13px;
        line-height: 1.5;
        color: #666666;
      }
      .meta {
        text-align: right;
      }
      .eyebrow {
        margin: 28px 0 10px;
        text-align: center;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.22em;
        text-transform: uppercase;
        color: #666666;
      }
      .title {
        margin: 0;
        text-align: center;
        font-size: 30px;
        line-height: 1.16;
        letter-spacing: -0.03em;
        font-weight: 600;
      }
      .description {
        max-width: 540px;
        margin: 12px auto 0;
        text-align: center;
        font-size: 15px;
        line-height: 1.7;
        color: #666666;
      }
      .section {
        margin-top: 34px;
      }
      .section-title {
        margin-bottom: 12px;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
      .rows {
        border-top: 1px solid rgba(17,17,17,0.08);
      }
      .row {
        display: grid;
        grid-template-columns: 230px minmax(0, 1fr);
        gap: 24px;
        border-bottom: 1px solid rgba(17,17,17,0.08);
        padding: 12px 0;
      }
      .label {
        font-size: 12px;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #666666;
      }
      .value {
        font-size: 15px;
        line-height: 1.6;
      }
      .value.empty {
        color: #9a9a9a;
        font-style: italic;
      }
      .footer {
        margin-top: 36px;
        padding-top: 18px;
        border-top: 1px solid rgba(17,17,17,0.08);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        font-size: 13px;
        color: #666666;
      }
      .pill {
        border: 1px solid rgba(91,63,204,0.18);
        background: #f2eefc;
        color: #4a30b0;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <main class="page">
      <header class="header">
        <div class="brand">
          <div class="brand-mark">M</div>
          <div>
            <div class="brand-title">Maple Pathway</div>
            <div class="brand-subtitle">Immigration workspace · generated preview</div>
          </div>
        </div>
        <div class="meta">
          <div><strong>${escapeHtml(args.version.officialFormCode)}</strong></div>
          <div>${escapeHtml(args.version.versionLabel)}</div>
          <div>Generated ${escapeHtml(generatedLabel)}</div>
        </div>
      </header>

      <div class="eyebrow">${escapeHtml(args.version.officialFormCode)}</div>
      <h1 class="title">${escapeHtml(args.version.title)}</h1>
      <p class="description">${escapeHtml(readString(args.version.description) ?? "Generated from the Smart Intake matter bank with the latest resolved answers.")}</p>

      ${sectionHtml}

      <footer class="footer">
        <span>Maple Pathway · Prepared from Smart Intake matter-bank answers</span>
        <span class="pill">AI-assisted draft</span>
      </footer>
    </main>
  </body>
</html>`;
}

async function renderOfficialPdfPreviewPagesWithPython(args: {
  pdfBytes: Uint8Array;
}) : Promise<readonly (PreviewPageImageManifestEntry & {
  bytes: Uint8Array;
  contentSha256: string;
})[]> {
  const pythonExecutable = resolvePythonExecutable();
  if (!pythonExecutable) {
    throw new Error("No Python runtime with pikepdf, lxml, and PyMuPDF is available for PDF preview rendering.");
  }

  const helperPath = join(process.cwd(), "src", "lib", "immigration", "smart-intakes", "render_pdf_preview_pages.py");
  if (!existsSync(helperPath)) {
    throw new Error(`The PDF preview helper is missing at ${helperPath}.`);
  }

  const tempDir = await mkdtemp(join(tmpdir(), "smart-intake-pdf-preview-"));
  try {
    const sourcePath = join(tempDir, "source.pdf");
    const outputDir = join(tempDir, "pages");
    const manifestPath = join(tempDir, "manifest.json");

    await writeFile(sourcePath, args.pdfBytes);
    await mkdir(outputDir, { recursive: true });

    const result = spawnSync(
      pythonExecutable,
      [helperPath, "--source", sourcePath, "--output-dir", outputDir, "--manifest", manifestPath],
      {
        cwd: process.cwd(),
        env: buildPythonEnv(),
        encoding: "utf8",
        timeout: 120_000,
      },
    );

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      const stderr = result.stderr?.trim();
      const stdout = result.stdout?.trim();
      throw new Error(stderr || stdout || `The PDF preview helper exited with status ${result.status}.`);
    }

    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      pages?: unknown;
    };
    const pages = Array.isArray(manifest.pages) ? manifest.pages : [];

    return await Promise.all(pages
      .map((entry) => readRecord(entry))
      .map(async (entry, index) => {
        const fileName = readString(entry?.fileName) ?? `page-${index + 1}.png`;
        const pageNumber = typeof entry?.pageNumber === "number" && Number.isFinite(entry.pageNumber)
          ? entry.pageNumber
          : index + 1;
        const bytes = new Uint8Array(await readFile(join(outputDir, fileName)));
        const contentSha256 = createHash("sha256").update(bytes).digest("hex");
        return {
          pageNumber,
          fileName,
          width: typeof entry?.width === "number" && Number.isFinite(entry.width) ? entry.width : null,
          height: typeof entry?.height === "number" && Number.isFinite(entry.height) ? entry.height : null,
          bytes,
          contentSha256,
        };
      }));
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}

async function buildOfficialPdfPreviewPageArtifacts(args: {
  version: SmartIntakeFormTemplateVersion;
  filledPdfBytes: Uint8Array;
  sourcePdfContentSha256: string;
}) {
  const pages = await renderOfficialPdfPreviewPagesWithPython({
    pdfBytes: args.filledPdfBytes,
  });

  return pages.map((page) => ({
    formTemplateVersionId: args.version.id,
    formCode: args.version.officialFormCode,
    title: args.version.title,
    outputType: "preview_page_image" as const,
    label: `${args.version.officialFormCode} official preview page ${page.pageNumber}`,
    fileName: buildPreviewPageImageFileName(args.version, page.pageNumber),
    contentType: "image/png" as const,
    bytes: page.bytes,
    contentSha256: page.contentSha256,
    outputJson: {
      formCode: args.version.officialFormCode,
      versionLabel: args.version.versionLabel,
      sourceArtifactType: "pdf",
      sourcePdfContentSha256: args.sourcePdfContentSha256,
      contentSha256: page.contentSha256,
      previewKind: "official_pdf_page_image",
      pageNumber: page.pageNumber,
      width: page.width,
      height: page.height,
    },
  } satisfies SmartIntakeBinaryArtifact));
}

function buildPythonPathList() {
  const candidatePaths = [
    join(process.cwd(), "tmp", "python-bundled-deps"),
  ];

  const existingPaths = (process.env.PYTHONPATH ?? "")
    .split(delimiter)
    .map((entry) => entry.trim())
    .filter(Boolean);

  return [...new Set([
    ...candidatePaths.filter((entry) => existsSync(entry)),
    ...existingPaths,
  ])];
}

function buildPythonEnv() {
  const pythonPathEntries = buildPythonPathList();
  return {
    ...process.env,
    PYTHONPATH: pythonPathEntries.join(delimiter),
  };
}

function probePythonXfaRuntime(candidate: string, env: NodeJS.ProcessEnv) {
  const probe = spawnSync(candidate, ["-c", "import fitz, lxml, pikepdf; print('ok')"], {
    env,
    encoding: "utf8",
    timeout: 30_000,
  });

  return probe.status === 0 && probe.stdout.includes("ok");
}

function installPythonXfaRuntime(candidate: string, env: NodeJS.ProcessEnv) {
  const targetDir = join(process.cwd(), "tmp", "python-bundled-deps");
  const install = spawnSync(candidate, [
    "-m",
    "pip",
    "install",
    "--disable-pip-version-check",
    "--target",
    targetDir,
    ...PYTHON_XFA_RUNTIME_PACKAGES,
  ], {
    env,
    encoding: "utf8",
    timeout: 300_000,
  });

  if (install.error) {
    throw install.error;
  }
  if (install.status !== 0) {
    const stderr = install.stderr?.trim();
    const stdout = install.stdout?.trim();
    throw new Error(stderr || stdout || `Failed to install Python XFA runtime packages with ${candidate}.`);
  }
}

function resolvePythonExecutable() {
  if (cachedPythonExecutable !== undefined) {
    return cachedPythonExecutable;
  }

  const candidates = [
    readString(process.env.CODEX_BUNDLED_PYTHON),
    readString(process.env.PYTHON),
    readString(process.env.PYTHON3),
    process.env.HOME ? join(process.env.HOME, ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "python", "bin", "python3") : null,
    "python3",
    "python",
  ].filter((entry): entry is string => Boolean(entry));

  const env = buildPythonEnv();
  for (const candidate of [...new Set(candidates)]) {
    if (probePythonXfaRuntime(candidate, env)) {
      cachedPythonExecutable = candidate;
      return candidate;
    }
  }

  for (const candidate of [...new Set(candidates)]) {
    try {
      installPythonXfaRuntime(candidate, env);
      if (probePythonXfaRuntime(candidate, buildPythonEnv())) {
        cachedPythonExecutable = candidate;
        return candidate;
      }
    } catch {
      // Try the next runtime candidate before giving up.
    }
  }

  cachedPythonExecutable = null;
  return null;
}

async function fillXfaPdfBytesWithPython(args: {
  sourceBytes: Uint8Array;
  fieldWrites: readonly SmartIntakeGenerationFieldWrite[];
}) : Promise<FillXfaPdfResult> {
  const pythonExecutable = resolvePythonExecutable();
  if (!pythonExecutable) {
    throw new Error("No Python runtime with pikepdf and lxml is available for the XFA fallback adapter.");
  }

  const helperPath = join(process.cwd(), "src", "lib", "immigration", "smart-intakes", "fill_xfa_pdf.py");
  if (!existsSync(helperPath)) {
    throw new Error(`The XFA fallback helper is missing at ${helperPath}.`);
  }

  const tempDir = await mkdtemp(join(tmpdir(), "smart-intake-xfa-"));
  try {
    const sourcePath = join(tempDir, "source.pdf");
    const writesPath = join(tempDir, "writes.json");
    const outputPath = join(tempDir, "filled.pdf");

    await writeFile(sourcePath, args.sourceBytes);
    await writeFile(writesPath, JSON.stringify(args.fieldWrites, null, 2), "utf8");

    const result = spawnSync(
      pythonExecutable,
      [helperPath, "--source", sourcePath, "--writes", writesPath, "--output", outputPath],
      {
        cwd: process.cwd(),
        env: buildPythonEnv(),
        encoding: "utf8",
        timeout: 120_000,
      },
    );

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      const stderr = result.stderr?.trim();
      const stdout = result.stdout?.trim();
      throw new Error(stderr || stdout || `The XFA fallback helper exited with status ${result.status}.`);
    }

    return {
      bytes: new Uint8Array(await readFile(outputPath)),
      adapterProvider: "python-pikepdf-xfa",
    };
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}

export async function fillXfaPdfBytes(args: {
  sourceBytes: Uint8Array;
  fieldWrites: readonly SmartIntakeGenerationFieldWrite[];
}) : Promise<FillXfaPdfResult> {
  try {
    const pdfDoc = await PDFDocument.load(args.sourceBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });

    const acroForm = pdfDoc.catalog.lookupMaybe(PDFName.of("AcroForm"), PDFDict);
    if (!acroForm) {
      throw new Error("The PDF does not include an AcroForm dictionary.");
    }

    const xfaEntry = pdfDoc.context.lookup(acroForm.get(PDFName.of("XFA")));
    if (!xfaEntry) {
      throw new Error("The PDF does not include an XFA payload.");
    }

    if (xfaEntry instanceof PDFArray) {
      const datasetsEntry = findXfaDatasetsEntry(xfaEntry);
      if (!datasetsEntry) {
        const nextPacketXml = replaceDatasetsPacketXml({
          existingXml: null,
          fieldWrites: args.fieldWrites,
        });
        const replacement = pdfDoc.context.stream(
          encodeXml({
            text: nextPacketXml,
            encoding: "utf-8",
            hasBom: false,
          }),
        );
        const insertionIndex = findXfaPacketInsertionIndex(xfaEntry);
        xfaEntry.insert(insertionIndex, PDFString.of("datasets"));
        xfaEntry.insert(insertionIndex + 1, replacement);
      } else {
        const decoded = decodeXml(decodePDFRawStream(datasetsEntry.stream).decode());
        const nextPacketXml = replaceDatasetsPacketXml({
          existingXml: decoded.text,
          fieldWrites: args.fieldWrites,
        });
        const replacement = pdfDoc.context.stream(
          encodeXml({
            text: nextPacketXml,
            encoding: decoded.encoding,
            hasBom: decoded.hasBom,
          }),
          copyStreamDictEntries(datasetsEntry.stream),
        );
        if (datasetsEntry.ref) {
          pdfDoc.context.assign(datasetsEntry.ref, replacement);
        } else {
          xfaEntry.set(datasetsEntry.index, replacement);
        }
      }
    } else if (xfaEntry instanceof PDFRawStream) {
      const streamRef = pdfDoc.context.getObjectRef(xfaEntry);
      const decoded = decodeXml(decodePDFRawStream(xfaEntry).decode());
      const nextPacketXml = replaceDatasetsPacketXml({
        existingXml: decoded.text,
        fieldWrites: args.fieldWrites,
      });
      const replacement = pdfDoc.context.stream(
        encodeXml({
          text: nextPacketXml,
          encoding: decoded.encoding,
          hasBom: decoded.hasBom,
        }),
        copyStreamDictEntries(xfaEntry),
      );
      if (streamRef) {
        pdfDoc.context.assign(streamRef, replacement);
      } else {
        acroForm.set(PDFName.of("XFA"), replacement);
      }
    } else {
      throw new Error("The XFA payload is neither an array packet set nor a raw stream.");
    }

    return {
      bytes: await pdfDoc.save({
        useObjectStreams: false,
      }),
      adapterProvider: "pdf-lib-xfa",
    };
  } catch (primaryError) {
    try {
      return await fillXfaPdfBytesWithPython(args);
    } catch (fallbackError) {
      const primaryMessage = primaryError instanceof Error ? primaryError.message : String(primaryError);
      const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
      throw new Error([
        `The primary XFA adapter failed: ${primaryMessage}`,
        `The Python XFA fallback failed: ${fallbackMessage}`,
      ].join("\n"));
    }
  }
}

export async function generateSmartIntakePdfArtifacts(args: {
  db: StorageCapableDb;
  formVersions: readonly SmartIntakeFormTemplateVersion[];
  renderArtifacts: readonly SmartIntakeRenderArtifact[];
}) {
  const pdfArtifacts: SmartIntakeBinaryArtifact[] = [];

  for (const version of args.formVersions) {
    const assetStoragePath = readString(version.assetStoragePath);
    if (!assetStoragePath) {
      continue;
    }

    const fieldWrites = extractFieldWritesForVersion({
      formTemplateVersionId: version.id,
      artifacts: args.renderArtifacts,
    }).filter((write) => readString(write.datasetPath));

    if (fieldWrites.length === 0) {
      continue;
    }

    const assetRuleJson = readRecord(version.ruleJson);
    const locator = parseStorageLocator({
      storagePath: assetStoragePath,
      bucketHint: readString(assetRuleJson?.assetStorageBucket),
    });
    const sourceBytes = await downloadStorageBytes({
      db: args.db,
      locator,
    });
    const preferredPdfAdapter = readString(assetRuleJson?.preferredPdfAdapter);
    const filledPdf = preferredPdfAdapter === "python-pikepdf-xfa"
      ? await fillXfaPdfBytesWithPython({
        sourceBytes,
        fieldWrites,
      })
      : await fillXfaPdfBytes({
        sourceBytes,
        fieldWrites,
      });
    const contentSha256 = createHash("sha256").update(filledPdf.bytes).digest("hex");

    pdfArtifacts.push({
      formTemplateVersionId: version.id,
      formCode: version.officialFormCode,
      title: version.title,
      outputType: "pdf",
      label: `${version.officialFormCode} filled PDF`,
      fileName: buildGeneratedPdfFileName(version),
      contentType: "application/pdf",
      bytes: filledPdf.bytes,
      contentSha256,
      outputJson: {
        adapterProvider: filledPdf.adapterProvider,
        assetBucket: locator.bucket,
        assetStoragePath: locator.path,
        assetFileName: version.assetFileName ?? null,
        formCode: version.officialFormCode,
        versionLabel: version.versionLabel,
        writeCount: fieldWrites.length,
        contentSha256,
      },
    });

    try {
      pdfArtifacts.push(...await buildOfficialPdfPreviewPageArtifacts({
        version,
        filledPdfBytes: filledPdf.bytes,
        sourcePdfContentSha256: contentSha256,
      }));
    } catch (error) {
      console.warn(
        `[smart-intake] failed to build official PDF preview pages for ${version.officialFormCode}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  return pdfArtifacts;
}
