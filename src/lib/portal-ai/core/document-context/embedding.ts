import { createHash } from "node:crypto";

export function hashPortalDocumentContextContent(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function vectorToSqlLiteral(vector: readonly number[]) {
  return `[${vector.map((value) => Number.isFinite(value) ? value : 0).join(",")}]`;
}

