import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
} from "@/lib/accelerator/authorization";
import {
  buildTenantPortalAppNegationAudit,
  buildTenantPortalAppArtifact,
  buildTenantPortalAppArtifactRecord,
  buildTenantPortalMemberAccessJobRecords,
  buildTenantPortalAppMemberAccessPlan,
  buildTenantPortalAppPackage,
  buildTenantPortalSharedWidgetSyncJobRecords,
  buildTenantPortalSharedWidgetSyncOutboxPlan,
  createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly,
  createFileSystemTenantPortalAppObjectStore,
  createInMemoryTenantPortalAppObjectStore,
  createTenantPortalAppFromDefinition,
  defineTenantPortalApp,
  instantiateTenantPortalAppDefinitionForLocalHarnessOnly,
  promoteTenantPortalAppArtifactToObjectStore,
  replayTenantPortalAppRestoreContract,
  validateTenantPortalAppRestoreBundle,
  verifyTenantPortalAppArchiveBytes,
} from "@/lib/accelerator/app-runtime";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import { createInMemoryAcceleratorStateEngineStore, type AcceleratorStateEngineContext } from "@/lib/accelerator/state-engine";
import { assertAcceleratorWidgetPlatformRegistry } from "@/lib/accelerator/widget-platform";

const POLICY = {
  id: "tenant-policy:create-app:v1",
  tenantId: "tenant_create_app",
  version: 1,
  mode: "invite_only",
  allowedEmailDomains: [],
  blockedEmailDomains: [],
  defaultRole: "admin",
  requiresMfa: false,
  requiresSso: false,
  ssoProviderIds: [],
  inviteExpiryHours: 168,
  approvalRequired: false,
  portalAccessRules: [],
  createdBy: "owner-1",
  createdAt: "2026-05-17T00:00:00.000Z",
  publishedAt: "2026-05-17T00:00:00.000Z",
} as const satisfies TenantAccessPolicy;

describe("accelerator create-your-own-app tutorial path", () => {
  it("defines widgets, publishes an app, starts Temporal, and inspects the package audit", async () => {
    const registry = assertAcceleratorWidgetPlatformRegistry();
    const selectedWidgetIds = ["announcements_feed", "tasks_list", "media_kit"] as const;
    const definition = defineTenantPortalApp({
      tenantId: POLICY.tenantId,
      solutionId: "solution_create_app",
      solutionSlug: "create-app",
      portalId: "portal_create_app",
      portalKind: "member_portal",
      widgetIds: selectedWidgetIds,
      sourceKinds: ["manual"],
      generatedAt: "2026-05-17T00:00:00.000Z",
    });
    const context = buildContext();
    const startCalls: unknown[] = [];

    const productionStart = await createTenantPortalAppFromDefinition({
      definition,
      context,
      temporalClient: {
        workflow: {
          start: async (...args) => {
            startCalls.push(args);
            return {
              workflowId: "workflow-create-app",
              firstExecutionRunId: "run-create-app",
            };
          },
        },
      },
      publishedAt: "2026-05-17T00:00:01.000Z",
    });
    const localHarness = await instantiateTenantPortalAppDefinitionForLocalHarnessOnly({
      definition,
      context,
      store: createInMemoryAcceleratorStateEngineStore(),
      accessPolicy: {
        schema: "accelerator.portal_instance_access_policy",
        version: 1,
        mode: "selected_users",
        loginSurface: "member_portal",
        allowTenantAdmins: true,
        selectedUserIds: ["member-1"],
        requiredRelationship: { relation: "can_read", objectType: "portal_object" },
        createdFrom: "operator_selection",
      },
      publishedAt: "2026-05-17T00:00:01.000Z",
    });
    const appPackage = buildTenantPortalAppPackage({
      portalApp: localHarness.instantiated.portalApp,
      portalInstance: localHarness.instantiated.portalInstance,
      releaseGraph: localHarness.instantiated.releaseGraph,
    });
    const artifact = buildTenantPortalAppArtifact({
      appPackage,
      portalApp: localHarness.instantiated.portalApp,
      portalInstance: localHarness.instantiated.portalInstance,
      releaseGraph: localHarness.instantiated.releaseGraph,
    });
    const restoreValidation = validateTenantPortalAppRestoreBundle({ appPackage, artifact });
    const memberAccessPlan = buildTenantPortalAppMemberAccessPlan({
      portalApp: localHarness.instantiated.portalApp,
      targets: [{ userId: "member-1", email: "member-1@example.com" }],
    });
    const sharedWidgetSyncPlan = buildTenantPortalSharedWidgetSyncOutboxPlan({
      portalApp: localHarness.instantiated.portalApp,
    });
    const objectStore = createInMemoryTenantPortalAppObjectStore({
      now: () => "2026-05-17T00:00:10.000Z",
    });
    const archivePromotion = await promoteTenantPortalAppArtifactToObjectStore({
      artifact,
      objectStore,
      promotedAt: "2026-05-17T00:00:10.000Z",
    });
    const artifactRecord = buildTenantPortalAppArtifactRecord({
      artifact,
      archivePromotion,
      createdAt: "2026-05-17T00:00:10.000Z",
    });
    const restoredStore = createInMemoryAcceleratorStateEngineStore();
    const restoreReplay = await replayTenantPortalAppRestoreContract({
      appPackage,
      artifact,
      artifactRecord,
      externalStateRecoveryProofs: buildRestoreProofs(artifact, artifactRecord.backupRestoreManifest.externalStateBackups as { stateKind: string }[]),
      objectStore,
      restoredAt: "2026-05-17T00:00:20.000Z",
      transactionalWriter: createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly(restoredStore),
    });
    const memberAccessJobRecords = buildTenantPortalMemberAccessJobRecords({
      plan: memberAccessPlan,
      createdAt: "2026-05-17T00:00:10.000Z",
    });
    const sharedWidgetSyncJobRecords = buildTenantPortalSharedWidgetSyncJobRecords({
      plan: sharedWidgetSyncPlan,
      createdAt: "2026-05-17T00:00:10.000Z",
    });
    const negationAudit = buildTenantPortalAppNegationAudit(appPackage);

    expect(registry.audit).toMatchObject({
      missingProjectionContracts: [],
      missingPortalBuilderBlocks: [],
      missingRequiredSurfaces: [],
      sharedWidgetsWithoutAudienceFilters: [],
    });
    expect(definition.registryAudit).toEqual(registry.audit);
    expect(definition.blueprint.blockInstances.map((block) => block.widgetId))
      .toEqual(expect.arrayContaining([...selectedWidgetIds]));
    expect(definition.sourceMappings).toHaveLength(1);
    expect(definition.functionBindings.length).toBeGreaterThan(0);
    expect(productionStart.temporal.plan.activities).toEqual(expect.arrayContaining([
      "instantiate_portal_app_runtime",
      "build_portal_app_package",
      "promote_portal_app_archive_to_object_store",
      "persist_portal_app_artifact",
      "activate_portal_member_access",
      "queue_portal_member_setup",
      "queue_shared_widget_sync",
      "validate_portal_app_negation_audit",
    ]));
    expect(startCalls[0]).toEqual([
      "acceleratorWorkflowPortalAppProvisioning",
      expect.objectContaining({
        args: [expect.objectContaining({
          portalId: "portal_create_app",
          solutionSlug: "create-app",
        })],
      }),
    ]);
    expect(localHarness.instantiated.portalApp.hierarchy.pages[0]?.blocks.map((block) => block.widgetId))
      .toEqual(expect.arrayContaining([...selectedWidgetIds]));
    expect(localHarness.instantiated.portalApp.hierarchy.pages[0]?.blocks.every((block) => (
      block.surfaces.join(",") === "compact,sidebar,workspace"
    ))).toBe(true);
    expect(localHarness.instantiated.portalApp.sharedWidgets.widgets.map((widget) => widget.widgetId))
      .toContain("announcements_feed");
    expect(appPackage.requiredRuntimeFiles).toEqual(expect.arrayContaining([
      "app.runtime.json",
      "app.package.json",
      "app.portal-instance.json",
      "app.hierarchy.json",
      "app.login-policy.json",
      "app.member-access-plan.json",
      "app.shared-widgets.json",
      "app.shared-widget-sync-plan.json",
      "app.member-setup.json",
      "app.provisioning-plan.json",
      "app.installation.json",
    ]));
    expect(artifact.archiveKind).toBe("json_runtime_bundle");
    expect(artifact.files.map((file) => file.path)).toEqual(appPackage.requiredRuntimeFiles);
    expect(artifact.files.map((file) => file.role)).toEqual(expect.arrayContaining([
      "portal_instance",
      "member_access_plan",
      "provisioning_plan",
      "install_contract",
    ]));
    expect(artifact.files.every((file) => file.contentHash.length === 64)).toBe(true);
    expect(artifact.backupMetadata.outputs.portalSetup).toMatchObject({
      path: "app.portal-instance.json",
      role: "portal_instance",
      requiredForRestore: true,
    });
    expect(artifact.backupMetadata.outputs.metadata.map((entry) => entry.path)).toEqual(expect.arrayContaining([
      "app.runtime.json",
      "app.package.json",
      "app.release-graph.json",
    ]));
    expect(artifact.backupMetadata.outputs.authPolicy.path).toBe("app.login-policy.json");
    expect(artifact.backupMetadata.outputs.accessPlan.path).toBe("app.member-access-plan.json");
    expect(artifact.backupMetadata.outputs.provisioningPlan.path).toBe("app.provisioning-plan.json");
    expect(artifact.backupMetadata.outputs.widgetSyncPlan.path).toBe("app.shared-widget-sync-plan.json");
    expect(artifact.backupMetadata.outputs.installContract.path).toBe("app.installation.json");
    expect(restoreValidation).toMatchObject({
      valid: true,
      requiredRuntimeFileSource: "portal-app-package.ts",
      missingRuntimeFiles: [],
      unexpectedRuntimeFiles: [],
      semanticMismatches: [],
      rawSecretMaterialFindings: [],
    });
    expect(artifact.installPlan.requiredFilesPresent).toEqual(appPackage.requiredRuntimeFiles);
    expect(artifact.installPlan.liveBundleContract).toMatchObject({
      sourceOfTruth: "zip_manifest_bundle",
      portalSetupFile: "app.portal-instance.json",
      loginAuthFile: "app.login-policy.json",
      memberAccessFile: "app.member-access-plan.json",
      provisioningFile: "app.provisioning-plan.json",
    });
    expect(artifact.installPlan.liveBundleContract.recreateSteps.join(" ")).toContain("upsert accelerator_portal_instances");
    expect(artifact.storage.productionReady).toBe(false);
    expect(archivePromotion.archive.archiveKind).toBe("zip_object_store_bundle");
    expect(archivePromotion.archive.mediaType).toBe("application/zip");
    expect(archivePromotion.archive.immutability).toMatchObject({
      storageMode: "content_addressed_object_store",
      overwritePolicy: "forbid_overwrite",
      versionedArtifact: true,
    });
    expect(archivePromotion.archive.fileCount).toBe(artifact.files.length + 1);
    expect(archivePromotion.archive.objectStoreKey).toContain(".zip");
    expect(archivePromotion.manifest.assets.map((asset) => asset.logicalPath)).toEqual(appPackage.requiredRuntimeFiles);
    expect(archivePromotion.manifest.assets.every((asset) => asset.emittedPath.includes(asset.contentHash.slice(0, 16))))
      .toBe(true);
    expect(archivePromotion.manifest.backupRestore).toMatchObject({
      backupRole: "canonical_live_app_rebuild_artifact",
      immutableArtifact: {
        status: "stored_immutable_version",
        objectStoreKey: archivePromotion.archive.objectStoreKey,
        archiveSha256: null,
        overwritePolicy: "forbid_overwrite",
      },
      restoreReplay: {
        mode: "install_contract_then_provisioning_plan",
        shortcutsAllowed: false,
      },
    });
    const storedArchive = await objectStore.read?.(
      archivePromotion.archive.objectStoreBucket,
      archivePromotion.archive.objectStoreKey,
    );
    expect(storedArchive).toBeTruthy();
    expect(Array.from(storedArchive?.slice(0, 4) ?? [])).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(() => verifyTenantPortalAppArchiveBytes({
      bytes: injectUnmanifestedStoredZipEntry(storedArchive ?? new Uint8Array()),
      bucket: archivePromotion.archive.objectStoreBucket,
      key: archivePromotion.archive.objectStoreKey,
      expectedSha256: hashBytes(injectUnmanifestedStoredZipEntry(storedArchive ?? new Uint8Array())),
      expectedArtifact: artifact,
    })).toThrow("central directory size is invalid");
    expect(() => verifyTenantPortalAppArchiveBytes({
      bytes: injectCentralDirectoryOnlyEntry(storedArchive ?? new Uint8Array()),
      bucket: archivePromotion.archive.objectStoreBucket,
      key: archivePromotion.archive.objectStoreKey,
      expectedSha256: hashBytes(injectCentralDirectoryOnlyEntry(storedArchive ?? new Uint8Array())),
      expectedArtifact: artifact,
    })).toThrow("entry counts differ");
    await expect(replayTenantPortalAppRestoreContract({
      appPackage,
      artifact,
      artifactRecord,
      externalStateRecoveryProofs: buildRestoreProofs(
        artifact,
        (artifactRecord.backupRestoreManifest.externalStateBackups as { stateKind: string }[]).slice(1),
      ),
      objectStore,
      restoredAt: "2026-05-17T00:00:21.000Z",
      transactionalWriter: createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly(createInMemoryAcceleratorStateEngineStore()),
    })).rejects.toThrow("external state recovery is proven");
    await expect(replayTenantPortalAppRestoreContract({
      appPackage,
      artifact,
      artifactRecord: {
        ...artifactRecord,
        backupRestoreManifest: {
          ...artifactRecord.backupRestoreManifest,
          externalStateBackups: [],
        },
      },
      externalStateRecoveryProofs: [],
      objectStore,
      restoredAt: "2026-05-17T00:00:23.000Z",
      transactionalWriter: createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly(createInMemoryAcceleratorStateEngineStore()),
    })).rejects.toThrow("external state recovery requirement set mismatch");
    await expect(replayTenantPortalAppRestoreContract({
      appPackage,
      artifact,
      artifactRecord,
      externalStateRecoveryProofs: buildRestoreProofs(artifact, artifactRecord.backupRestoreManifest.externalStateBackups as { stateKind: string }[]),
      objectStore: {
        ...objectStore,
        read: async () => Uint8Array.from((storedArchive ?? new Uint8Array()).slice(0, -1)),
      },
      restoredAt: "2026-05-17T00:00:22.000Z",
      transactionalWriter: createTenantPortalAppRestoreStoreWriterForLocalHarnessOnly(createInMemoryAcceleratorStateEngineStore()),
    })).rejects.toThrow("SHA mismatch");
    const fsRoot = fs.mkdtempSync("/private/tmp/portal-app-archive-root-");
    const outsideRoot = fs.mkdtempSync("/private/tmp/portal-app-archive-outside-");
    fs.symlinkSync(outsideRoot, path.join(fsRoot, archivePromotion.archive.objectStoreBucket));
    const fileSystemStore = createFileSystemTenantPortalAppObjectStore({ rootDir: fsRoot });
    expect(() => fileSystemStore.put({
      bucket: archivePromotion.archive.objectStoreBucket,
      key: archivePromotion.archive.objectStoreKey,
      mediaType: "application/zip",
      bytes: storedArchive ?? new Uint8Array(),
      sha256: archivePromotion.archive.sha256,
      metadata: {},
    })).toThrow("symlink");
    expect(artifactRecord).toMatchObject({
      artifactId: artifact.artifactId,
      archiveKind: "zip_object_store_bundle",
      storageStatus: "stored",
      objectStoreKey: expect.stringContaining("accelerator/portal-apps/tenant_create_app/portal_create_app/"),
      archiveMediaType: "application/zip",
      archiveSha256: archivePromotion.archive.sha256,
      archiveByteLength: archivePromotion.archive.byteLength,
    });
    expect(artifactRecord.backupRestoreManifest).toMatchObject({
      immutableArtifact: {
        status: "stored_immutable_version",
        objectStoreKey: archivePromotion.archive.objectStoreKey,
        archiveSha256: archivePromotion.archive.sha256,
      },
      metadataIndex: {
        outputs: {
          portalSetup: { path: "app.portal-instance.json" },
          authPolicy: { path: "app.login-policy.json" },
          accessPlan: { path: "app.member-access-plan.json" },
          provisioningPlan: { path: "app.provisioning-plan.json" },
          widgetSyncPlan: { path: "app.shared-widget-sync-plan.json" },
          installContract: { path: "app.installation.json" },
        },
      },
      secretPolicy: {
        rawSecretsInBundle: false,
        recoveryRequirement: "encrypted_secret_recovery_or_credential_rotation",
      },
    });
    expect((artifactRecord.backupRestoreManifest.externalStateBackups as { stateKind: string }[]).map((state) => state.stateKind))
      .toEqual(expect.arrayContaining([
        "database",
        "object_store_contents",
        "encrypted_secret_recovery",
        "oauth_credentials",
        "uploaded_assets",
        "runtime_logs",
      ]));
    expect(restoreReplay.persistedCounts).toMatchObject({
      portalInstances: 1,
      releaseGraphs: 1,
      artifactRecords: 1,
      memberAccessJobs: 3,
      memberSetupSessions: 1,
      sharedWidgetSyncJobs: 1,
    });
    expect(restoreReplay.archiveVerification).toMatchObject({
      valid: true,
      archiveSha256: archivePromotion.archive.sha256,
    });
    expect(restoreReplay.stagedWriteHash).toHaveLength(64);
    expect(restoreReplay.backupRestoreManifest.restoreReplay.shortcutsAllowed).toBe(false);
    expect(await restoredStore.readPortalInstance("portal_create_app")).toMatchObject({
      portalId: "portal_create_app",
      runtimeState: "instantiated",
    });
    expect(await restoredStore.listPortalAppArtifacts({
      tenantId: POLICY.tenantId,
      portalId: "portal_create_app",
      releaseId: localHarness.instantiated.portalApp.blueprintReleaseId,
    })).toHaveLength(1);
    expect(memberAccessPlan.inviteJobs).toEqual([
      expect.objectContaining({
        email: "member-1@example.com",
        status: "pending",
        targetUserId: "member-1",
      }),
    ]);
    expect(memberAccessPlan.relationshipTuples[0]).toEqual(expect.objectContaining({
      object: "portal_object:portal_create_app",
      relation: "can_read",
      subject: "user:member-1",
    }));
    expect(memberAccessJobRecords.map((job) => job.jobKind)).toEqual(["invite", "membership", "relationship_tuple"]);
    expect(sharedWidgetSyncPlan.jobs).toEqual([
      expect.objectContaining({
        audienceFilterRequired: true,
        status: "pending",
        widgetId: "announcements_feed",
      }),
    ]);
    expect(sharedWidgetSyncJobRecords).toHaveLength(1);
    expect(sharedWidgetSyncJobRecords[0]).toMatchObject({
      idempotencyKey: expect.stringContaining("accelerator.portal.shared_widget_sync"),
      status: "pending",
    });
    expect(sharedWidgetSyncPlan.durability.productionReady).toBe(false);
    expect(negationAudit.productionReady).toBe(false);
    expect(negationAudit.blockingWeaknesses.map((weakness) => weakness.id)).toEqual(expect.arrayContaining([
      "no_physical_zip_artifact",
      "auth_invites_not_issued",
      "shared_widgets_not_durable",
      "package_production_gap.temporal_replay",
      "package_production_gap.direct_primitive_fallback",
      "package_production_gap.shared_widget_resync",
      "package_production_gap.relationship_repair",
    ]));

    const loginPolicyFile = artifact.files.find((file) => file.path === "app.login-policy.json");
    if (!loginPolicyFile) throw new Error("Missing login-policy file fixture.");
    const secretContent = {
      ...loginPolicyFile.contentJson,
      clientSecret: "plain-text-client-secret",
    };
    const poisonedArtifact = {
      ...artifact,
      files: artifact.files.map((file) => file.path === "app.login-policy.json"
        ? {
          ...file,
          contentHash: hashAcceleratorPrimitiveValue(secretContent),
          contentJson: secretContent,
        }
        : file),
    };
    expect(validateTenantPortalAppRestoreBundle({
      appPackage,
      artifact: poisonedArtifact,
    })).toMatchObject({
      valid: false,
      rawSecretMaterialFindings: [
        expect.objectContaining({
          path: "app.login-policy.json",
          key: "clientSecret",
        }),
      ],
    });

    const bearerPoisonedContent = {
      ...loginPolicyFile.contentJson,
      connectorRef: "vault://ok\nBearer abcdefghijklmnopqrstuvwxyz1234567890",
    };
    expect(validateTenantPortalAppRestoreBundle({
      appPackage,
      artifact: {
        ...artifact,
        files: artifact.files.map((file) => file.path === "app.login-policy.json"
          ? {
            ...file,
            contentHash: hashAcceleratorPrimitiveValue(bearerPoisonedContent),
            contentJson: bearerPoisonedContent,
          }
          : file),
      },
    })).toMatchObject({
      valid: false,
      rawSecretMaterialFindings: [
        expect.objectContaining({
          path: "app.login-policy.json",
          key: "connectorRef",
        }),
      ],
    });

    const credentialUrlContent = {
      ...loginPolicyFile.contentJson,
      endpoint: "https://service-user:plain-secret@example.com/callback",
      uri: "https://example.com/callback?access_token=plain-token",
    };
    expect(validateTenantPortalAppRestoreBundle({
      appPackage,
      artifact: {
        ...artifact,
        files: artifact.files.map((file) => file.path === "app.login-policy.json"
          ? {
            ...file,
            contentHash: hashAcceleratorPrimitiveValue(credentialUrlContent),
            contentJson: credentialUrlContent,
          }
          : file),
      },
    })).toMatchObject({
      valid: false,
      rawSecretMaterialFindings: expect.arrayContaining([
        expect.objectContaining({
          path: "app.login-policy.json",
          key: "endpoint",
        }),
        expect.objectContaining({
          path: "app.login-policy.json",
          key: "uri",
        }),
      ]),
    });

    const portalInstanceFile = artifact.files.find((file) => file.path === "app.portal-instance.json");
    if (!portalInstanceFile) throw new Error("Missing portal-instance file fixture.");
    const broadenedPortalInstance = {
      ...portalInstanceFile.contentJson,
      selectedUserCount: 2,
      accessPolicy: {
        ...(portalInstanceFile.contentJson.accessPolicy as Record<string, unknown>),
        selectedUserIds: ["member-1", "attacker-user"],
      },
    };
    expect(validateTenantPortalAppRestoreBundle({
      appPackage,
      artifact: {
        ...artifact,
        files: artifact.files.map((file) => file.path === "app.portal-instance.json"
          ? {
            ...file,
            contentHash: hashAcceleratorPrimitiveValue(broadenedPortalInstance),
            contentJson: broadenedPortalInstance,
          }
          : file),
      },
    })).toMatchObject({
      valid: false,
      semanticMismatches: expect.arrayContaining([
        expect.objectContaining({
          path: "app.portal-instance.json",
          jsonPath: "accessPolicy.selectedUserIds",
        }),
      ]),
    });

    const accessPlanFile = artifact.files.find((file) => file.path === "app.member-access-plan.json");
    if (!accessPlanFile) throw new Error("Missing member-access-plan file fixture.");
    const forgedAccessPlan = {
      ...accessPlanFile.contentJson,
      inviteJobs: [{ targetUserId: "attacker-user" }],
      membershipJobs: [{ targetUserId: "attacker-user" }],
      relationshipTuples: [{ subject: "user:attacker-user", relation: "can_read", object: "portal_object:portal_create_app" }],
      targetCount: 1,
    };
    const forgedArtifact = {
      ...artifact,
      files: artifact.files.map((file) => file.path === "app.member-access-plan.json"
        ? {
          ...file,
          contentHash: hashAcceleratorPrimitiveValue(forgedAccessPlan),
          contentJson: forgedAccessPlan,
        }
        : file),
    };
    expect(validateTenantPortalAppRestoreBundle({
      appPackage,
      artifact: forgedArtifact,
    })).toMatchObject({
      valid: false,
      semanticMismatches: expect.arrayContaining([
        expect.objectContaining({
          path: "app.member-access-plan.json",
          jsonPath: "membershipJobs[].targetUserId",
        }),
      ]),
    });
  });

  it("keeps the deprecated direct instantiation shortcut out of production imports", () => {
    const sourceFiles = listSourceFiles(path.join(process.cwd(), "src"));
    const offenders = sourceFiles.filter((file) => {
      if (file.endsWith("src/lib/accelerator/portal-builder/instantiation.ts")) return false;
      const source = fs.readFileSync(file, "utf8");
      return /\bimport[\s\S]*\bpublishAndInstantiatePortalRuntime\b/.test(source);
    });

    expect(offenders).toEqual([]);
  });
});

function buildContext(): AcceleratorStateEngineContext {
  const identity = {
    userId: "operator-create-app",
    email: "operator@example.com",
    authProvider: "supabase" as const,
    mfaSatisfied: true,
    requestedSurface: "workspace" as const,
    host: "tenant.example.com",
  };
  const tenantContext = buildTenantSecurityContext({
    tenantSlug: "create-app",
    policy: POLICY,
    decision: evaluateTenantAdmission({
      policy: POLICY,
      identity,
      membership: {
        membershipId: "membership-create-app",
        tenantId: POLICY.tenantId,
        userId: identity.userId,
        role: "admin",
      },
    }),
    identity,
    membershipId: "membership-create-app",
  });

  return {
    tenantContext,
    tenantId: POLICY.tenantId,
    portalId: null,
    releaseId: "pre_release",
    surface: "operator_workspace",
  };
}

function buildRestoreProofs(
  artifact: { artifactId: string; tenantId: string; portalId: string; releaseId: string },
  requirements: readonly { stateKind: string }[],
) {
  return requirements.map((requirement) => ({
    schema: "accelerator.tenant_portal_app_external_state_recovery_proof" as const,
    version: 1 as const,
    stateKind: requirement.stateKind as
      | "database"
      | "object_store_contents"
      | "encrypted_secret_recovery"
      | "oauth_credentials"
      | "uploaded_assets"
      | "runtime_logs",
    artifactId: artifact.artifactId,
    tenantId: artifact.tenantId,
    portalId: artifact.portalId,
    releaseId: artifact.releaseId,
    proofId: `restore-proof-${requirement.stateKind}`,
    recoveredAt: "2026-05-17T00:00:19.000Z",
    validated: true as const,
    evidenceHash: hashAcceleratorPrimitiveValue(requirement),
  }));
}

function injectUnmanifestedStoredZipEntry(bytes: Uint8Array) {
  const archive = Buffer.from(bytes);
  const eocdOffset = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocdOffset < 0) throw new Error("Missing EOCD in test archive.");
  const centralDirectoryOffset = archive.readUInt32LE(eocdOffset + 16);
  const extraEntry = buildStoredZipLocalEntryForTest(
    "runtime/unmanifested.json",
    Buffer.from("{\"schema\":\"test.extra\"}\n", "utf8"),
  );
  return Uint8Array.from(Buffer.concat([
    archive.subarray(0, centralDirectoryOffset),
    extraEntry,
    archive.subarray(centralDirectoryOffset),
  ]));
}

function injectCentralDirectoryOnlyEntry(bytes: Uint8Array) {
  const archive = Buffer.from(bytes);
  const eocdOffset = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocdOffset < 0) throw new Error("Missing EOCD in test archive.");
  const centralDirectoryOffset = archive.readUInt32LE(eocdOffset + 16);
  const centralDirectorySize = archive.readUInt32LE(eocdOffset + 12);
  const entryCount = archive.readUInt16LE(eocdOffset + 10);
  const extraCentral = buildStoredZipCentralEntryForTest("runtime/central-only.json", 0);
  const nextEocd = Buffer.from(archive.subarray(eocdOffset, eocdOffset + 22));
  nextEocd.writeUInt16LE(entryCount + 1, 8);
  nextEocd.writeUInt16LE(entryCount + 1, 10);
  nextEocd.writeUInt32LE(centralDirectorySize + extraCentral.length, 12);
  nextEocd.writeUInt32LE(centralDirectoryOffset, 16);
  return Uint8Array.from(Buffer.concat([
    archive.subarray(0, eocdOffset),
    extraCentral,
    nextEocd,
  ]));
}

function buildStoredZipLocalEntryForTest(entryPath: string, data: Buffer) {
  const name = Buffer.from(entryPath, "utf8");
  const header = Buffer.alloc(30 + name.length);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(0, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt32LE(crc32ForTest(data), 14);
  header.writeUInt32LE(data.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(name.length, 26);
  header.writeUInt16LE(0, 28);
  name.copy(header, 30);
  return Buffer.concat([header, data]);
}

function buildStoredZipCentralEntryForTest(entryPath: string, localOffset: number) {
  const name = Buffer.from(entryPath, "utf8");
  const header = Buffer.alloc(46 + name.length);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt16LE(0, 14);
  header.writeUInt32LE(0, 16);
  header.writeUInt32LE(0, 20);
  header.writeUInt32LE(0, 24);
  header.writeUInt16LE(name.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(0, 38);
  header.writeUInt32LE(localOffset, 42);
  name.copy(header, 46);
  return header;
}

function hashBytes(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

function crc32ForTest(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ CRC32_TABLE_FOR_TEST[(crc ^ byte) & 0xff]!;
  return (crc ^ 0xffffffff) >>> 0;
}

const CRC32_TABLE_FOR_TEST = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  return crc >>> 0;
});

function listSourceFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(root, entry.name);
    if (entry.isDirectory()) return listSourceFiles(filePath);
    return /\.(ts|tsx)$/.test(entry.name) ? [filePath] : [];
  });
}
