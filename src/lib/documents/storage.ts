import type { SupabaseClient } from "@supabase/supabase-js";
import type { DocumentStorage } from "./types";

const DEFAULT_BUCKET = "documents";
const DEFAULT_SIGNED_URL_TTL = 60 * 60; // 1 hour

export function createSupabaseDocumentStorage(args: {
  client: SupabaseClient;
  bucket?: string;
  signedUrlTtl?: number;
}): DocumentStorage {
  const bucket = args.bucket ?? DEFAULT_BUCKET;
  const ttl = args.signedUrlTtl ?? DEFAULT_SIGNED_URL_TTL;

  return {
    async upload({ tenantId, templateId, binary }) {
      const path = buildStoragePath({ tenantId, templateId, contentHash: binary.contentHash });
      const { error } = await args.client.storage
        .from(bucket)
        .upload(path, binary.bytes, {
          contentType: "application/pdf",
          upsert: false,
          duplex: "half",
        } as never);

      if (error && !isAlreadyExistsError(error)) {
        throw new Error(`document upload failed: ${error.message}`);
      }

      return { bucket, path };
    },

    async signedUrl({ bucket: bucketArg, path, expiresInSeconds }) {
      const targetBucket = bucketArg ?? bucket;
      const expires = expiresInSeconds ?? ttl;
      const { data, error } = await args.client.storage
        .from(targetBucket)
        .createSignedUrl(path, expires);

      if (error || !data) {
        throw new Error(`signed url failed: ${error?.message ?? "no data"}`);
      }

      return data.signedUrl;
    },
  };
}

export function buildStoragePath(args: {
  tenantId: string;
  templateId: string;
  contentHash: string;
}): string {
  return `${args.tenantId}/${args.templateId}/${args.contentHash}.pdf`;
}

function isAlreadyExistsError(error: { message?: string; statusCode?: string }): boolean {
  if (typeof error.statusCode === "string" && error.statusCode === "409") return true;
  if (typeof error.message === "string" && /already exists|duplicate/i.test(error.message)) return true;
  return false;
}
