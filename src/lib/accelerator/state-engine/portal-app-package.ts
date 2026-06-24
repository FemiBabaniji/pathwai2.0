import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorPortalInstance,
  AcceleratorReleaseGraph,
  AcceleratorTenantPortalAppRuntime,
} from "./contracts";

export type TenantPortalAppPackage = {
  schema: "accelerator.tenant_portal_app_package";
  version: 1;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: "logical_zip_manifest";
  expandsTo: {
    loginApp: "registered_member_portal";
    routes: readonly string[];
    hierarchyBlockCount: number;
    hierarchySubblockCount: number;
    sharedWidgetCount: number;
  };
  requiredRuntimeFiles: readonly string[];
  temporalEntrypoints: readonly string[];
  restorePolicy: {
    sourceOfTruth: "backup_restore_manifest";
    runtimeFileValidation: "exact_required_runtime_files";
    replayMode: "install_contract_then_provisioning_plan";
    shortcutsAllowed: false;
    prohibitedFallbacks: readonly string[];
    externalStateRequired: readonly string[];
    secretRecovery: "encrypted_secret_recovery_or_credential_rotation";
  };
  fallbackMechanisms: readonly {
    id: string;
    trigger: string;
    recovery: string;
    productionGap: string | null;
  }[];
};

export type TenantPortalAppNegationAudit = {
  schema: "accelerator.tenant_portal_app_negation_audit";
  version: 1;
  packageId: string;
  appId: string;
  productionReady: boolean;
  severity: "critical";
  blockingWeaknesses: readonly {
    id: string;
    weakness: string;
    consequence: string;
    requiredFix: string;
  }[];
};

export function buildTenantPortalAppPackage(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalInstance: AcceleratorPortalInstance;
  releaseGraph: AcceleratorReleaseGraph;
}): TenantPortalAppPackage {
  const packageId = `portal_app_package_${hashAcceleratorPrimitiveValue({
    appId: args.portalApp.appId,
    portalId: args.portalInstance.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
  }).slice(0, 32)}`;
  return {
    schema: "accelerator.tenant_portal_app_package",
    version: 1,
    packageId,
    appId: args.portalApp.appId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalInstance.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    archiveKind: "logical_zip_manifest",
    expandsTo: {
      loginApp: "registered_member_portal",
      routes: args.portalApp.hierarchy.pages.map((page) => page.route),
      hierarchyBlockCount: args.portalApp.hierarchy.blockCount,
      hierarchySubblockCount: args.portalApp.hierarchy.subblockCount,
      sharedWidgetCount: args.portalApp.sharedWidgets.widgets.length,
    },
    requiredRuntimeFiles: [
      "app.runtime.json",
      "app.package.json",
      "app.portal-instance.json",
      "app.hierarchy.json",
      "app.login-policy.json",
      "app.member-access-plan.json",
      "app.shared-widgets.json",
      "app.shared-widget-sync-plan.json",
      "app.release-graph.json",
      "app.member-setup.json",
      "app.provisioning-plan.json",
      "app.installation.json",
    ],
    temporalEntrypoints: [
      "accelerator.workflow.portal_app_provisioning",
      "accelerator.workflow.source_event_ingestion",
    ],
    restorePolicy: {
      sourceOfTruth: "backup_restore_manifest",
      runtimeFileValidation: "exact_required_runtime_files",
      replayMode: "install_contract_then_provisioning_plan",
      shortcutsAllowed: false,
      prohibitedFallbacks: ["direct_primitive_fallback"],
      externalStateRequired: [
        "database",
        "object_store_contents",
        "encrypted_secret_recovery",
        "oauth_credentials",
        "uploaded_assets",
        "runtime_logs",
      ],
      secretRecovery: "encrypted_secret_recovery_or_credential_rotation",
    },
    fallbackMechanisms: [
      {
        id: "temporal_replay",
        trigger: "worker crash, activity timeout, or retryable store failure",
        recovery: "replay the same package inputHash and release-scoped idempotency keys",
        productionGap: "No dead-letter queue or operator replay console is wired yet.",
      },
      {
        id: "direct_primitive_fallback",
        trigger: "Temporal unavailable during local publish",
        recovery: "run accelerator.portal.instantiate_solution directly against the state-engine store",
        productionGap: "Local harness only; backup restore policy prohibits this fallback and requires install-contract replay through the provisioning workflow.",
      },
      {
        id: "shared_widget_resync",
        trigger: "shared content or audience filters change after publish",
        recovery: "requeue shared widgets for projection.materialize",
        productionGap: "Shared-widget sync is currently a policy/result, not a durable outbox table.",
      },
      {
        id: "relationship_repair",
        trigger: "selected member cannot access portal object",
        recovery: "recreate relationship tuples from the package login policy",
        productionGap: "Database RLS does not yet enforce selected-user policy directly.",
      },
    ],
  };
}

export function buildTenantPortalAppNegationAudit(
  appPackage: TenantPortalAppPackage,
  hardening: {
    archivePromoted?: boolean;
    archiveReadVerified?: boolean;
    memberAccessPipelineActivated?: boolean;
    rollbackPointerRecorded?: boolean;
    restoreValidationValid?: boolean;
    sharedWidgetSyncRequired?: boolean;
    sharedWidgetSyncJobsPersisted?: boolean;
    temporalWorkflowDurableResult?: boolean;
    hierarchySubblockContractsPackaged?: boolean;
  } = {},
): TenantPortalAppNegationAudit {
  const hardeningWeaknesses = [
    {
      id: "no_physical_zip_artifact",
      weakness: "The package is a logical manifest, not a persisted zip/build artifact.",
      consequence: "Operators cannot prove that publish produced a portable app bundle.",
      requiredFix: "Write the package to artifact storage with checksum, retention, and download/rollback metadata.",
      closed: hardening.archivePromoted === true,
    },
    {
      id: "auth_invites_not_issued",
      weakness: "The app declares registered-member login, but the access jobs did not activate invitations, memberships, relationship tuples, and sessions.",
      consequence: "A portal can be instantiated while selected members still cannot enter their generated app.",
      requiredFix: "Run the member-access activation activity against the database and repair failed invite, membership, relationship, or session writes.",
      closed: hardening.memberAccessPipelineActivated === true,
    },
    {
      id: "archive_not_read_verified",
      weakness: "The package archive was written but not read back and verified before runtime publish.",
      consequence: "A successful object-store write response could mask missing, corrupt, or mismatched archive bytes.",
      requiredFix: "Read the promoted archive from object storage, verify SHA, manifest, and content hashes before publishing runtime_state.",
      closed: hardening.archiveReadVerified === true,
    },
    {
      id: "shared_widgets_not_durable",
      weakness: "Shared-widget sync is queued as workflow output, not stored as durable outbox rows.",
      consequence: "Pinned announcements or global documents can drift across portals after worker failure.",
      requiredFix: "Persist shared widget sync jobs with idempotent keys per tenant, release, widget, audience, and portal.",
      closed: hardening.sharedWidgetSyncRequired === false || hardening.sharedWidgetSyncJobsPersisted === true,
    },
    {
      id: "restore_validation_failed",
      weakness: "The app artifact did not pass restore validation.",
      consequence: "A published app may not be replayable from its package, archive, and external state proofs.",
      requiredFix: "Fix package semantic mismatches, raw secret findings, missing files, or unexpected files before publish.",
      closed: hardening.restoreValidationValid === true,
    },
    {
      id: "rollback_not_modeled",
      weakness: "The promoted app artifact has no rollback pointer.",
      consequence: "A bad portal release cannot be traced back to the exact immutable artifact for rollback.",
      requiredFix: "Record an artifact rollback pointer with the object-store archive promotion.",
      closed: hardening.rollbackPointerRecorded === true,
    },
    {
      id: "no_real_temporal_integration_gate",
      weakness: "The package was not validated after the Temporal workflow produced durable outputs.",
      consequence: "A publish could promote a package whose artifact, access, setup, or sync records were not actually written.",
      requiredFix: "Run the negation audit after durable output activities complete and before publishing runtime_state.",
      closed: hardening.temporalWorkflowDurableResult === true,
    },
    {
      id: "subblock_contracts_not_packaged",
      weakness: "The app package does not include the hierarchy/subblock contract needed to restore widget surfaces.",
      consequence: "A restored portal could render a compact widget while losing sidebar or workspace drilldown structure.",
      requiredFix: "Package the hierarchy contract with block and subblock counts in the immutable bundle.",
      closed: hardening.hierarchySubblockContractsPackaged === true,
    },
  ].filter((weakness) => !weakness.closed)
    .map((weakness) => ({
      id: weakness.id,
      weakness: weakness.weakness,
      consequence: weakness.consequence,
      requiredFix: weakness.requiredFix,
    }));
  const packageGapWeaknesses = appPackage.fallbackMechanisms
    .filter((fallback) => fallback.productionGap)
    .map((fallback) => ({
      id: `package_production_gap.${fallback.id}`,
      weakness: fallback.productionGap ?? "Package fallback declares an unresolved production gap.",
      consequence: `The package can advertise production readiness while ${fallback.trigger} depends on an unaudited fallback path.`,
      requiredFix: `Replace ${fallback.id} with audited durable evidence, or remove it from the production package fallback set.`,
    }));
  const weaknesses = [...hardeningWeaknesses, ...packageGapWeaknesses];

  return {
    schema: "accelerator.tenant_portal_app_negation_audit",
    version: 1,
    packageId: appPackage.packageId,
    appId: appPackage.appId,
    productionReady: weaknesses.length === 0,
    severity: "critical",
    blockingWeaknesses: weaknesses,
  };
}
