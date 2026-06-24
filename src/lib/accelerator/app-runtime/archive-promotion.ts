import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  buildTenantPortalAppBackupRestoreManifest,
  type TenantPortalAppArtifact,
  type TenantPortalAppBackupRestoreManifest,
} from "./package-artifact";

export type TenantPortalAppArchiveKind = "zip_object_store_bundle";

export type TenantPortalAppArchiveManifestAsset = {
  logicalPath: string;
  emittedPath: string;
  role: string;
  mediaType: string;
  contentHash: string;
  byteLength: number;
};

export type TenantPortalAppArchiveManifest = {
  schema: "accelerator.tenant_portal_app_archive_manifest";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: TenantPortalAppArchiveKind;
  publicPath: string;
  runtimeEntrypoint: string;
  assets: readonly TenantPortalAppArchiveManifestAsset[];
  installPlan: TenantPortalAppArtifact["installPlan"];
  backupRestore: TenantPortalAppBackupRestoreManifest;
  immutability: {
    storageMode: "content_addressed_object_store";
    overwritePolicy: "forbid_overwrite";
    versionedArtifact: true;
    archiveSha256Source: "tenant_portal_app_binary_archive.sha256";
  };
};

export type TenantPortalAppBinaryArchive = {
  schema: "accelerator.tenant_portal_app_binary_archive";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: TenantPortalAppArchiveKind;
  mediaType: "application/zip";
  objectStoreBucket: string;
  objectStoreKey: string;
  publicPath: string;
  byteLength: number;
  sha256: string;
  fileCount: number;
  manifestPath: "manifest.json";
  manifestHash: string;
  rollbackPointer: string;
  promotedAt: string;
  immutability: {
    storageMode: "content_addressed_object_store";
    overwritePolicy: "forbid_overwrite";
    versionedArtifact: true;
  };
};

export type TenantPortalAppArchivePayload = {
  archive: TenantPortalAppBinaryArchive;
  manifest: TenantPortalAppArchiveManifest;
  bytes: Uint8Array;
};

export type TenantPortalAppObjectStorePutInput = {
  bucket: string;
  key: string;
  mediaType: "application/zip";
  bytes: Uint8Array;
  sha256: string;
  metadata: Record<string, string>;
};

export type TenantPortalAppObjectStorePutResult = {
  provider: "memory" | "filesystem" | "external";
  bucket: string;
  key: string;
  uri: string;
  mediaType: "application/zip";
  byteLength: number;
  sha256: string;
  etag: string;
  persistedAt: string;
};

export type TenantPortalAppObjectStore = {
  put: (
    input: TenantPortalAppObjectStorePutInput,
  ) => Promise<TenantPortalAppObjectStorePutResult> | TenantPortalAppObjectStorePutResult;
  read?: (bucket: string, key: string) => Promise<Uint8Array | null> | Uint8Array | null;
};

export type TenantPortalAppArchivePromotionResult = {
  schema: "accelerator.tenant_portal_app_archive_promotion";
  version: 1;
  archive: TenantPortalAppBinaryArchive;
  manifest: TenantPortalAppArchiveManifest;
  objectStoreWrite: TenantPortalAppObjectStorePutResult;
};

export type TenantPortalAppArchiveVerificationResult = {
  schema: "accelerator.tenant_portal_app_archive_verification_result";
  version: 1;
  valid: true;
  bucket: string;
  key: string;
  archiveSha256: string;
  archiveByteLength: number;
  manifest: TenantPortalAppArchiveManifest;
  verifiedAssets: readonly {
    logicalPath: string;
    emittedPath: string;
    contentHash: string;
    byteLength: number;
  }[];
};

const DEFAULT_ARCHIVE_BUCKET = "accelerator-portal-app-artifacts";

export function buildTenantPortalAppArchivePayload(args: {
  artifact: TenantPortalAppArtifact;
  bucket?: string | null;
  promotedAt: string;
}): TenantPortalAppArchivePayload {
  const bucket = assertSafeObjectStoreBucket(args.bucket ?? DEFAULT_ARCHIVE_BUCKET);
  const archivePrefix = buildArchivePrefix(args.artifact);
  const objectStoreKey = [
    archivePrefix,
    `${args.artifact.artifactId}.${args.artifact.bundleHash.slice(0, 16)}.zip`,
  ].join("/");
  const publicPath = `object://${bucket}/${archivePrefix}/`;
  const emittedAssets = args.artifact.files.map((file) => {
    const bytes = jsonBytes(file.contentJson);
    const emittedPath = emittedAssetPath(file.path, file.contentHash);
    return {
      logicalPath: file.path,
      emittedPath,
      role: file.role,
      mediaType: file.mediaType,
      contentHash: file.contentHash,
      byteLength: bytes.byteLength,
      bytes,
    };
  });
  const manifest: TenantPortalAppArchiveManifest = {
    schema: "accelerator.tenant_portal_app_archive_manifest",
    version: 1,
    artifactId: args.artifact.artifactId,
    packageId: args.artifact.packageId,
    appId: args.artifact.appId,
    tenantId: args.artifact.tenantId,
    portalId: args.artifact.portalId,
    releaseId: args.artifact.releaseId,
    archiveKind: "zip_object_store_bundle",
    publicPath,
    runtimeEntrypoint: emittedAssets.find((asset) => asset.logicalPath === "app.runtime.json")?.emittedPath
      ?? emittedAssets[0]?.emittedPath
      ?? "runtime/app.runtime.json",
    assets: emittedAssets.map(({ bytes: _bytes, ...asset }) => asset),
    installPlan: args.artifact.installPlan,
    backupRestore: buildTenantPortalAppBackupRestoreManifest({
      artifact: args.artifact,
      archive: {
        archiveKind: "zip_object_store_bundle",
        objectStoreBucket: bucket,
        objectStoreKey,
        objectStoreUri: `object://${bucket}/${objectStoreKey}`,
        archiveMediaType: "application/zip",
        archiveByteLength: null,
        archiveSha256: null,
        rollbackPointer: `artifact://${args.artifact.artifactId}@${args.artifact.bundleHash}`,
        promotedAt: args.promotedAt,
      },
    }),
    immutability: {
      storageMode: "content_addressed_object_store",
      overwritePolicy: "forbid_overwrite",
      versionedArtifact: true,
      archiveSha256Source: "tenant_portal_app_binary_archive.sha256",
    },
  };
  const manifestBytes = jsonBytes(manifest);
  const zipBytes = buildStoredZipArchive([
    { path: "manifest.json", bytes: manifestBytes },
    ...emittedAssets.map((asset) => ({ path: asset.emittedPath, bytes: asset.bytes })),
  ]);
  const sha256 = sha256Hex(zipBytes);

  return {
    archive: {
      schema: "accelerator.tenant_portal_app_binary_archive",
      version: 1,
      artifactId: args.artifact.artifactId,
      packageId: args.artifact.packageId,
      appId: args.artifact.appId,
      tenantId: args.artifact.tenantId,
      portalId: args.artifact.portalId,
      releaseId: args.artifact.releaseId,
      archiveKind: "zip_object_store_bundle",
      mediaType: "application/zip",
      objectStoreBucket: bucket,
      objectStoreKey,
      publicPath,
      byteLength: zipBytes.byteLength,
      sha256,
      fileCount: emittedAssets.length + 1,
      manifestPath: "manifest.json",
      manifestHash: hashAcceleratorPrimitiveValue(manifest),
      rollbackPointer: `artifact://${args.artifact.artifactId}@${sha256}`,
      promotedAt: args.promotedAt,
      immutability: {
        storageMode: "content_addressed_object_store",
        overwritePolicy: "forbid_overwrite",
        versionedArtifact: true,
      },
    },
    manifest,
    bytes: zipBytes,
  };
}

export async function promoteTenantPortalAppArtifactToObjectStore(args: {
  artifact: TenantPortalAppArtifact;
  objectStore: TenantPortalAppObjectStore;
  bucket?: string | null;
  promotedAt: string;
}): Promise<TenantPortalAppArchivePromotionResult> {
  const payload = buildTenantPortalAppArchivePayload({
    artifact: args.artifact,
    bucket: args.bucket,
    promotedAt: args.promotedAt,
  });
  const objectStoreWrite = await args.objectStore.put({
    bucket: payload.archive.objectStoreBucket,
    key: payload.archive.objectStoreKey,
    mediaType: payload.archive.mediaType,
    bytes: payload.bytes,
    sha256: payload.archive.sha256,
    metadata: {
      artifactId: payload.archive.artifactId,
      packageId: payload.archive.packageId,
      appId: payload.archive.appId,
      tenantId: payload.archive.tenantId,
      portalId: payload.archive.portalId,
      releaseId: payload.archive.releaseId,
      manifestHash: payload.archive.manifestHash,
    },
  });

  return {
    schema: "accelerator.tenant_portal_app_archive_promotion",
    version: 1,
    archive: payload.archive,
    manifest: payload.manifest,
    objectStoreWrite,
  };
}

export async function verifyTenantPortalAppArchiveFromObjectStore(args: {
  objectStore: TenantPortalAppObjectStore;
  bucket: string;
  key: string;
  expectedSha256: string;
  expectedArtifact?: TenantPortalAppArtifact | null;
}): Promise<TenantPortalAppArchiveVerificationResult> {
  if (!args.objectStore.read) {
    throw new Error("Portal app restore requires an object store with read support.");
  }
  const bytes = await args.objectStore.read(args.bucket, args.key);
  if (!bytes) throw new Error(`Portal app archive object is missing: ${args.bucket}/${args.key}`);
  return verifyTenantPortalAppArchiveBytes({
    bytes,
    bucket: args.bucket,
    key: args.key,
    expectedSha256: args.expectedSha256,
    expectedArtifact: args.expectedArtifact,
  });
}

export function verifyTenantPortalAppArchiveBytes(args: {
  bytes: Uint8Array;
  bucket: string;
  key: string;
  expectedSha256: string;
  expectedArtifact?: TenantPortalAppArtifact | null;
}): TenantPortalAppArchiveVerificationResult {
  const archiveSha256 = sha256Hex(args.bytes);
  if (archiveSha256 !== args.expectedSha256) {
    throw new Error(`Portal app archive SHA mismatch for ${args.bucket}/${args.key}`);
  }
  const entries = readStoredZipArchive(args.bytes);
  const manifestBytes = entries.get("manifest.json");
  if (!manifestBytes) throw new Error("Portal app archive is missing manifest.json.");
  const manifest = parseJsonBytes<TenantPortalAppArchiveManifest>(manifestBytes, "manifest.json");
  if (manifest.schema !== "accelerator.tenant_portal_app_archive_manifest") {
    throw new Error("Portal app archive manifest has an unsupported schema.");
  }
  assertArchiveManifestPromotedReference(manifest, args);
  if (args.expectedArtifact) assertManifestMatchesArtifact(manifest, args.expectedArtifact);
  const manifestEntryPaths = new Set(["manifest.json", ...manifest.assets.map((asset) => asset.emittedPath)]);
  const extraEntryPaths = [...entries.keys()].filter((entryPath) => !manifestEntryPaths.has(entryPath));
  if (extraEntryPaths.length > 0) {
    throw new Error(`Portal app archive contains unmanifested entries: ${extraEntryPaths.join(", ")}`);
  }
  if (entries.size !== manifest.assets.length + 1) {
    throw new Error("Portal app archive entry count does not match manifest assets.");
  }
  const verifiedAssets = manifest.assets.map((asset) => {
    const assetBytes = entries.get(asset.emittedPath);
    if (!assetBytes) throw new Error(`Portal app archive is missing asset ${asset.emittedPath}.`);
    if (assetBytes.byteLength !== asset.byteLength) {
      throw new Error(`Portal app archive asset byte length mismatch for ${asset.logicalPath}.`);
    }
    const contentJson = parseJsonBytes<Record<string, unknown>>(assetBytes, asset.emittedPath);
    const contentHash = hashAcceleratorPrimitiveValue(contentJson);
    if (contentHash !== asset.contentHash) {
      throw new Error(`Portal app archive asset content hash mismatch for ${asset.logicalPath}.`);
    }
    if (args.expectedArtifact) {
      const expectedFile = args.expectedArtifact.files.find((file) => file.path === asset.logicalPath);
      if (!expectedFile) throw new Error(`Portal app archive includes unexpected asset ${asset.logicalPath}.`);
      if (expectedFile.contentHash !== asset.contentHash) {
        throw new Error(`Portal app archive asset does not match artifact file hash for ${asset.logicalPath}.`);
      }
    }
    return {
      logicalPath: asset.logicalPath,
      emittedPath: asset.emittedPath,
      contentHash,
      byteLength: assetBytes.byteLength,
    };
  });
  if (args.expectedArtifact && verifiedAssets.length !== args.expectedArtifact.files.length) {
    throw new Error("Portal app archive asset count does not match artifact files.");
  }

  return {
    schema: "accelerator.tenant_portal_app_archive_verification_result",
    version: 1,
    valid: true,
    bucket: args.bucket,
    key: args.key,
    archiveSha256,
    archiveByteLength: args.bytes.byteLength,
    manifest,
    verifiedAssets,
  };
}

function assertArchiveManifestPromotedReference(
  manifest: TenantPortalAppArchiveManifest,
  args: { bucket: string; key: string; expectedSha256: string },
) {
  const immutableArtifact = manifest.backupRestore.immutableArtifact;
  const errors: string[] = [];
  if (immutableArtifact.status !== "stored_immutable_version") errors.push("backup restore immutable artifact is still pending");
  if (immutableArtifact.objectStoreBucket !== args.bucket) errors.push("backup restore object-store bucket mismatch");
  if (immutableArtifact.objectStoreKey !== args.key) errors.push("backup restore object-store key mismatch");
  if (
    immutableArtifact.archiveSha256 !== null
    && immutableArtifact.archiveSha256 !== args.expectedSha256
  ) {
    errors.push("backup restore archive sha mismatch");
  }
  if (errors.length > 0) {
    throw new Error(`Portal app archive manifest promoted reference is invalid: ${errors.join("; ")}`);
  }
}

export function createInMemoryTenantPortalAppObjectStore(args: {
  now?: () => string;
} = {}) {
  const objects = new Map<string, Uint8Array>();
  const now = args.now ?? (() => new Date().toISOString());
  const store: TenantPortalAppObjectStore & {
    listKeys: () => readonly string[];
  } = {
    put: (input) => {
      const sha256 = sha256Hex(input.bytes);
      if (sha256 !== input.sha256) {
        throw new Error(`Archive checksum mismatch for ${input.bucket}/${input.key}`);
      }
      const objectKey = `${input.bucket}/${input.key}`;
      const existing = objects.get(objectKey);
      if (existing && sha256Hex(existing) !== sha256) {
        throw new Error(`Immutable archive object already exists with different bytes at ${objectKey}`);
      }
      objects.set(objectKey, Uint8Array.from(input.bytes));
      return {
        provider: "memory",
        bucket: input.bucket,
        key: input.key,
        uri: `memory://${objectKey}`,
        mediaType: input.mediaType,
        byteLength: input.bytes.byteLength,
        sha256,
        etag: sha256,
        persistedAt: now(),
      };
    },
    read: (bucket, key) => objects.get(`${bucket}/${key}`) ?? null,
    listKeys: () => [...objects.keys()],
  };

  return store;
}

export function createFileSystemTenantPortalAppObjectStore(args: {
  rootDir: string;
  now?: () => string;
}): TenantPortalAppObjectStore {
  const now = args.now ?? (() => new Date().toISOString());
  const rootDir = prepareObjectStoreRoot(args.rootDir);
  return {
    put: (input) => {
      const sha256 = sha256Hex(input.bytes);
      if (sha256 !== input.sha256) {
        throw new Error(`Archive checksum mismatch for ${input.bucket}/${input.key}`);
      }
      const filePath = resolveObjectStorePath(rootDir, input.bucket, input.key);
      ensureSafeObjectStoreParent(rootDir, input.bucket, input.key);
      if (fs.existsSync(filePath)) {
        if (fs.lstatSync(filePath).isSymbolicLink()) {
          throw new Error(`Portal app archive object path is a symlink: ${filePath}`);
        }
        const existingSha256 = sha256Hex(Uint8Array.from(fs.readFileSync(filePath)));
        if (existingSha256 !== sha256) {
          throw new Error(`Immutable archive object already exists with different bytes at ${filePath}`);
        }
      } else {
        const handle = fs.openSync(filePath, "wx");
        try {
          fs.writeFileSync(handle, Buffer.from(input.bytes));
        } finally {
          fs.closeSync(handle);
        }
      }
      return {
        provider: "filesystem",
        bucket: input.bucket,
        key: input.key,
        uri: `file://${filePath}`,
        mediaType: input.mediaType,
        byteLength: input.bytes.byteLength,
        sha256,
        etag: sha256,
        persistedAt: now(),
      };
    },
    read: (bucket, key) => {
      const filePath = resolveObjectStorePath(rootDir, bucket, key);
      ensureSafeObjectStoreParent(rootDir, bucket, key);
      if (fs.existsSync(filePath) && fs.lstatSync(filePath).isSymbolicLink()) {
        throw new Error(`Portal app archive object path is a symlink: ${filePath}`);
      }
      return fs.existsSync(filePath) ? Uint8Array.from(fs.readFileSync(filePath)) : null;
    },
  };
}

function buildArchivePrefix(artifact: TenantPortalAppArtifact) {
  return [
    "accelerator",
    "portal-apps",
    sanitizeObjectStoreSegment(artifact.tenantId),
    sanitizeObjectStoreSegment(artifact.portalId),
    sanitizeObjectStoreSegment(artifact.releaseId),
    sanitizeObjectStoreSegment(artifact.artifactId),
  ].join("/");
}

function emittedAssetPath(logicalPath: string, contentHash: string) {
  const parsed = path.posix.parse(logicalPath);
  const base = `${parsed.name}.${contentHash.slice(0, 16)}${parsed.ext || ".json"}`;
  return ["runtime", base].join("/");
}

function sanitizeObjectStoreSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "segment";
}

function assertSafeObjectStoreBucket(bucket: string) {
  if (!/^[a-zA-Z0-9._-]{1,180}$/.test(bucket) || bucket === "." || bucket === "..") {
    throw new Error(`Unsafe portal app archive bucket: ${bucket}`);
  }
  return bucket;
}

function prepareObjectStoreRoot(rootDir: string) {
  const resolved = path.resolve(rootDir);
  fs.mkdirSync(resolved, { recursive: true });
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) throw new Error(`Portal app archive root is a symlink: ${resolved}`);
  if (!stat.isDirectory()) throw new Error(`Portal app archive root is not a directory: ${resolved}`);
  return fs.realpathSync(resolved);
}

function resolveObjectStorePath(rootDir: string, bucket: string, key: string) {
  assertSafeObjectStoreBucket(bucket);
  const keySegments = key.split("/");
  if (keySegments.some((segment) => !segment || segment === "." || segment === ".." || /[\\]/.test(segment))) {
    throw new Error(`Unsafe portal app archive key: ${key}`);
  }
  const filePath = path.resolve(rootDir, bucket, ...keySegments);
  const rootWithSeparator = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;
  if (filePath !== rootDir && !filePath.startsWith(rootWithSeparator)) {
    throw new Error(`Portal app archive path escapes object-store root: ${key}`);
  }
  return filePath;
}

function ensureSafeObjectStoreParent(rootDir: string, bucket: string, key: string) {
  assertSafeObjectStoreBucket(bucket);
  const parentSegments = [bucket, ...key.split("/").slice(0, -1)];
  let current = rootDir;
  for (const segment of parentSegments) {
    if (!segment || segment === "." || segment === ".." || /[\\]/.test(segment)) {
      throw new Error(`Unsafe portal app archive path segment: ${segment}`);
    }
    current = path.join(current, segment);
    if (fs.existsSync(current)) {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) throw new Error(`Portal app archive path contains a symlink: ${current}`);
      if (!stat.isDirectory()) throw new Error(`Portal app archive parent path is not a directory: ${current}`);
    } else {
      fs.mkdirSync(current);
    }
    const realCurrent = fs.realpathSync(current);
    const rootWithSeparator = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;
    if (realCurrent !== rootDir && !realCurrent.startsWith(rootWithSeparator)) {
      throw new Error(`Portal app archive path escapes object-store root: ${current}`);
    }
  }
}

function jsonBytes(value: unknown) {
  return Buffer.from(`${JSON.stringify(canonicalize(value), null, 2)}\n`, "utf8");
}

function parseJsonBytes<T>(bytes: Uint8Array, label: string): T {
  try {
    return JSON.parse(Buffer.from(bytes).toString("utf8")) as T;
  } catch (error) {
    throw new Error(`Portal app archive contains invalid JSON at ${label}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assertManifestMatchesArtifact(
  manifest: TenantPortalAppArchiveManifest,
  artifact: TenantPortalAppArtifact,
) {
  const errors: string[] = [];
  if (manifest.artifactId !== artifact.artifactId) errors.push("artifactId mismatch");
  if (manifest.packageId !== artifact.packageId) errors.push("packageId mismatch");
  if (manifest.appId !== artifact.appId) errors.push("appId mismatch");
  if (manifest.tenantId !== artifact.tenantId) errors.push("tenantId mismatch");
  if (manifest.portalId !== artifact.portalId) errors.push("portalId mismatch");
  if (manifest.releaseId !== artifact.releaseId) errors.push("releaseId mismatch");
  if (manifest.backupRestore.bundleHash !== artifact.bundleHash) errors.push("backup restore bundleHash mismatch");
  if (hashAcceleratorPrimitiveValue(manifest.backupRestore.restoreValidation) !== hashAcceleratorPrimitiveValue(artifact.restoreValidation)) {
    errors.push("backup restore validation mismatch");
  }
  const expectedLogicalPaths = artifact.files.map((file) => file.path).sort();
  const manifestLogicalPaths = manifest.assets.map((asset) => asset.logicalPath).sort();
  if (JSON.stringify(expectedLogicalPaths) !== JSON.stringify(manifestLogicalPaths)) {
    errors.push("manifest asset logical paths do not match artifact files");
  }
  if (errors.length > 0) throw new Error(`Portal app archive manifest does not match artifact: ${errors.join("; ")}`);
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, nested]) => [key, canonicalize(nested)]));
}

function sha256Hex(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

type ZipEntry = {
  path: string;
  bytes: Uint8Array;
};

function buildStoredZipArchive(entries: readonly ZipEntry[]) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.path, "utf8");
    const data = Buffer.from(entry.bytes);
    const crc = crc32(data);
    const localHeader = Buffer.alloc(30 + name.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(name.length, 26);
    localHeader.writeUInt16LE(0, 28);
    name.copy(localHeader, 30);
    localParts.push(localHeader, data);

    const centralHeader = Buffer.alloc(46 + name.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    name.copy(centralHeader, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + data.length;
  }

  const centralDirectorySize = centralParts.reduce((total, part) => total + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectorySize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, end]);
}

function readStoredZipArchive(bytes: Uint8Array) {
  const buffer = Buffer.from(bytes);
  const eocdOffset = findEndOfCentralDirectoryOffset(buffer);
  const expectedEntryCount = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirectorySize = buffer.readUInt32LE(eocdOffset + 12);
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16);
  const commentLength = buffer.readUInt16LE(eocdOffset + 20);
  if (commentLength !== buffer.length - eocdOffset - 22) {
    throw new Error("Portal app archive EOCD comment length is invalid.");
  }
  if (centralDirectoryOffset <= 0 || centralDirectoryOffset >= eocdOffset) {
    throw new Error("Portal app archive central directory offset is invalid.");
  }
  if (centralDirectoryOffset + centralDirectorySize !== eocdOffset) {
    throw new Error("Portal app archive central directory size is invalid.");
  }
  const entries = new Map<string, Uint8Array>();
  const localOffsets = new Map<string, number>();
  let offset = 0;
  while (offset < centralDirectoryOffset) {
    if (offset + 30 > centralDirectoryOffset || buffer.readUInt32LE(offset) !== 0x04034b50) {
      throw new Error("Portal app archive has unexpected bytes before the central directory.");
    }
    const localOffset = offset;
    const compressionMethod = buffer.readUInt16LE(offset + 8);
    if (compressionMethod !== 0) throw new Error("Portal app archive uses unsupported compressed ZIP entries.");
    const crc = buffer.readUInt32LE(offset + 14);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const uncompressedSize = buffer.readUInt32LE(offset + 22);
    const fileNameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const nameEnd = nameStart + fileNameLength;
    const dataStart = nameEnd + extraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) throw new Error("Portal app archive contains a truncated ZIP entry.");
    if (compressedSize !== uncompressedSize) throw new Error("Portal app archive ZIP entry size mismatch.");
    const entryPath = buffer.subarray(nameStart, nameEnd).toString("utf8");
    if (!entryPath || entryPath.startsWith("/") || entryPath.includes("..")) {
      throw new Error(`Portal app archive contains unsafe ZIP entry path: ${entryPath}`);
    }
    const entryBytes = Uint8Array.from(buffer.subarray(dataStart, dataEnd));
    if (crc32(entryBytes) !== crc) throw new Error(`Portal app archive CRC mismatch for ${entryPath}.`);
    if (entries.has(entryPath)) throw new Error(`Portal app archive contains duplicate ZIP entry ${entryPath}.`);
    entries.set(entryPath, entryBytes);
    localOffsets.set(entryPath, localOffset);
    offset = dataEnd;
  }
  if (entries.size === 0) throw new Error("Portal app archive contains no readable ZIP entries.");
  if (offset !== centralDirectoryOffset) throw new Error("Portal app archive local entries do not end at the central directory.");
  const centralEntries = readCentralDirectoryEntries(buffer, centralDirectoryOffset, eocdOffset, expectedEntryCount);
  if (centralEntries.size !== entries.size) throw new Error("Portal app archive local and central entry counts differ.");
  for (const [entryPath, centralOffset] of centralEntries) {
    const localOffset = localOffsets.get(entryPath);
    if (localOffset === undefined) throw new Error(`Portal app archive central directory references unknown entry ${entryPath}.`);
    if (localOffset !== centralOffset) throw new Error(`Portal app archive central directory offset mismatch for ${entryPath}.`);
  }
  if (eocdOffset + 22 + commentLength !== buffer.length) throw new Error("Portal app archive contains trailing bytes after EOCD.");
  return entries;
}

function findEndOfCentralDirectoryOffset(buffer: Buffer) {
  for (let offset = buffer.length - 22; offset >= 0; offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) return offset;
  }
  throw new Error("Portal app archive is missing the ZIP end of central directory.");
}

function readCentralDirectoryEntries(
  buffer: Buffer,
  centralDirectoryOffset: number,
  eocdOffset: number,
  expectedEntryCount: number,
) {
  const entries = new Map<string, number>();
  let offset = centralDirectoryOffset;
  for (let index = 0; index < expectedEntryCount; index += 1) {
    if (offset + 46 > eocdOffset || buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error("Portal app archive central directory is malformed.");
    }
    const compressionMethod = buffer.readUInt16LE(offset + 10);
    if (compressionMethod !== 0) throw new Error("Portal app archive central directory references compressed entries.");
    const fileNameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const nameStart = offset + 46;
    const nameEnd = nameStart + fileNameLength;
    const nextOffset = nameEnd + extraLength + commentLength;
    if (nextOffset > eocdOffset) throw new Error("Portal app archive central directory entry is truncated.");
    const entryPath = buffer.subarray(nameStart, nameEnd).toString("utf8");
    if (!entryPath || entryPath.startsWith("/") || entryPath.includes("..")) {
      throw new Error(`Portal app archive contains unsafe central directory path: ${entryPath}`);
    }
    if (entries.has(entryPath)) throw new Error(`Portal app archive central directory contains duplicate entry ${entryPath}.`);
    entries.set(entryPath, localOffset);
    offset = nextOffset;
  }
  if (offset !== eocdOffset) throw new Error("Portal app archive central directory has unparsed bytes.");
  return entries;
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff]!;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const CRC32_TABLE = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return crc >>> 0;
});
