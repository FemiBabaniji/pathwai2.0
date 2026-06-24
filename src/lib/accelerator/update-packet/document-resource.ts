import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import {
  readAcceleratorDocumentAccessPolicy,
  resolveAcceleratorDocumentPortalGroup,
  type AcceleratorDocumentContentOrigin,
  type AcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import {
  getFounderDocumentResourceKind,
  readFounderDocumentClassification,
} from "@/lib/accelerator/founder-document-classification";
import {
  serializePublicRuntimeDocumentPolicyState,
  type PublicRuntimeDocumentPolicyState,
} from "@/lib/public-runtime/contracts/document-policy-state";
import { readString } from "./context";

function resolveAcceleratorDocumentResourceKind(args: {
  fileName: string;
  actionType?: string | null;
  documentClassification?: string | null;
}) {
  const normalizedName = args.fileName.toLowerCase();
  const normalizedActionType = readString(args.actionType)?.toLowerCase() ?? "";
  const documentClassification = readFounderDocumentClassification(args.documentClassification);
  const isDeck = documentClassification
    ? getFounderDocumentResourceKind(documentClassification) === "deck"
    : normalizedActionType === "deck" || normalizedName.includes("deck");
  const kind: AcceleratorResourceCard["kind"] = isDeck
    ? "deck"
    : normalizedName.endsWith(".url")
      ? "link"
      : "document";

  return {
    kind,
    documentClassification,
  };
}

function buildAcceleratorDocumentPolicy(args: {
  policy?: PublicRuntimeDocumentPolicyState | null;
}) {
  const serializedPolicy = serializePublicRuntimeDocumentPolicyState(args.policy ?? null);

  return {
    sensitivity: serializedPolicy.sensitivity,
    scanStatus: serializedPolicy.scanStatus,
    retentionPolicy: serializedPolicy.retentionPolicy,
    retentionExpiresAt: readString(serializedPolicy.retentionExpiresAt),
    quarantinedAt: readString(serializedPolicy.quarantinedAt),
    accessPolicy: readAcceleratorDocumentAccessPolicy(serializedPolicy.accessPolicy) ?? null,
  };
}

function buildAcceleratorDocumentPortalGroup(args: {
  fileName: string;
  caption?: string | null;
  requestDescription?: string | null;
  href?: string | null;
  kind: AcceleratorResourceCard["kind"];
  documentClassification: ReturnType<typeof readFounderDocumentClassification>;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
}) {
  return resolveAcceleratorDocumentPortalGroup({
    label: args.fileName,
    description: args.caption ?? args.requestDescription ?? null,
    href: args.href ?? null,
    kind: args.kind,
    documentClassification: args.documentClassification,
    portalGroup: args.portalGroup ?? null,
  });
}

export function buildAcceleratorDocumentResource(args: {
  fileName: string;
  mimeType?: string | null;
  href?: string | null;
  thumbnailUrl?: string | null;
  storagePath?: string | null;
  thumbnailStoragePath?: string | null;
  caption?: string | null;
  requestDescription?: string | null;
  actionType?: string | null;
  documentClassification?: string | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
  uploadedAt?: string | null;
  actorType?: string | null;
  policy?: PublicRuntimeDocumentPolicyState | null;
}) {
  const resource = resolveAcceleratorDocumentResourceKind(args);
  const policy = buildAcceleratorDocumentPolicy(args);
  const portalGroup = buildAcceleratorDocumentPortalGroup({
    ...args,
    kind: resource.kind,
    documentClassification: resource.documentClassification,
  });

  return {
    label: args.fileName,
    description: args.caption ?? args.requestDescription ?? null,
    href: args.href ?? null,
    thumbnailUrl: readString(args.thumbnailUrl),
    storagePath: readString(args.storagePath),
    thumbnailStoragePath: readString(args.thumbnailStoragePath),
    kind: resource.kind,
    ...(resource.documentClassification
      ? {
          documentClassification: resource.documentClassification,
        }
      : {}),
    portalGroup,
    contentOrigin: args.contentOrigin ?? "external",
    uploadedAt: readString(args.uploadedAt),
    actorType: readString(args.actorType),
    contentType: args.mimeType ?? null,
    ...policy,
  } satisfies AcceleratorResourceCard;
}
