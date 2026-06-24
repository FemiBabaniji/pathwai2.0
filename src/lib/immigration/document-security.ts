import {
  deriveProcessedDocumentScanStatus as deriveFounderDocumentScanStatus,
  isAcceleratorDocumentRetentionExpired,
  isImmigrationSensitiveDocumentClassification,
  validateAcceleratorDocumentUpload,
} from "@/lib/portal-system/document-security";
import { buildImmigrationDocumentFallbackPolicy } from "@/lib/immigration/document-policy";

export {
  deriveFounderDocumentScanStatus as deriveProcessedDocumentScanStatus,
  isAcceleratorDocumentRetentionExpired,
  isImmigrationSensitiveDocumentClassification,
  validateAcceleratorDocumentUpload,
};

export const buildImmigrationDocumentSecurityMetadata = buildImmigrationDocumentFallbackPolicy;

// Preserve the existing export name while the route layer finishes migrating
// to immigration-specific naming.
export const buildAcceleratorDocumentSecurityMetadata = buildImmigrationDocumentSecurityMetadata;
