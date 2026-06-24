import JSZip from "jszip";
import type { DocumentBundle } from "../types";

export async function buildBundleZip(args: {
  bundle: DocumentBundle;
  rootFolder?: string | null;
}): Promise<Uint8Array> {
  const zip = new JSZip();
  const root = args.rootFolder?.trim()
    ? zip.folder(args.rootFolder.trim()) ?? zip
    : zip;

  for (const file of args.bundle.files) {
    root.file(file.path, file.bytes, {
      binary: true,
      compression: file.path.endsWith(".json") || file.path.endsWith(".md")
        ? "DEFLATE"
        : "STORE",
    });
  }

  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
