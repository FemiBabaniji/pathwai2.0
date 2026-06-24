import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorPrimitiveContractManifest,
  type AcceleratorPrimitiveContractManifest,
} from "@/lib/accelerator/packet/primitive-contracts";
import { buildAcceleratorWidgetProjectionManifest } from "@/lib/accelerator/portfolio/widget-projection-contracts";
import { buildAcceleratorPrimitiveModelPolicyManifest } from "./model-policy";
import { buildAcceleratorResourceRegistryManifest } from "./resources";
import {
  normalizeAcceleratorRuntimeFamily,
  type AcceleratorRuntimeFamily,
} from "./runtime-family";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";
import {
  ACCELERATOR_VECTOR_SCHEMA_VERSION,
  buildAcceleratorVectorRelease,
  type AcceleratorVectorRelease,
} from "./vector-governance";
import { buildAcceleratorWorkflowStateModelDecision } from "./workflow-state-model";

export const ACCELERATOR_PRIMITIVE_RELEASE_SCHEMA = "accelerator.primitive_release";
export const ACCELERATOR_PRIMITIVE_RELEASE_VERSION = 1;
export const ACCELERATOR_BLOCK_STREAM_SCHEMA_VERSION = "accelerator.portal.block_stream@1";
export const ACCELERATOR_MCP_SCHEMA_VERSION = "accelerator.mcp.runtime@2026-05-16.1";
export { ACCELERATOR_VECTOR_SCHEMA_VERSION } from "./vector-governance";

export type AcceleratorPrimitiveRelease = {
  schema: typeof ACCELERATOR_PRIMITIVE_RELEASE_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_RELEASE_VERSION;
  releaseId: string;
  runtimeFamily: AcceleratorRuntimeFamily;
  createdAt: string | null;
  manifestHash: string;
  primitiveManifest: AcceleratorPrimitiveContractManifest;
  resourceRegistryHash: string;
  resourceBindingVersions: Record<string, string>;
  widgetProjectionHash: string;
  workflowDefinitionHashes: Record<string, string>;
  workflowStateModel: ReturnType<typeof buildAcceleratorWorkflowStateModelDecision>;
  aiModelPolicyManifest: ReturnType<typeof buildAcceleratorPrimitiveModelPolicyManifest>;
  policyVersion: string;
  blockStreamSchemaVersion: string;
  vectorSchemaVersion: string;
  vectorRelease: AcceleratorVectorRelease;
  mcpSchemaVersion: string;
  migrationNotes: readonly string[];
};

export type AcceleratorPrimitiveReleaseStore = {
  recordRelease: (release: AcceleratorPrimitiveRelease) => Promise<void> | void;
};

export function buildAcceleratorPrimitiveRelease(args: {
  createdAt?: string | null;
  releaseId?: string | null;
  runtimeFamily?: AcceleratorRuntimeFamily | null;
  migrationNotes?: readonly string[];
} = {}): AcceleratorPrimitiveRelease {
  const runtimeFamily = normalizeAcceleratorRuntimeFamily(args.runtimeFamily);
  const primitiveManifest = buildAcceleratorPrimitiveContractManifest({ generatedAt: args.createdAt ?? null });
  const resourceRegistry = buildAcceleratorResourceRegistryManifest({ generatedAt: args.createdAt ?? null });
  const resourceBindingVersions = Object.fromEntries(
    resourceRegistry.resources.map((resource) => [resource.resourceId, resource.version]),
  );
  const widgetProjection = buildAcceleratorWidgetProjectionManifest({ generatedAt: args.createdAt ?? null });
  const aiModelPolicyManifest = buildAcceleratorPrimitiveModelPolicyManifest({ contracts: primitiveManifest.contracts });
  const workflowStateModel = buildAcceleratorWorkflowStateModelDecision();
  const vectorRelease = buildAcceleratorVectorRelease({ releaseId: args.releaseId ?? null, runtimeFamily });
  const manifestHash = hashAcceleratorPrimitiveValue({
    runtimeFamily,
    primitiveManifest,
    resourceRegistry,
    resourceBindingVersions,
    widgetProjection,
    aiModelPolicyManifest,
    workflowStateModel,
    blockStreamSchemaVersion: ACCELERATOR_BLOCK_STREAM_SCHEMA_VERSION,
    vectorRelease,
    mcpSchemaVersion: ACCELERATOR_MCP_SCHEMA_VERSION,
  });

  return {
    schema: ACCELERATOR_PRIMITIVE_RELEASE_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_RELEASE_VERSION,
    releaseId: args.releaseId ?? `accelerator-release:${manifestHash.slice(0, 16)}`,
    runtimeFamily,
    createdAt: args.createdAt ?? null,
    manifestHash,
    primitiveManifest,
    resourceRegistryHash: hashAcceleratorPrimitiveValue(resourceRegistry),
    resourceBindingVersions,
    widgetProjectionHash: hashAcceleratorPrimitiveValue(widgetProjection),
    workflowDefinitionHashes: {
      "accelerator.workflow.document_ingestion": hashAcceleratorPrimitiveValue("document-ingestion-v1"),
      "accelerator.workflow.document_upload": hashAcceleratorPrimitiveValue("document-upload-v1"),
      "accelerator.workflow.document_delete": hashAcceleratorPrimitiveValue("document-delete-v1"),
      "accelerator.workflow.document_context": hashAcceleratorPrimitiveValue("document-context-v1"),
      "accelerator.workflow.questionnaire_response": hashAcceleratorPrimitiveValue("questionnaire-response-v1"),
      "accelerator.workflow.profile_mutation": hashAcceleratorPrimitiveValue("profile-mutation-v1"),
      "accelerator.workflow.context_submission": hashAcceleratorPrimitiveValue("context-submission-v1"),
    },
    workflowStateModel,
    aiModelPolicyManifest,
    policyVersion: "2026-05-16.1",
    blockStreamSchemaVersion: ACCELERATOR_BLOCK_STREAM_SCHEMA_VERSION,
    vectorSchemaVersion: ACCELERATOR_VECTOR_SCHEMA_VERSION,
    vectorRelease,
    mcpSchemaVersion: ACCELERATOR_MCP_SCHEMA_VERSION,
    migrationNotes: args.migrationNotes ?? [
      "Primitive runtime release binds contracts, resources, widgets, workflow definitions, policy, vector schema, and MCP metadata.",
    ],
  };
}

export function createBestEffortSupabasePrimitiveReleaseStore(db: SupabaseClient): AcceleratorPrimitiveReleaseStore {
  return {
    recordRelease: async (release) => {
      try {
        await db.from("accelerator_primitive_releases").upsert({
          id: release.releaseId,
          runtime_family: release.runtimeFamily,
          manifest_hash: release.manifestHash,
          primitive_manifest: release.primitiveManifest,
          resource_versions: {
            registryHash: release.resourceRegistryHash,
            bindingVersions: release.resourceBindingVersions,
            blockStreamSchemaVersion: release.blockStreamSchemaVersion,
            vectorRelease: release.vectorRelease,
          },
          workflow_versions: release.workflowDefinitionHashes,
          workflow_state_model: release.workflowStateModel,
          widget_projection_version: release.widgetProjectionHash,
          ai_model_policies: release.aiModelPolicyManifest,
          vector_schema_version: release.vectorSchemaVersion,
          mcp_schema_version: release.mcpSchemaVersion,
          policy_version: release.policyVersion,
          migration_notes: release.migrationNotes,
          created_at: release.createdAt ?? new Date().toISOString(),
        });
      } catch {
        // Release recording is best-effort so runtime boot still works before migrations land.
      }
    },
  };
}

export async function ensureAcceleratorPrimitiveRuntimeRelease(args: {
  store?: AcceleratorPrimitiveReleaseStore | null;
  createdAt?: string | null;
  releaseId?: string | null;
  runtimeFamily?: AcceleratorRuntimeFamily | null;
  migrationNotes?: readonly string[];
} = {}) {
  const release = buildAcceleratorPrimitiveRelease({
    createdAt: args.createdAt ?? new Date().toISOString(),
    releaseId: args.releaseId ?? null,
    runtimeFamily: args.runtimeFamily ?? null,
    migrationNotes: args.migrationNotes,
  });
  await args.store?.recordRelease(release);
  return release;
}

export function buildAcceleratorPrimitiveReleaseAdvertisement(release: AcceleratorPrimitiveRelease) {
  return {
    schema: "accelerator.primitive_release_advertisement",
    version: 1,
    releaseId: release.releaseId,
    runtimeFamily: release.runtimeFamily,
    manifestHash: release.manifestHash,
    primitiveManifestSchema: release.primitiveManifest.schema,
    primitiveManifestVersion: release.primitiveManifest.version,
    primitiveCount: release.primitiveManifest.counts.total,
    resourceRegistryHash: release.resourceRegistryHash,
    resourceBindingVersions: release.resourceBindingVersions,
    workflowDefinitionHashes: release.workflowDefinitionHashes,
    workflowStateModel: release.workflowStateModel,
    aiModelPolicyManifest: release.aiModelPolicyManifest,
    widgetProjectionHash: release.widgetProjectionHash,
    vectorSchemaVersion: release.vectorSchemaVersion,
    vectorRelease: release.vectorRelease,
    mcpSchemaVersion: release.mcpSchemaVersion,
    policyVersion: release.policyVersion,
  };
}

export function assertAcceleratorPrimitiveKnownRelease(args: {
  release: AcceleratorPrimitiveRelease;
  expectedManifestHash?: string | null;
  knownReleaseIds?: readonly string[] | null;
}) {
  if (args.knownReleaseIds && !args.knownReleaseIds.includes(args.release.releaseId)) {
    return {
      allowed: false as const,
      reason: "unknown_release",
      releaseId: args.release.releaseId,
    };
  }

  if (args.expectedManifestHash && args.expectedManifestHash !== args.release.manifestHash) {
    return {
      allowed: false as const,
      reason: "manifest_hash_mismatch",
      releaseId: args.release.releaseId,
    };
  }

  return {
    allowed: true as const,
    reason: null,
    releaseId: args.release.releaseId,
  };
}
