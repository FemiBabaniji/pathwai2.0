import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorPortalInstance,
  AcceleratorReleaseGraph,
  AcceleratorTenantPortalAppRuntime,
  TenantPortalAppPackage,
} from "@/lib/accelerator/state-engine";
import { buildTenantPortalAppProvisioningPlan } from "@/lib/accelerator/state-engine/portal-app-provisioning";
import { buildTenantPortalAppMemberAccessPlan } from "./member-access";
import { buildTenantPortalSharedWidgetSyncOutboxPlan } from "./shared-widget-sync";

export type TenantPortalAppArtifactFile = {
  path: string;
  mediaType: "application/json";
  role:
    | "runtime"
    | "package_manifest"
    | "portal_instance"
    | "hierarchy"
    | "login_policy"
    | "member_access_plan"
    | "shared_widgets"
    | "shared_widget_sync_plan"
    | "release_graph"
    | "member_setup"
    | "provisioning_plan"
    | "install_contract";
  contentHash: string;
  contentJson: Record<string, unknown>;
};

export type TenantPortalAppBackupMetadataEntry = {
  path: string;
  role: TenantPortalAppArtifactFile["role"];
  mediaType: "application/json";
  contentHash: string;
  requiredForRestore: true;
};

export type TenantPortalAppBackupMetadataIndex = {
  schema: "accelerator.tenant_portal_app_backup_metadata_index";
  version: 1;
  artifactId: string;
  packageId: string;
  indexedFrom: "package-artifact.ts";
  requiredRuntimeFileSource: "portal-app-package.ts";
  outputs: {
    portalSetup: TenantPortalAppBackupMetadataEntry;
    metadata: readonly TenantPortalAppBackupMetadataEntry[];
    authPolicy: TenantPortalAppBackupMetadataEntry;
    accessPlan: TenantPortalAppBackupMetadataEntry;
    provisioningPlan: TenantPortalAppBackupMetadataEntry;
    widgetSyncPlan: TenantPortalAppBackupMetadataEntry;
    installContract: TenantPortalAppBackupMetadataEntry;
  };
  allRuntimeFiles: readonly TenantPortalAppBackupMetadataEntry[];
};

export type TenantPortalAppRestoreValidationResult = {
  schema: "accelerator.tenant_portal_app_restore_validation_result";
  version: 1;
  valid: boolean;
  requiredRuntimeFileSource: "portal-app-package.ts";
  requiredRuntimeFiles: readonly string[];
  presentRuntimeFiles: readonly string[];
  missingRuntimeFiles: readonly string[];
  unexpectedRuntimeFiles: readonly string[];
  duplicateRuntimeFiles: readonly string[];
  contentHashMismatches: readonly {
    path: string;
    expectedContentHash: string;
    actualContentHash: string;
  }[];
  semanticMismatches: readonly {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[];
  rawSecretMaterialFindings: readonly {
    path: string;
    jsonPath: string;
    key: string;
  }[];
};

export type TenantPortalAppImmutableArtifactReference = {
  status: "pending_archive_promotion" | "stored_immutable_version";
  archiveKind: "zip_object_store_bundle";
  storageMode: "content_addressed_object_store";
  objectStoreBucket: string | null;
  objectStoreKey: string | null;
  objectStoreUri: string | null;
  archiveMediaType: "application/zip";
  archiveByteLength: number | null;
  archiveSha256: string | null;
  rollbackPointer: string | null;
  promotedAt: string | null;
  overwritePolicy: "forbid_overwrite";
  versionedArtifact: true;
};

export type TenantPortalAppExternalStateBackupRequirement = {
  id: string;
  stateKind:
    | "database"
    | "object_store_contents"
    | "encrypted_secret_recovery"
    | "oauth_credentials"
    | "uploaded_assets"
    | "runtime_logs";
  required: true;
  bundleContainsRawState: false;
  recovery: string;
};

export type TenantPortalAppBackupRestoreManifest = {
  schema: "accelerator.tenant_portal_app_backup_restore_manifest";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  bundleHash: string;
  backupRole: "canonical_live_app_rebuild_artifact";
  immutableArtifact: TenantPortalAppImmutableArtifactReference;
  metadataIndex: TenantPortalAppBackupMetadataIndex;
  restoreValidation: TenantPortalAppRestoreValidationResult;
  restoreReplay: {
    mode: "install_contract_then_provisioning_plan";
    shortcutsAllowed: false;
    installContractFile: "app.installation.json";
    provisioningPlanFile: "app.provisioning-plan.json";
    temporalWorkflow: "accelerator.workflow.portal_app_provisioning";
    requiredBeforeReplay: readonly string[];
    replaySteps: readonly string[];
  };
  externalStateBackups: readonly TenantPortalAppExternalStateBackupRequirement[];
  secretPolicy: {
    rawSecretsInBundle: false;
    allowedSecretReferences: readonly string[];
    recoveryRequirement: "encrypted_secret_recovery_or_credential_rotation";
    detectedRawSecretPaths: readonly string[];
  };
};

export type TenantPortalAppArtifact = {
  schema: "accelerator.tenant_portal_app_artifact";
  version: 1;
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: "json_runtime_bundle";
  storage: {
    mode: "artifact_store_pending";
    productionReady: false;
    requiredFix: string;
  };
  files: readonly TenantPortalAppArtifactFile[];
  bundleHash: string;
  backupMetadata: TenantPortalAppBackupMetadataIndex;
  restoreValidation: TenantPortalAppRestoreValidationResult;
  installPlan: {
    expandsToRoutes: readonly string[];
    requiredFilesPresent: readonly string[];
    temporalEntrypoints: readonly string[];
    rollbackPointer: string | null;
    liveBundleContract: {
      sourceOfTruth: "zip_manifest_bundle";
      portalSetupFile: "app.portal-instance.json";
      runtimeFile: "app.runtime.json";
      loginAuthFile: "app.login-policy.json";
      memberAccessFile: "app.member-access-plan.json";
      memberSetupFile: "app.member-setup.json";
      provisioningFile: "app.provisioning-plan.json";
      recreateSteps: readonly string[];
    };
  };
};

export function buildTenantPortalAppArtifact(args: {
  appPackage: TenantPortalAppPackage;
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
}): TenantPortalAppArtifact {
  const files = buildArtifactFiles(args);
  const bundleHash = hashAcceleratorPrimitiveValue(files.map((file) => ({
    contentHash: file.contentHash,
    path: file.path,
    role: file.role,
  })));
  const artifactId = `portal_app_artifact_${bundleHash.slice(0, 32)}`;
  const restoreValidation = validateTenantPortalAppArtifactRuntimeFiles({
    appPackage: args.appPackage,
    files,
  });
  const backupMetadata = buildTenantPortalAppBackupMetadataIndex({
    artifactId,
    appPackage: args.appPackage,
    files,
  });

  return {
    schema: "accelerator.tenant_portal_app_artifact",
    version: 1,
    artifactId,
    packageId: args.appPackage.packageId,
    appId: args.appPackage.appId,
    tenantId: args.appPackage.tenantId,
    portalId: args.appPackage.portalId,
    releaseId: args.appPackage.releaseId,
    archiveKind: "json_runtime_bundle",
    storage: {
      mode: "artifact_store_pending",
      productionReady: false,
      requiredFix: "Persist this JSON runtime bundle as a zip/object-store artifact with checksum and rollback metadata.",
    },
    files,
    bundleHash,
    backupMetadata,
    restoreValidation,
    installPlan: {
      expandsToRoutes: args.appPackage.expandsTo.routes,
      requiredFilesPresent: files.map((file) => file.path),
      temporalEntrypoints: args.appPackage.temporalEntrypoints,
      rollbackPointer: null,
      liveBundleContract: {
        sourceOfTruth: "zip_manifest_bundle",
        portalSetupFile: "app.portal-instance.json",
        runtimeFile: "app.runtime.json",
        loginAuthFile: "app.login-policy.json",
        memberAccessFile: "app.member-access-plan.json",
        memberSetupFile: "app.member-setup.json",
        provisioningFile: "app.provisioning-plan.json",
        recreateSteps: [
          "read manifest.json and verify every contentHash",
          "upsert accelerator_portal_instances from app.portal-instance.json and app.runtime.json",
          "activate member auth from app.login-policy.json and app.member-access-plan.json",
          "queue member setup and intake from app.member-setup.json and app.provisioning-plan.json",
          "queue shared widget projections from app.shared-widget-sync-plan.json",
          "promote the restored release behind the member portal route",
        ],
      },
    },
  };
}

export function buildTenantPortalAppBackupRestoreManifest(args: {
  artifact: TenantPortalAppArtifact;
  archive?: {
    archiveKind: "zip_object_store_bundle";
    objectStoreBucket: string;
    objectStoreKey: string;
    objectStoreUri?: string | null;
    archiveMediaType: "application/zip";
    archiveByteLength: number | null;
    archiveSha256: string | null;
    rollbackPointer: string | null;
    promotedAt: string | null;
  } | null;
}): TenantPortalAppBackupRestoreManifest {
  const archive = args.archive ?? null;
  const detectedRawSecretPaths = args.artifact.restoreValidation.rawSecretMaterialFindings
    .map((finding) => `${finding.path}:${finding.jsonPath}`);

  return {
    schema: "accelerator.tenant_portal_app_backup_restore_manifest",
    version: 1,
    artifactId: args.artifact.artifactId,
    packageId: args.artifact.packageId,
    appId: args.artifact.appId,
    tenantId: args.artifact.tenantId,
    portalId: args.artifact.portalId,
    releaseId: args.artifact.releaseId,
    bundleHash: args.artifact.bundleHash,
    backupRole: "canonical_live_app_rebuild_artifact",
    immutableArtifact: {
      status: archive ? "stored_immutable_version" : "pending_archive_promotion",
      archiveKind: "zip_object_store_bundle",
      storageMode: "content_addressed_object_store",
      objectStoreBucket: archive?.objectStoreBucket ?? null,
      objectStoreKey: archive?.objectStoreKey ?? null,
      objectStoreUri: archive?.objectStoreUri ?? null,
      archiveMediaType: "application/zip",
      archiveByteLength: archive?.archiveByteLength ?? null,
      archiveSha256: archive?.archiveSha256 ?? null,
      rollbackPointer: archive?.rollbackPointer ?? null,
      promotedAt: archive?.promotedAt ?? null,
      overwritePolicy: "forbid_overwrite",
      versionedArtifact: true,
    },
    metadataIndex: args.artifact.backupMetadata,
    restoreValidation: args.artifact.restoreValidation,
    restoreReplay: {
      mode: "install_contract_then_provisioning_plan",
      shortcutsAllowed: false,
      installContractFile: "app.installation.json",
      provisioningPlanFile: "app.provisioning-plan.json",
      temporalWorkflow: "accelerator.workflow.portal_app_provisioning",
      requiredBeforeReplay: [
        "verify manifest.json and every runtime file contentHash",
        "reject restore when portal-app-package.ts requiredRuntimeFiles are missing or unexpected files are present",
        "reject restore when raw secret material is embedded in the bundle",
        "recover external state snapshots before promoting member-facing routes",
      ],
      replaySteps: args.artifact.installPlan.liveBundleContract.recreateSteps,
    },
    externalStateBackups: PORTAL_APP_EXTERNAL_STATE_BACKUP_REQUIREMENTS,
    secretPolicy: {
      rawSecretsInBundle: false,
      allowedSecretReferences: [
        "vault://",
        "secret://",
        "kms://",
        "aws-secretsmanager://",
        "gcp-secretmanager://",
        "azure-keyvault://",
      ],
      recoveryRequirement: "encrypted_secret_recovery_or_credential_rotation",
      detectedRawSecretPaths,
    },
  };
}

export function validateTenantPortalAppRestoreBundle(args: {
  appPackage: TenantPortalAppPackage;
  artifact: TenantPortalAppArtifact;
}): TenantPortalAppRestoreValidationResult {
  return validateTenantPortalAppArtifactRuntimeFiles({
    appPackage: args.appPackage,
    files: args.artifact.files,
  });
}

export function assertTenantPortalAppRestoreBundleValid(args: {
  appPackage: TenantPortalAppPackage;
  artifact: TenantPortalAppArtifact;
}): TenantPortalAppRestoreValidationResult {
  const validation = validateTenantPortalAppRestoreBundle(args);
  if (!validation.valid) {
    throw new Error(`Portal app restore bundle is invalid: ${describeRestoreValidationErrors(validation).join("; ")}`);
  }
  return validation;
}

export function findTenantPortalAppArtifactFile(
  artifact: TenantPortalAppArtifact,
  path: string,
): TenantPortalAppArtifactFile | null {
  return artifact.files.find((file) => file.path === path) ?? null;
}

function buildArtifactFiles(args: {
  appPackage: TenantPortalAppPackage;
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
}): TenantPortalAppArtifactFile[] {
  const selectedUserTargets = args.portalApp.login.accessPolicy.selectedUserIds.map((userId) => ({
    userId,
    portalId: args.portalInstance.portalId,
  }));
  const memberAccessPlan = buildTenantPortalAppMemberAccessPlan({
    portalApp: args.portalApp,
    targets: selectedUserTargets,
  });
  const provisioningPlan = buildTenantPortalAppProvisioningPlan({
    portalApp: args.portalApp,
    targets: selectedUserTargets,
  });
  const sharedWidgetSyncPlan = buildTenantPortalSharedWidgetSyncOutboxPlan({
    portalApp: args.portalApp,
  });

  return [
    artifactFile("app.runtime.json", "runtime", args.portalApp),
    artifactFile("app.package.json", "package_manifest", args.appPackage),
    artifactFile("app.portal-instance.json", "portal_instance", {
      ...args.portalInstance,
      appRuntime: {
        contentHash: hashAcceleratorPrimitiveValue(args.portalApp),
        path: "app.runtime.json",
      },
    }),
    artifactFile("app.hierarchy.json", "hierarchy", args.portalApp.hierarchy),
    artifactFile("app.login-policy.json", "login_policy", {
      login: args.portalApp.login,
      accessPolicy: args.portalInstance.accessPolicy,
      selectedUserCount: args.portalInstance.selectedUserCount,
      authActivation: {
        memberAccessPlanPath: "app.member-access-plan.json",
        requiresTenantMembership: true,
        requiresRelationshipTuples: true,
        sessionTable: "tenant_member_sessions",
      },
    }),
    artifactFile("app.member-access-plan.json", "member_access_plan", memberAccessPlan),
    artifactFile("app.shared-widgets.json", "shared_widgets", args.portalApp.sharedWidgets),
    artifactFile("app.shared-widget-sync-plan.json", "shared_widget_sync_plan", sharedWidgetSyncPlan),
    artifactFile("app.release-graph.json", "release_graph", args.releaseGraph),
    artifactFile("app.member-setup.json", "member_setup", args.portalApp.memberSetup),
    artifactFile("app.provisioning-plan.json", "provisioning_plan", provisioningPlan),
    artifactFile("app.installation.json", "install_contract", {
      schema: "accelerator.tenant_portal_app_install_contract",
      version: 1,
      appId: args.portalApp.appId,
      tenantId: args.portalApp.tenantId,
      portalId: args.portalInstance.portalId,
      releaseId: args.portalApp.blueprintReleaseId,
      bundleRole: "live_app_recreation_source",
      files: {
        runtime: "app.runtime.json",
        packageManifest: "app.package.json",
        portalInstance: "app.portal-instance.json",
        hierarchy: "app.hierarchy.json",
        loginPolicy: "app.login-policy.json",
        memberAccessPlan: "app.member-access-plan.json",
        memberSetup: "app.member-setup.json",
        provisioningPlan: "app.provisioning-plan.json",
        sharedWidgets: "app.shared-widgets.json",
        sharedWidgetSyncPlan: "app.shared-widget-sync-plan.json",
        releaseGraph: "app.release-graph.json",
      },
      restores: {
        portalInstanceTable: "accelerator_portal_instances",
        artifactTable: "accelerator_portal_app_artifacts",
        memberAccessTables: [
          "tenant_invitations",
          "tenant_members",
          "tenant_relationship_tuples",
          "tenant_member_sessions",
          "accelerator_portal_member_access_jobs",
        ],
        memberSetupTables: [
          "accelerator_portal_member_setup_sessions",
          "accelerator_portal_member_intake_requests",
        ],
        sharedWidgetSyncTable: "accelerator_shared_widget_sync_jobs",
      },
      verification: {
        bundleHashInput: "all logical file paths, roles, and content hashes",
        routeEntrypoint: `/app/portal/${encodeURIComponent(args.portalInstance.portalId)}?releaseId=${encodeURIComponent(args.portalApp.blueprintReleaseId)}`,
      },
    }),
  ];
}

function artifactFile(
  path: string,
  role: TenantPortalAppArtifactFile["role"],
  contentJson: Record<string, unknown>,
): TenantPortalAppArtifactFile {
  return {
    path,
    role,
    mediaType: "application/json",
    contentHash: hashAcceleratorPrimitiveValue(contentJson),
    contentJson,
  };
}

function buildTenantPortalAppBackupMetadataIndex(args: {
  artifactId: string;
  appPackage: TenantPortalAppPackage;
  files: readonly TenantPortalAppArtifactFile[];
}): TenantPortalAppBackupMetadataIndex {
  return {
    schema: "accelerator.tenant_portal_app_backup_metadata_index",
    version: 1,
    artifactId: args.artifactId,
    packageId: args.appPackage.packageId,
    indexedFrom: "package-artifact.ts",
    requiredRuntimeFileSource: "portal-app-package.ts",
    outputs: {
      portalSetup: requireBackupMetadataEntry(args.files, "app.portal-instance.json"),
      metadata: [
        requireBackupMetadataEntry(args.files, "app.runtime.json"),
        requireBackupMetadataEntry(args.files, "app.package.json"),
        requireBackupMetadataEntry(args.files, "app.hierarchy.json"),
        requireBackupMetadataEntry(args.files, "app.shared-widgets.json"),
        requireBackupMetadataEntry(args.files, "app.release-graph.json"),
      ],
      authPolicy: requireBackupMetadataEntry(args.files, "app.login-policy.json"),
      accessPlan: requireBackupMetadataEntry(args.files, "app.member-access-plan.json"),
      provisioningPlan: requireBackupMetadataEntry(args.files, "app.provisioning-plan.json"),
      widgetSyncPlan: requireBackupMetadataEntry(args.files, "app.shared-widget-sync-plan.json"),
      installContract: requireBackupMetadataEntry(args.files, "app.installation.json"),
    },
    allRuntimeFiles: args.appPackage.requiredRuntimeFiles.map((path) => requireBackupMetadataEntry(args.files, path)),
  };
}

function requireBackupMetadataEntry(
  files: readonly TenantPortalAppArtifactFile[],
  path: string,
): TenantPortalAppBackupMetadataEntry {
  const file = files.find((candidate) => candidate.path === path);
  if (!file) throw new Error(`Backup metadata index is missing required artifact file ${path}.`);
  return {
    path: file.path,
    role: file.role,
    mediaType: file.mediaType,
    contentHash: file.contentHash,
    requiredForRestore: true,
  };
}

function validateTenantPortalAppArtifactRuntimeFiles(args: {
  appPackage: TenantPortalAppPackage;
  files: readonly TenantPortalAppArtifactFile[];
}): TenantPortalAppRestoreValidationResult {
  const requiredRuntimeFiles = args.appPackage.requiredRuntimeFiles;
  const presentRuntimeFiles = args.files.map((file) => file.path);
  const required = new Set(requiredRuntimeFiles);
  const present = new Set(presentRuntimeFiles);
  const seen = new Set<string>();
  const duplicateRuntimeFiles = presentRuntimeFiles.filter((path) => {
    if (seen.has(path)) return true;
    seen.add(path);
    return false;
  });
  const contentHashMismatches = args.files.flatMap((file) => {
    const actualContentHash = hashAcceleratorPrimitiveValue(file.contentJson);
    return actualContentHash === file.contentHash
      ? []
      : [{
        path: file.path,
        expectedContentHash: file.contentHash,
        actualContentHash,
      }];
  });
  const rawSecretMaterialFindings = args.files.flatMap((file) => (
    findRawSecretMaterial(file.contentJson).map((finding) => ({
      path: file.path,
      ...finding,
    }))
  ));
  const missingRuntimeFiles = requiredRuntimeFiles.filter((path) => !present.has(path));
  const unexpectedRuntimeFiles = presentRuntimeFiles.filter((path) => !required.has(path));
  const semanticMismatches = validateTenantPortalAppSemanticIntegrity(args);

  return {
    schema: "accelerator.tenant_portal_app_restore_validation_result",
    version: 1,
    valid: missingRuntimeFiles.length === 0
      && unexpectedRuntimeFiles.length === 0
      && duplicateRuntimeFiles.length === 0
      && contentHashMismatches.length === 0
      && semanticMismatches.length === 0
      && rawSecretMaterialFindings.length === 0,
    requiredRuntimeFileSource: "portal-app-package.ts",
    requiredRuntimeFiles,
    presentRuntimeFiles,
    missingRuntimeFiles,
    unexpectedRuntimeFiles,
    duplicateRuntimeFiles,
    contentHashMismatches,
    semanticMismatches,
    rawSecretMaterialFindings,
  };
}

function describeRestoreValidationErrors(validation: TenantPortalAppRestoreValidationResult) {
  const errors: string[] = [];
  if (validation.missingRuntimeFiles.length > 0) {
    errors.push(`missing runtime files: ${validation.missingRuntimeFiles.join(", ")}`);
  }
  if (validation.unexpectedRuntimeFiles.length > 0) {
    errors.push(`unexpected runtime files: ${validation.unexpectedRuntimeFiles.join(", ")}`);
  }
  if (validation.duplicateRuntimeFiles.length > 0) {
    errors.push(`duplicate runtime files: ${validation.duplicateRuntimeFiles.join(", ")}`);
  }
  if (validation.contentHashMismatches.length > 0) {
    errors.push(`content hash mismatches: ${validation.contentHashMismatches.map((mismatch) => mismatch.path).join(", ")}`);
  }
  if (validation.semanticMismatches.length > 0) {
    errors.push(`semantic mismatches: ${validation.semanticMismatches.map((mismatch) => `${mismatch.path}:${mismatch.jsonPath}`).join(", ")}`);
  }
  if (validation.rawSecretMaterialFindings.length > 0) {
    errors.push(`raw secret material: ${validation.rawSecretMaterialFindings.map((finding) => `${finding.path}:${finding.jsonPath}`).join(", ")}`);
  }
  return errors.length ? errors : ["unknown validation failure"];
}

function validateTenantPortalAppSemanticIntegrity(args: {
  appPackage: TenantPortalAppPackage;
  files: readonly TenantPortalAppArtifactFile[];
}) {
  const mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[] = [];
  const readFile = (path: string) => args.files.find((file) => file.path === path)?.contentJson ?? null;
  const runtime = readFile("app.runtime.json");
  const packageManifest = readFile("app.package.json");
  const portalInstance = readFile("app.portal-instance.json");
  const hierarchy = readFile("app.hierarchy.json");
  const loginPolicy = readFile("app.login-policy.json");
  const memberAccessPlan = readFile("app.member-access-plan.json");
  const sharedWidgets = readFile("app.shared-widgets.json");
  const sharedWidgetSyncPlan = readFile("app.shared-widget-sync-plan.json");
  const releaseGraph = readFile("app.release-graph.json");
  const memberSetup = readFile("app.member-setup.json");
  const provisioningPlan = readFile("app.provisioning-plan.json");
  const installContract = readFile("app.installation.json");
  const expectedIdentity = {
    appId: args.appPackage.appId,
    tenantId: args.appPackage.tenantId,
    portalId: args.appPackage.portalId,
    releaseId: args.appPackage.releaseId,
    packageId: args.appPackage.packageId,
  };
  const runtimeReleaseId = readStringPath(runtime, "blueprintReleaseId");
  const runtimePortalId = readStringPath(runtime, "hierarchy.portalId");
  const runtimeAccessMode = readStringPath(runtime, "login.accessPolicy.mode");
  const runtimeSelectedUsers = readStringArrayPath(runtime, "login.accessPolicy.selectedUserIds");

  const expectedSchemas = {
    "app.runtime.json": "accelerator.tenant_portal_app_runtime",
    "app.package.json": "accelerator.tenant_portal_app_package",
    "app.portal-instance.json": "accelerator.portal_instance",
    "app.hierarchy.json": "accelerator.tenant_portal_app_hierarchy",
    "app.login-policy.json": "",
    "app.member-access-plan.json": "accelerator.tenant_portal_app_member_access_plan",
    "app.shared-widgets.json": "accelerator.tenant_shared_widget_sync_policy",
    "app.shared-widget-sync-plan.json": "accelerator.tenant_portal_shared_widget_sync_outbox_plan",
    "app.release-graph.json": "accelerator.release_graph",
    "app.provisioning-plan.json": "accelerator.tenant_portal_app_provisioning_plan",
    "app.installation.json": "accelerator.tenant_portal_app_install_contract",
  };
  for (const [path, schema] of Object.entries(expectedSchemas)) {
    if (schema) {
      expectField(mismatches, path, "schema", schema, readStringPath(readFile(path), "schema"), "artifact file schema must be canonical");
    }
  }

  expectField(mismatches, "app.package.json", "packageId", expectedIdentity.packageId, readStringPath(packageManifest, "packageId"), "package manifest must match the package being validated");
  expectField(mismatches, "app.package.json", "appId", expectedIdentity.appId, readStringPath(packageManifest, "appId"), "package manifest appId must match");
  expectField(mismatches, "app.package.json", "tenantId", expectedIdentity.tenantId, readStringPath(packageManifest, "tenantId"), "package manifest tenantId must match");
  expectField(mismatches, "app.package.json", "portalId", expectedIdentity.portalId, readStringPath(packageManifest, "portalId"), "package manifest portalId must match");
  expectField(mismatches, "app.package.json", "releaseId", expectedIdentity.releaseId, readStringPath(packageManifest, "releaseId"), "package manifest releaseId must match");
  expectStringArrayField(
    mismatches,
    "app.package.json",
    "requiredRuntimeFiles",
    args.appPackage.requiredRuntimeFiles,
    readStringArrayPath(packageManifest, "requiredRuntimeFiles"),
    "package manifest requiredRuntimeFiles must match portal-app-package.ts output",
  );

  expectField(mismatches, "app.runtime.json", "appId", expectedIdentity.appId, readStringPath(runtime, "appId"), "runtime appId must match");
  expectField(mismatches, "app.runtime.json", "tenantId", expectedIdentity.tenantId, readStringPath(runtime, "tenantId"), "runtime tenantId must match");
  expectField(mismatches, "app.runtime.json", "hierarchy.portalId", expectedIdentity.portalId, runtimePortalId, "runtime hierarchy portalId must match");
  expectField(mismatches, "app.runtime.json", "blueprintReleaseId", expectedIdentity.releaseId, runtimeReleaseId, "runtime releaseId must match");

  expectField(mismatches, "app.portal-instance.json", "tenantId", expectedIdentity.tenantId, readStringPath(portalInstance, "tenantId"), "portal instance tenantId must match");
  expectField(mismatches, "app.portal-instance.json", "portalId", expectedIdentity.portalId, readStringPath(portalInstance, "portalId"), "portal instance portalId must match");
  expectField(mismatches, "app.portal-instance.json", "blueprintReleaseId", expectedIdentity.releaseId, readStringPath(portalInstance, "blueprintReleaseId"), "portal instance releaseId must match");
  expectField(mismatches, "app.portal-instance.json", "selectedUserCount", String(runtimeSelectedUsers.length), String(readNumberPath(portalInstance, "selectedUserCount") ?? ""), "portal instance selectedUserCount must match runtime selected users");
  validateAccessPolicyMatchesRuntime({
    mismatches,
    path: "app.portal-instance.json",
    policyPath: "accessPolicy",
    policy: readPath(portalInstance, "accessPolicy"),
    runtime,
    runtimeSelectedUsers,
  });
  expectField(
    mismatches,
    "app.portal-instance.json",
    "appRuntime.contentHash",
    hashAcceleratorPrimitiveValue(runtime ?? {}),
    readStringPath(portalInstance, "appRuntime.contentHash"),
    "portal instance appRuntime hash must point at app.runtime.json",
  );

  expectField(mismatches, "app.hierarchy.json", "portalId", expectedIdentity.portalId, readStringPath(hierarchy, "portalId"), "hierarchy portalId must match");
  expectField(mismatches, "app.login-policy.json", "login.accessPolicy.mode", readStringPath(runtime, "login.accessPolicy.mode"), readStringPath(loginPolicy, "login.accessPolicy.mode"), "login policy mode must match runtime login policy");
  expectStringArrayField(
    mismatches,
    "app.login-policy.json",
    "login.accessPolicy.selectedUserIds",
    runtimeSelectedUsers,
    readStringArrayPath(loginPolicy, "login.accessPolicy.selectedUserIds"),
    "login policy selected users must match runtime",
  );
  validateAccessPolicyMatchesRuntime({
    mismatches,
    path: "app.login-policy.json",
    policyPath: "accessPolicy",
    policy: readPath(loginPolicy, "accessPolicy"),
    runtime,
    runtimeSelectedUsers,
  });
  expectField(
    mismatches,
    "app.login-policy.json",
    "selectedUserCount",
    String(runtimeSelectedUsers.length),
    String(readNumberPath(loginPolicy, "selectedUserCount") ?? ""),
    "login selectedUserCount must match selected users",
  );

  validatePlanIdentity(mismatches, "app.member-access-plan.json", memberAccessPlan, {
    appId: expectedIdentity.appId,
    tenantId: expectedIdentity.tenantId,
    portalId: expectedIdentity.portalId,
    releaseId: expectedIdentity.releaseId,
  });
  expectField(
    mismatches,
    "app.member-access-plan.json",
    "targetCount",
    String(runtimeSelectedUsers.length),
    String(readNumberPath(memberAccessPlan, "targetCount") ?? ""),
    "member access target count must match runtime selected users",
  );
  expectStringArrayField(
    mismatches,
    "app.member-access-plan.json",
    "inviteJobs[].targetUserId",
    runtimeSelectedUsers,
    readArrayPath(memberAccessPlan, "inviteJobs").map((job) => readStringPath(job, "targetUserId")).filter(Boolean),
    "member access invite targets must match selected users",
  );
  expectStringArrayField(
    mismatches,
    "app.member-access-plan.json",
    "membershipJobs[].targetUserId",
    runtimeSelectedUsers,
    readArrayPath(memberAccessPlan, "membershipJobs").map((job) => readStringPath(job, "targetUserId")).filter(Boolean),
    "member access membership targets must match selected users",
  );
  expectStringArrayField(
    mismatches,
    "app.member-access-plan.json",
    "relationshipTuples[].subject",
    runtimeSelectedUsers.map((userId) => `user:${userId}`),
    readArrayPath(memberAccessPlan, "relationshipTuples").map((tuple) => readStringPath(tuple, "subject")).filter(Boolean),
    "member access relationship subjects must match selected users",
  );
  expectStringArrayField(
    mismatches,
    "app.member-access-plan.json",
    "relationshipTuples[].relation",
    runtimeSelectedUsers.map(() => readStringPath(runtime, "login.accessPolicy.requiredRelationship.relation")),
    readArrayPath(memberAccessPlan, "relationshipTuples").map((tuple) => readStringPath(tuple, "relation")).filter(Boolean),
    "member access relationship relations must match runtime access policy",
  );
  expectStringArrayField(
    mismatches,
    "app.member-access-plan.json",
    "relationshipTuples[].object",
    runtimeSelectedUsers.map(() => `${readStringPath(runtime, "login.accessPolicy.requiredRelationship.objectType")}:${expectedIdentity.portalId}`),
    readArrayPath(memberAccessPlan, "relationshipTuples").map((tuple) => readStringPath(tuple, "object")).filter(Boolean),
    "member access relationship objects must match portal object scope",
  );

  expectField(mismatches, "app.shared-widgets.json", "routes", JSON.stringify(readArrayPath(runtime, "sharedWidgets.routes")), JSON.stringify(readArrayPath(sharedWidgets, "routes")), "shared widget policy routes must match runtime");
  validatePlanIdentity(mismatches, "app.shared-widget-sync-plan.json", sharedWidgetSyncPlan, {
    appId: expectedIdentity.appId,
    tenantId: expectedIdentity.tenantId,
    portalId: expectedIdentity.portalId,
    releaseId: expectedIdentity.releaseId,
  });
  expectField(
    mismatches,
    "app.shared-widget-sync-plan.json",
    "jobCount",
    String(readArrayPath(sharedWidgetSyncPlan, "jobs").length),
    String(readNumberPath(sharedWidgetSyncPlan, "jobCount") ?? ""),
    "shared widget sync jobCount must match jobs",
  );

  expectField(mismatches, "app.release-graph.json", "tenantId", expectedIdentity.tenantId, readStringPath(releaseGraph, "tenantId"), "release graph tenantId must match");
  expectField(mismatches, "app.release-graph.json", "portalId", expectedIdentity.portalId, readStringPath(releaseGraph, "portalId"), "release graph portalId must match");
  expectField(mismatches, "app.release-graph.json", "releaseId", expectedIdentity.releaseId, readStringPath(releaseGraph, "releaseId"), "release graph releaseId must match");

  expectField(mismatches, "app.member-setup.json", "portalSetupPrimitive", readStringPath(runtime, "memberSetup.portalSetupPrimitive"), readStringPath(memberSetup, "portalSetupPrimitive"), "member setup primitive must match runtime");
  validatePlanIdentity(mismatches, "app.provisioning-plan.json", provisioningPlan, {
    appId: expectedIdentity.appId,
    tenantId: expectedIdentity.tenantId,
    portalId: null,
    releaseId: expectedIdentity.releaseId,
  });
  expectField(mismatches, "app.provisioning-plan.json", "targetCount", String(runtimeSelectedUsers.length), String(readNumberPath(provisioningPlan, "targetCount") ?? ""), "provisioning target count must match selected users");
  expectStringArrayField(
    mismatches,
    "app.provisioning-plan.json",
    "batches[].targets[].targetUserId",
    runtimeSelectedUsers,
    readArrayPath(provisioningPlan, "batches").flatMap((batch) => readArrayPath(batch, "targets").map((target) => readStringPath(target, "targetUserId")).filter(Boolean)),
    "provisioning targets must match selected users",
  );
  expectField(mismatches, "app.provisioning-plan.json", "security.accessMode", runtimeAccessMode, readStringPath(provisioningPlan, "security.accessMode"), "provisioning access mode must match runtime");
  expectField(
    mismatches,
    "app.provisioning-plan.json",
    "security.selectedUsersOnly",
    String(runtimeAccessMode === "selected_users"),
    String(readBooleanPath(provisioningPlan, "security.selectedUsersOnly") ?? ""),
    "provisioning selected-user gate must match runtime access mode",
  );
  expectField(
    mismatches,
    "app.provisioning-plan.json",
    "security.communitySelfServe",
    String(runtimeAccessMode === "tenant_members"),
    String(readBooleanPath(provisioningPlan, "security.communitySelfServe") ?? ""),
    "provisioning community self-serve gate must match runtime access mode",
  );
  expectField(mismatches, "app.provisioning-plan.json", "security.draftReadsAllowed", "false", String(readBooleanPath(provisioningPlan, "security.draftReadsAllowed") ?? ""), "provisioning must not restore with draft reads enabled");

  expectField(mismatches, "app.installation.json", "appId", expectedIdentity.appId, readStringPath(installContract, "appId"), "install contract appId must match");
  expectField(mismatches, "app.installation.json", "tenantId", expectedIdentity.tenantId, readStringPath(installContract, "tenantId"), "install contract tenantId must match");
  expectField(mismatches, "app.installation.json", "portalId", expectedIdentity.portalId, readStringPath(installContract, "portalId"), "install contract portalId must match");
  expectField(mismatches, "app.installation.json", "releaseId", expectedIdentity.releaseId, readStringPath(installContract, "releaseId"), "install contract releaseId must match");
  expectInstallContractFiles(mismatches, installContract);

  return mismatches;
}

function validatePlanIdentity(
  mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[],
  path: string,
  value: unknown,
  expected: { appId: string; tenantId: string; portalId: string | null; releaseId: string },
) {
  expectField(mismatches, path, "appId", expected.appId, readStringPath(value, "appId"), "plan appId must match");
  expectField(mismatches, path, "tenantId", expected.tenantId, readStringPath(value, "tenantId"), "plan tenantId must match");
  if (expected.portalId) expectField(mismatches, path, "portalId", expected.portalId, readStringPath(value, "portalId"), "plan portalId must match");
  const actualReleaseId = readStringPath(value, "releaseId") || readStringPath(value, "blueprintReleaseId");
  expectField(mismatches, path, "releaseId", expected.releaseId, actualReleaseId, "plan releaseId must match");
}

function validateAccessPolicyMatchesRuntime(args: {
  mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[];
  path: string;
  policyPath: string;
  policy: unknown;
  runtime: unknown;
  runtimeSelectedUsers: readonly string[];
}) {
  expectField(
    args.mismatches,
    args.path,
    `${args.policyPath}.mode`,
    readStringPath(args.runtime, "login.accessPolicy.mode"),
    readStringPath(args.policy, "mode"),
    "access policy mode must match runtime",
  );
  expectField(
    args.mismatches,
    args.path,
    `${args.policyPath}.loginSurface`,
    readStringPath(args.runtime, "login.accessPolicy.loginSurface"),
    readStringPath(args.policy, "loginSurface"),
    "access policy login surface must match runtime",
  );
  expectField(
    args.mismatches,
    args.path,
    `${args.policyPath}.allowTenantAdmins`,
    String(readBooleanPath(args.runtime, "login.accessPolicy.allowTenantAdmins") ?? ""),
    String(readBooleanPath(args.policy, "allowTenantAdmins") ?? ""),
    "access policy tenant-admin allowance must match runtime",
  );
  expectStringArrayField(
    args.mismatches,
    args.path,
    `${args.policyPath}.selectedUserIds`,
    args.runtimeSelectedUsers,
    readStringArrayPath(args.policy, "selectedUserIds"),
    "access policy selected users must match runtime selected users",
  );
  expectField(
    args.mismatches,
    args.path,
    `${args.policyPath}.requiredRelationship.relation`,
    readStringPath(args.runtime, "login.accessPolicy.requiredRelationship.relation"),
    readStringPath(args.policy, "requiredRelationship.relation"),
    "access policy required relationship relation must match runtime",
  );
  expectField(
    args.mismatches,
    args.path,
    `${args.policyPath}.requiredRelationship.objectType`,
    readStringPath(args.runtime, "login.accessPolicy.requiredRelationship.objectType"),
    readStringPath(args.policy, "requiredRelationship.objectType"),
    "access policy required relationship object type must match runtime",
  );
}

function expectInstallContractFiles(
  mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[],
  installContract: unknown,
) {
  const expectedFiles = {
    "files.runtime": "app.runtime.json",
    "files.packageManifest": "app.package.json",
    "files.portalInstance": "app.portal-instance.json",
    "files.hierarchy": "app.hierarchy.json",
    "files.loginPolicy": "app.login-policy.json",
    "files.memberAccessPlan": "app.member-access-plan.json",
    "files.memberSetup": "app.member-setup.json",
    "files.provisioningPlan": "app.provisioning-plan.json",
    "files.sharedWidgets": "app.shared-widgets.json",
    "files.sharedWidgetSyncPlan": "app.shared-widget-sync-plan.json",
    "files.releaseGraph": "app.release-graph.json",
  };
  for (const [jsonPath, expected] of Object.entries(expectedFiles)) {
    expectField(mismatches, "app.installation.json", jsonPath, expected, readStringPath(installContract, jsonPath), "install contract file map must be canonical");
  }
}

function expectField(
  mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[],
  path: string,
  jsonPath: string,
  expected: string,
  actual: string,
  reason: string,
) {
  if (expected !== actual) mismatches.push({ path, jsonPath, expected, actual, reason });
}

function expectStringArrayField(
  mismatches: {
    path: string;
    jsonPath: string;
    expected: string;
    actual: string;
    reason: string;
  }[],
  path: string,
  jsonPath: string,
  expected: readonly string[],
  actual: readonly string[],
  reason: string,
) {
  const normalizedExpected = [...expected].sort();
  const normalizedActual = [...actual].sort();
  if (JSON.stringify(normalizedExpected) !== JSON.stringify(normalizedActual)) {
    mismatches.push({
      path,
      jsonPath,
      expected: JSON.stringify(normalizedExpected),
      actual: JSON.stringify(normalizedActual),
      reason,
    });
  }
}

function findRawSecretMaterial(
  value: unknown,
  jsonPath = "$",
): readonly { jsonPath: string; key: string }[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => findRawSecretMaterial(item, `${jsonPath}[${index}]`));
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, nested]) => {
    const nextPath = `${jsonPath}.${key}`;
    const nestedFindings = findRawSecretMaterial(nested, nextPath);
    const keyLooksSecret = looksLikeSecretKey(key);
    const valueLooksSecret = typeof nested === "string" && looksLikeRawSecretValue(nested);
    const referenceKeyWithSafeReference = keyLooksSecret && looksLikeReferenceKey(key)
      && typeof nested === "string"
      && isAllowedSecretReference(nested.trim());
    if ((keyLooksSecret || valueLooksSecret) && !referenceKeyWithSafeReference && containsRawSecretValue(nested)) {
      return [{ jsonPath: nextPath, key }, ...nestedFindings];
    }
    return nestedFindings;
  });
}

function looksLikeSecretKey(key: string) {
  return /(^|[_-])(authorization|auth[_-]?header|secret|password|credential|credentials|api[_-]?key|access[_-]?token|refresh[_-]?token|private[_-]?key|client[_-]?secret|bearer)([_-]|$)/i
    .test(key);
}

function looksLikeReferenceKey(key: string) {
  return /(ref|reference|uri|url|path|id)$/i.test(key);
}

function containsRawSecretValue(value: unknown): boolean {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 && !isAllowedSecretReference(trimmed);
  }
  if (Array.isArray(value)) return value.some(containsRawSecretValue);
  if (!value || typeof value !== "object") return false;
  return Object.values(value as Record<string, unknown>).some(containsRawSecretValue);
}

function looksLikeRawSecretValue(value: string) {
  const trimmed = value.trim();
  if (containsCredentialBearingUrl(trimmed)) return true;
  if (isAllowedSecretReference(trimmed)) return false;
  if (/^(\/|https?:\/\/|object:\/\/|file:\/\/|memory:\/\/)/i.test(trimmed)) return false;
  return /^Bearer\s+\S{12,}$/i.test(trimmed)
    || /^Basic\s+\S{12,}$/i.test(trimmed)
    || /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)
    || /^(sk|pk|rk|ghp|github_pat|xox[baprs]|AKIA|ASIA)[A-Za-z0-9_-]{16,}/.test(trimmed)
    || /^-----BEGIN (RSA |EC |OPENSSH |)?PRIVATE KEY-----/.test(trimmed)
    || /(postgres|mysql|mongodb|redis):\/\/[^/:\s]+:[^@\s]+@/i.test(trimmed)
    || (trimmed.length >= 32 && /[A-Z]/.test(trimmed) && /[a-z]/.test(trimmed) && /\d/.test(trimmed) && /[^A-Za-z0-9]/.test(trimmed));
}

function containsCredentialBearingUrl(value: string) {
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.username || url.password) return true;
    for (const key of url.searchParams.keys()) {
      if (/^(access_token|refresh_token|token|api[_-]?key|key|secret|client_secret|password|credential|signature|authorization|auth)$/i.test(key)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function isAllowedSecretReference(value: string) {
  if (/[\s\x00-\x1f\x7f]/.test(value)) return false;
  try {
    const url = new URL(value);
    if (![
      "vault:",
      "secret:",
      "kms:",
      "aws-secretsmanager:",
      "gcp-secretmanager:",
      "azure-keyvault:",
    ].includes(url.protocol)) return false;
    if (url.username || url.password || url.search || url.hash) return false;
    return Boolean(url.hostname || url.pathname.replace(/^\/+/, ""));
  } catch {
    return false;
  }
}

function readStringPath(value: unknown, jsonPath: string) {
  const nested = readPath(value, jsonPath);
  return typeof nested === "string" ? nested : "";
}

function readNumberPath(value: unknown, jsonPath: string) {
  const nested = readPath(value, jsonPath);
  return typeof nested === "number" ? nested : null;
}

function readBooleanPath(value: unknown, jsonPath: string) {
  const nested = readPath(value, jsonPath);
  return typeof nested === "boolean" ? nested : null;
}

function readStringArrayPath(value: unknown, jsonPath: string) {
  return readArrayPath(value, jsonPath).filter((item): item is string => typeof item === "string");
}

function readArrayPath(value: unknown, jsonPath: string) {
  const nested = readPath(value, jsonPath);
  return Array.isArray(nested) ? nested : [];
}

function readPath(value: unknown, jsonPath: string): unknown {
  return jsonPath.split(".").reduce<unknown>((current, segment) => {
    if (!current || typeof current !== "object" || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[segment];
  }, value);
}

const PORTAL_APP_EXTERNAL_STATE_BACKUP_REQUIREMENTS: readonly TenantPortalAppExternalStateBackupRequirement[] = [
  {
    id: "primary_database_snapshot",
    stateKind: "database",
    required: true,
    bundleContainsRawState: false,
    recovery: "Restore tenant, portal, membership, relationship, source-event, projection, and audit rows from database backup or PITR before route promotion.",
  },
  {
    id: "object_store_contents",
    stateKind: "object_store_contents",
    required: true,
    bundleContainsRawState: false,
    recovery: "Restore referenced object-store blobs, generated archives, and document bodies from bucket snapshot or replica.",
  },
  {
    id: "encrypted_secret_recovery",
    stateKind: "encrypted_secret_recovery",
    required: true,
    bundleContainsRawState: false,
    recovery: "Recover secrets through encrypted escrow or rotate credentials; this bundle may only carry secret references.",
  },
  {
    id: "oauth_credentials",
    stateKind: "oauth_credentials",
    required: true,
    bundleContainsRawState: false,
    recovery: "Reconnect OAuth providers or restore encrypted provider credentials before enabling connector-backed widgets.",
  },
  {
    id: "uploaded_assets",
    stateKind: "uploaded_assets",
    required: true,
    bundleContainsRawState: false,
    recovery: "Restore uploaded assets and user-provided files referenced by runtime widgets from storage snapshots.",
  },
  {
    id: "runtime_logs",
    stateKind: "runtime_logs",
    required: true,
    bundleContainsRawState: false,
    recovery: "Restore operational logs, traces, and audit exports separately when incident reconstruction is required.",
  },
];
