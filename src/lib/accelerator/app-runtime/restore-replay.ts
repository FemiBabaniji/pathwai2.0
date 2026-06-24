import {
  buildTenantPortalMemberSetupRecords,
  type AcceleratorPortalAppArtifactRecord,
  type AcceleratorPortalInstance,
  type AcceleratorReleaseGraph,
  type AcceleratorStateEngineStore,
  type AcceleratorTenantPortalAppRuntime,
  type TenantPortalAppPackage,
} from "@/lib/accelerator/state-engine";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  buildTenantPortalMemberAccessJobRecords,
  buildTenantPortalSharedWidgetSyncJobRecords,
} from "./durable-records";
import {
  verifyTenantPortalAppArchiveFromObjectStore,
  type TenantPortalAppArchiveVerificationResult,
  type TenantPortalAppObjectStore,
} from "./archive-promotion";
import type { TenantPortalAppMemberAccessPlan } from "./member-access";
import {
  assertTenantPortalAppRestoreBundleValid,
  findTenantPortalAppArtifactFile,
  type TenantPortalAppArtifact,
  type TenantPortalAppBackupRestoreManifest,
  type TenantPortalAppRestoreValidationResult,
} from "./package-artifact";
import type { TenantPortalSharedWidgetSyncOutboxPlan } from "./shared-widget-sync";

export type TenantPortalAppRestoreReplayResult = {
  schema: "accelerator.tenant_portal_app_restore_replay_result";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  replayedAt: string;
  validation: TenantPortalAppRestoreValidationResult;
  archiveVerification: TenantPortalAppArchiveVerificationResult;
  backupRestoreManifest: TenantPortalAppBackupRestoreManifest;
  restoreOperationId: string;
  stagedWriteHash: string;
  persistedCounts: {
    portalInstances: 1;
    releaseGraphs: 1;
    artifactRecords: 1;
    memberAccessJobs: number;
    memberSetupSessions: number;
    memberIntakeRequests: number;
    sharedWidgetSyncJobs: number;
  };
  externalStateBackups: TenantPortalAppBackupRestoreManifest["externalStateBackups"];
  secretPolicy: TenantPortalAppBackupRestoreManifest["secretPolicy"];
};

export type TenantPortalAppExternalStateRecoveryProof = {
  schema: "accelerator.tenant_portal_app_external_state_recovery_proof";
  version: 1;
  stateKind: TenantPortalAppBackupRestoreManifest["externalStateBackups"][number]["stateKind"];
  artifactId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  proofId: string;
  recoveredAt: string;
  validated: true;
  evidenceHash: string;
};

export type TenantPortalAppRestoreReplayWriteSet = {
  schema: "accelerator.tenant_portal_app_restore_replay_write_set";
  version: 1;
  restoreOperationId: string;
  restoredAt: string;
  artifactRecord: AcceleratorPortalAppArtifactRecord;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
  memberAccessJobs: ReturnType<typeof buildTenantPortalMemberAccessJobRecords>;
  memberSetupSessions: ReturnType<typeof buildTenantPortalMemberSetupRecords>["sessions"];
  memberIntakeRequests: ReturnType<typeof buildTenantPortalMemberSetupRecords>["intakeRequests"];
  sharedWidgetSyncJobs: ReturnType<typeof buildTenantPortalSharedWidgetSyncJobRecords>;
};

export type TenantPortalAppRestoreTransactionalWriter = {
  writeTenantPortalAppRestore: (
    writeSet: TenantPortalAppRestoreReplayWriteSet,
  ) => Promise<TenantPortalAppRestoreTransactionCommit> | TenantPortalAppRestoreTransactionCommit;
};

export type TenantPortalAppRestoreTransactionCommit = {
  schema: "accelerator.tenant_portal_app_restore_transaction_commit";
  version: 1;
  restoreOperationId: string;
  stagedWriteHash: string;
  committedAt: string;
  atomic: true;
};

export async function replayTenantPortalAppRestoreContract(args: {
  appPackage: TenantPortalAppPackage;
  artifact: TenantPortalAppArtifact;
  artifactRecord: AcceleratorPortalAppArtifactRecord;
  externalStateRecoveryProofs: readonly TenantPortalAppExternalStateRecoveryProof[];
  objectStore: TenantPortalAppObjectStore;
  restoredAt: string;
  transactionalWriter: TenantPortalAppRestoreTransactionalWriter;
}): Promise<TenantPortalAppRestoreReplayResult> {
  const validation = assertTenantPortalAppRestoreBundleValid({
    appPackage: args.appPackage,
    artifact: args.artifact,
  });
  const portalApp = readArtifactJson<AcceleratorTenantPortalAppRuntime>(
    args.artifact,
    "app.runtime.json",
    "accelerator.tenant_portal_app_runtime",
  );
  const portalInstanceFile = readArtifactJson<AcceleratorPortalInstance & { appRuntime?: unknown }>(
    args.artifact,
    "app.portal-instance.json",
    "accelerator.portal_instance",
  );
  const { appRuntime: _appRuntime, ...portalInstance } = portalInstanceFile;
  const releaseGraph = readArtifactJson<AcceleratorReleaseGraph>(
    args.artifact,
    "app.release-graph.json",
    "accelerator.release_graph",
  );
  const memberAccessPlan = readArtifactJson<TenantPortalAppMemberAccessPlan>(
    args.artifact,
    "app.member-access-plan.json",
    "accelerator.tenant_portal_app_member_access_plan",
  );
  const sharedWidgetSyncPlan = readArtifactJson<TenantPortalSharedWidgetSyncOutboxPlan>(
    args.artifact,
    "app.shared-widget-sync-plan.json",
    "accelerator.tenant_portal_shared_widget_sync_outbox_plan",
  );
  readArtifactJson<Record<string, unknown>>(
    args.artifact,
    "app.installation.json",
    "accelerator.tenant_portal_app_install_contract",
  );
  readArtifactJson<Record<string, unknown>>(
    args.artifact,
    "app.provisioning-plan.json",
    "accelerator.tenant_portal_app_provisioning_plan",
  );
  const backupRestoreManifest = readPersistedBackupRestoreManifest(args.artifactRecord);

  assertBackupRestoreManifestMatchesArtifact(backupRestoreManifest, args.artifact, args.appPackage);
  assertArtifactRecordMatchesRestoreArtifact(args.artifactRecord, args.artifact, backupRestoreManifest);
  assertExternalStateRecoveryProofs({
    artifact: args.artifact,
    manifest: backupRestoreManifest,
    proofs: args.externalStateRecoveryProofs,
  });
  const archiveVerification = await verifyTenantPortalAppArchiveFromObjectStore({
    objectStore: args.objectStore,
    bucket: args.artifactRecord.objectStoreBucket,
    key: args.artifactRecord.objectStoreKey,
    expectedSha256: args.artifactRecord.archiveSha256,
    expectedArtifact: args.artifact,
  });
  if (archiveVerification.archiveByteLength !== args.artifactRecord.archiveByteLength) {
    throw new Error("Portal app archive byte length does not match the stored artifact record.");
  }

  const memberAccessJobs = buildTenantPortalMemberAccessJobRecords({
    plan: memberAccessPlan,
    createdAt: args.restoredAt,
  });

  const memberSetup = buildTenantPortalMemberSetupRecords({
    accessPlan: memberAccessPlan,
    createdAt: args.restoredAt,
    portalApp,
  });

  const sharedWidgetSyncJobs = buildTenantPortalSharedWidgetSyncJobRecords({
    plan: sharedWidgetSyncPlan,
    createdAt: args.restoredAt,
  });
  const restoreOperationId = `portal_app_restore_${hashAcceleratorPrimitiveValue({
    archiveSha256: args.artifactRecord.archiveSha256,
    artifactId: args.artifact.artifactId,
    bundleHash: args.artifact.bundleHash,
    packageId: args.appPackage.packageId,
  }).slice(0, 32)}`;
  const writeSet = {
    schema: "accelerator.tenant_portal_app_restore_replay_write_set",
    version: 1,
    restoreOperationId,
    restoredAt: args.restoredAt,
    artifactRecord: args.artifactRecord,
    portalInstance,
    releaseGraph,
    memberAccessJobs,
    memberSetupSessions: memberSetup.sessions,
    memberIntakeRequests: memberSetup.intakeRequests,
    sharedWidgetSyncJobs,
  } satisfies TenantPortalAppRestoreReplayWriteSet;
  const stagedWriteHash = hashRestoreWriteSet(writeSet);
  const transactionCommit = await args.transactionalWriter.writeTenantPortalAppRestore(writeSet);
  assertRestoreTransactionCommit({ transactionCommit, restoreOperationId, stagedWriteHash });

  return {
    schema: "accelerator.tenant_portal_app_restore_replay_result",
    version: 1,
    artifactId: args.artifact.artifactId,
    packageId: args.artifact.packageId,
    appId: args.artifact.appId,
    tenantId: args.artifact.tenantId,
    portalId: args.artifact.portalId,
    releaseId: args.artifact.releaseId,
    replayedAt: args.restoredAt,
    validation,
    archiveVerification,
    backupRestoreManifest,
    restoreOperationId,
    stagedWriteHash,
    persistedCounts: {
      portalInstances: 1,
      releaseGraphs: 1,
      artifactRecords: 1,
      memberAccessJobs: memberAccessJobs.length,
      memberSetupSessions: memberSetup.sessions.length,
      memberIntakeRequests: memberSetup.intakeRequests.length,
      sharedWidgetSyncJobs: sharedWidgetSyncJobs.length,
    },
    externalStateBackups: backupRestoreManifest.externalStateBackups,
    secretPolicy: backupRestoreManifest.secretPolicy,
  };
}

export function createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly(
  store: AcceleratorStateEngineStore,
): TenantPortalAppRestoreTransactionalWriter {
  return {
    writeTenantPortalAppRestore: async (writeSet) => {
      await store.recordPortalInstance(writeSet.portalInstance);
      await store.recordReleaseGraph(writeSet.releaseGraph);
      await store.recordPortalAppArtifact(writeSet.artifactRecord);
      for (const job of writeSet.memberAccessJobs) await store.recordPortalMemberAccessJob(job);
      for (const session of writeSet.memberSetupSessions) await store.recordPortalMemberSetupSession(session);
      for (const request of writeSet.memberIntakeRequests) await store.recordPortalMemberIntakeRequest(request);
      for (const job of writeSet.sharedWidgetSyncJobs) await store.recordSharedWidgetSyncJob(job);
      return {
        schema: "accelerator.tenant_portal_app_restore_transaction_commit",
        version: 1,
        restoreOperationId: writeSet.restoreOperationId,
        stagedWriteHash: hashRestoreWriteSet(writeSet),
        committedAt: writeSet.restoredAt,
        atomic: true,
      };
    },
  };
}

function readArtifactJson<T>(
  artifact: TenantPortalAppArtifact,
  path: string,
  schema: string,
): T {
  const file = findTenantPortalAppArtifactFile(artifact, path);
  if (!file) throw new Error(`Restore replay missing required artifact file ${path}.`);
  if (file.contentJson.schema !== schema) {
    throw new Error(`Restore replay expected ${path} to use schema ${schema}.`);
  }
  return file.contentJson as T;
}

function readPersistedBackupRestoreManifest(
  record: AcceleratorPortalAppArtifactRecord,
): TenantPortalAppBackupRestoreManifest {
  const manifest = record.backupRestoreManifest;
  if (manifest.schema !== "accelerator.tenant_portal_app_backup_restore_manifest") {
    throw new Error("Portal app restore requires a persisted backup/restore manifest.");
  }
  return manifest as TenantPortalAppBackupRestoreManifest;
}

function assertExternalStateRecoveryProofs(args: {
  artifact: TenantPortalAppArtifact;
  manifest: TenantPortalAppBackupRestoreManifest;
  proofs: readonly TenantPortalAppExternalStateRecoveryProof[];
}) {
  const proofByKind = new Map(args.proofs.map((proof) => [proof.stateKind, proof]));
  const errors = args.manifest.externalStateBackups.flatMap((requirement) => {
    const proof = proofByKind.get(requirement.stateKind);
    if (!proof) return [`missing ${requirement.stateKind} recovery proof`];
    if (proof.validated !== true) return [`${requirement.stateKind} recovery proof is not validated`];
    if (proof.artifactId !== args.artifact.artifactId) return [`${requirement.stateKind} recovery proof artifactId mismatch`];
    if (proof.tenantId !== args.artifact.tenantId) return [`${requirement.stateKind} recovery proof tenantId mismatch`];
    if (proof.portalId !== args.artifact.portalId) return [`${requirement.stateKind} recovery proof portalId mismatch`];
    if (proof.releaseId !== args.artifact.releaseId) return [`${requirement.stateKind} recovery proof releaseId mismatch`];
    if (!/^[a-f0-9]{64}$/i.test(proof.evidenceHash)) return [`${requirement.stateKind} recovery proof evidenceHash is invalid`];
    if (!proof.proofId.trim()) return [`${requirement.stateKind} recovery proof id is empty`];
    if (!proof.recoveredAt.trim()) return [`${requirement.stateKind} recovery proof recoveredAt is empty`];
    return [];
  });
  if (errors.length > 0) {
    throw new Error(`Portal app restore cannot replay before external state recovery is proven: ${errors.join("; ")}`);
  }
}

function assertRestoreTransactionCommit(args: {
  transactionCommit: TenantPortalAppRestoreTransactionCommit;
  restoreOperationId: string;
  stagedWriteHash: string;
}) {
  const errors: string[] = [];
  if (args.transactionCommit.schema !== "accelerator.tenant_portal_app_restore_transaction_commit") errors.push("commit schema mismatch");
  if (args.transactionCommit.atomic !== true) errors.push("restore commit was not atomic");
  if (args.transactionCommit.restoreOperationId !== args.restoreOperationId) errors.push("restore operation id mismatch");
  if (args.transactionCommit.stagedWriteHash !== args.stagedWriteHash) errors.push("staged write hash mismatch");
  if (!args.transactionCommit.committedAt.trim()) errors.push("commit timestamp missing");
  if (errors.length > 0) {
    throw new Error(`Portal app restore transaction commit is invalid: ${errors.join("; ")}`);
  }
}

function hashRestoreWriteSet(writeSet: TenantPortalAppRestoreReplayWriteSet) {
  return hashAcceleratorPrimitiveValue(writeSet);
}

function assertArtifactRecordMatchesRestoreArtifact(
  record: AcceleratorPortalAppArtifactRecord,
  artifact: TenantPortalAppArtifact,
  manifest: TenantPortalAppBackupRestoreManifest,
) {
  const errors: string[] = [];
  if (record.artifactId !== artifact.artifactId) errors.push("artifact record artifactId mismatch");
  if (record.packageId !== artifact.packageId) errors.push("artifact record packageId mismatch");
  if (record.appId !== artifact.appId) errors.push("artifact record appId mismatch");
  if (record.tenantId !== artifact.tenantId) errors.push("artifact record tenantId mismatch");
  if (record.portalId !== artifact.portalId) errors.push("artifact record portalId mismatch");
  if (record.releaseId !== artifact.releaseId) errors.push("artifact record releaseId mismatch");
  if (record.bundleHash !== artifact.bundleHash) errors.push("artifact record bundleHash mismatch");
  if (record.storageStatus !== "stored") errors.push("artifact record is not stored");
  if (record.archiveKind !== "zip_object_store_bundle") errors.push("artifact record is not a zip bundle");
  if (record.archiveMediaType !== "application/zip") errors.push("artifact record is not a zip media type");
  if (!record.archiveSha256 || record.archiveSha256 !== manifest.immutableArtifact.archiveSha256) {
    errors.push("artifact record archiveSha256 does not match backup manifest");
  }
  if (!record.objectStoreKey || record.objectStoreKey !== manifest.immutableArtifact.objectStoreKey) {
    errors.push("artifact record objectStoreKey does not match backup manifest");
  }
  if (
    typeof record.backupRestoreManifest.bundleHash === "string"
    && record.backupRestoreManifest.bundleHash !== artifact.bundleHash
  ) {
    errors.push("artifact record backup manifest bundleHash mismatch");
  }
  if (errors.length > 0) {
    throw new Error(`Portal app restore artifact record is not replayable: ${errors.join("; ")}`);
  }
}

function assertBackupRestoreManifestMatchesArtifact(
  manifest: TenantPortalAppBackupRestoreManifest,
  artifact: TenantPortalAppArtifact,
  appPackage: TenantPortalAppPackage,
) {
  const errors: string[] = [];
  if (manifest.artifactId !== artifact.artifactId) errors.push("artifactId mismatch");
  if (manifest.packageId !== artifact.packageId) errors.push("packageId mismatch");
  if (manifest.appId !== artifact.appId) errors.push("appId mismatch");
  if (manifest.tenantId !== artifact.tenantId) errors.push("tenantId mismatch");
  if (manifest.portalId !== artifact.portalId) errors.push("portalId mismatch");
  if (manifest.releaseId !== artifact.releaseId) errors.push("releaseId mismatch");
  if (manifest.bundleHash !== artifact.bundleHash) errors.push("bundleHash mismatch");
  if (manifest.restoreValidation.valid !== true) errors.push("manifest restore validation is not valid");
  if (manifest.restoreReplay.shortcutsAllowed !== false) errors.push("manifest allows restore shortcuts");
  if (manifest.secretPolicy.rawSecretsInBundle !== false) errors.push("manifest permits raw secrets in bundle");
  const manifestStateKinds = manifest.externalStateBackups.map((requirement) => requirement.stateKind).sort();
  const packageStateKinds = [...appPackage.restorePolicy.externalStateRequired].sort();
  if (JSON.stringify(manifestStateKinds) !== JSON.stringify(packageStateKinds)) {
    errors.push("external state recovery requirement set mismatch");
  }
  if (hashAcceleratorPrimitiveValue(manifest.metadataIndex) !== hashAcceleratorPrimitiveValue(artifact.backupMetadata)) {
    errors.push("manifest metadata index mismatch");
  }
  if (errors.length > 0) {
    throw new Error(`Portal app restore manifest does not match artifact: ${errors.join("; ")}`);
  }
}
