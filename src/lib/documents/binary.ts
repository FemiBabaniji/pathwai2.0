import { createHash } from "node:crypto";
import type {
  DocumentBinary,
  DocumentBundle,
  DocumentBundleFile,
} from "./types";

export function digestBinary(bytes: Uint8Array): DocumentBinary {
  const contentHash = createHash("sha256").update(bytes).digest("hex");
  return { bytes, contentHash, byteSize: bytes.byteLength };
}

export function createTextBundleFile(args: {
  path: string;
  text: string;
  contentType?: string;
}): DocumentBundleFile {
  return createBinaryBundleFile({
    path: args.path,
    bytes: new TextEncoder().encode(args.text),
    contentType: args.contentType ?? inferContentType(args.path),
  });
}

export function createBinaryBundleFile(args: {
  path: string;
  bytes: Uint8Array;
  contentType: string;
}): DocumentBundleFile {
  const binary = digestBinary(args.bytes);
  return {
    path: normalizeBundlePath(args.path),
    bytes: binary.bytes,
    contentHash: binary.contentHash,
    byteSize: binary.byteSize,
    contentType: args.contentType,
  };
}

export function buildDocumentBundleMetadata(bundle: DocumentBundle) {
  return {
    fileCount: bundle.files.length,
    files: bundle.files.map((file) => ({
      path: file.path,
      contentHash: file.contentHash,
      byteSize: file.byteSize,
      contentType: file.contentType,
    })),
  };
}

function normalizeBundlePath(path: string) {
  return path.replace(/^\/+/, "").replace(/\\/g, "/");
}

function inferContentType(path: string) {
  if (path.endsWith(".md")) return "text/markdown; charset=utf-8";
  if (path.endsWith(".json")) return "application/json; charset=utf-8";
  if (path.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}
