import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createImmigrationBankQuestionDraft,
  publishImmigrationBankQuestionVersion,
  upsertImmigrationBankFormFieldMapping,
  upsertImmigrationBankFormRequirement,
} from "../src/lib/immigration/smart-intakes/bank-service";
import {
  OFFICIAL_IMMIGRATION_FORM_PACKAGES,
  type OfficialImmigrationFormPackage,
} from "../src/lib/immigration/smart-intakes/official-form-packages";
import { buildSmartIntakePdfGenerationRuleJson } from "../src/lib/immigration/smart-intakes/pdf-capabilities";
import { getDemoAdminClient } from "../src/lib/supabase/admin";

type QueryableDb = NonNullable<ReturnType<typeof getDemoAdminClient>>;

type FormTemplateRow = {
  id: string;
  tenant_id: string;
  slug: string;
  official_form_code: string;
  title: string;
  current_version_id?: string | null;
  metadata?: Record<string, unknown> | null;
};

type FormVersionRow = {
  id: string;
  tenant_id: string;
  form_template_id: string;
  version_label: string;
  activation_status: string;
  asset_storage_path?: string | null;
  asset_file_name?: string | null;
  asset_checksum?: string | null;
  rule_json?: Record<string, unknown> | null;
  sample_payload_json?: Record<string, unknown> | null;
};

type BankQuestionRow = {
  id: string;
  canonical_identifier: string;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function mergeJsonRecords(base: Record<string, unknown>, patch: Record<string, unknown>) {
  const merged: Record<string, unknown> = { ...base };
  Object.entries(patch).forEach(([key, patchValue]) => {
    const baseValue = merged[key];
    if (
      patchValue
      && typeof patchValue === "object"
      && !Array.isArray(patchValue)
      && baseValue
      && typeof baseValue === "object"
      && !Array.isArray(baseValue)
    ) {
      merged[key] = mergeJsonRecords(baseValue as Record<string, unknown>, patchValue as Record<string, unknown>);
      return;
    }

    merged[key] = patchValue;
  });
  return merged;
}

function normalizeForComparison(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeForComparison(entry));
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.keys(record)
      .sort((left, right) => left.localeCompare(right))
      .reduce<Record<string, unknown>>((accumulator, key) => {
        accumulator[key] = normalizeForComparison(record[key]);
        return accumulator;
      }, {});
  }

  return value ?? null;
}

function matchesQuestionDefinition(args: {
  prompt: string;
  helpText?: string | null;
  inputType: OfficialImmigrationFormPackage["requirements"][number]["inputType"];
  validationJson: Record<string, unknown>;
  options?: readonly { id: string; label: string }[];
  published: {
    prompt?: unknown;
    help_text?: unknown;
    input_type?: unknown;
    validation_json?: unknown;
    options_json?: unknown;
  } | null;
}) {
  if (!args.published) {
    return false;
  }

  return (
    readString(args.published.prompt) === args.prompt
    && readString(args.published.help_text) === (args.helpText ?? null)
    && readString(args.published.input_type) === args.inputType
    && JSON.stringify(normalizeForComparison(args.published.validation_json)) === JSON.stringify(normalizeForComparison(args.validationJson))
    && JSON.stringify(normalizeForComparison(args.published.options_json)) === JSON.stringify(normalizeForComparison(args.options ?? []))
  );
}

function parseStoragePath(value: string) {
  if (!value.startsWith("storage://")) {
    throw new Error(`Expected a storage:// path, received "${value}".`);
  }

  const withoutScheme = value.slice("storage://".length);
  const slashIndex = withoutScheme.indexOf("/");
  if (slashIndex <= 0) {
    throw new Error(`Storage path "${value}" is missing a bucket or object path.`);
  }

  return {
    bucket: withoutScheme.slice(0, slashIndex),
    objectPath: withoutScheme.slice(slashIndex + 1),
  };
}

async function ensureBucketExists(db: QueryableDb, bucketName: string) {
  const { data, error } = await db.storage.listBuckets();
  if (error) {
    throw new Error(error.message || `Failed to list storage buckets for ${bucketName}.`);
  }

  if ((data ?? []).some((bucket) => bucket.name === bucketName)) {
    return;
  }

  const { error: createError } = await db.storage.createBucket(bucketName, {
    public: false,
    fileSizeLimit: "10MB",
  });
  if (createError && !createError.message.toLowerCase().includes("already")) {
    throw new Error(createError.message || `Failed to create storage bucket ${bucketName}.`);
  }
}

async function downloadOfficialAsset(pkg: OfficialImmigrationFormPackage) {
  const localDir = path.join(process.cwd(), "tmp", "immigration-forms");
  await fs.mkdir(localDir, { recursive: true });
  const assetBaseName = pkg.assetFileName.replace(/\.pdf$/i, "");
  const localPathCandidates = [
    path.join(localDir, `${pkg.slug}-${pkg.effectiveDate}.pdf`),
    path.join(localDir, `${assetBaseName}-${pkg.effectiveDate}.pdf`),
    path.join(localDir, pkg.assetFileName),
  ];

  for (const localPath of localPathCandidates) {
    try {
      const existing = await fs.readFile(localPath);
      if (existing.byteLength > 0) {
        return {
          bytes: existing,
          localPath,
        };
      }
    } catch {
      // fall through to the next candidate
    }
  }

  const localPath = localPathCandidates[1] ?? localPathCandidates[0];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const response = await fetch(pkg.sourceUrl, {
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeout);
  });
  if (!response.ok) {
    throw new Error(`Failed to download ${pkg.officialFormCode} from ${pkg.sourceUrl} (${response.status}).`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(localPath, bytes);
  return {
    bytes,
    localPath,
  };
}

async function uploadOfficialAsset(args: {
  db: QueryableDb;
  pkg: OfficialImmigrationFormPackage;
  bytes: Buffer;
}) {
  const locator = parseStoragePath(args.pkg.assetStoragePath);
  await ensureBucketExists(args.db, locator.bucket);
  const { error } = await args.db.storage
    .from(locator.bucket)
    .upload(locator.objectPath, args.bytes, {
      contentType: "application/pdf",
      cacheControl: "3600",
      upsert: true,
    });

  if (error) {
    throw new Error(error.message || `Failed to upload ${args.pkg.officialFormCode} asset.`);
  }

  return {
    ...locator,
    checksum: crypto.createHash("sha256").update(args.bytes).digest("hex"),
  };
}

async function resolveActorUserId(args: {
  db: QueryableDb;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("tenants")
    .select("owner_user_id, created_by")
    .eq("id", args.tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || `Failed to resolve an actor for tenant ${args.tenantId}.`);
  }

  return readString(data?.owner_user_id) ?? readString(data?.created_by) ?? null;
}

async function ensurePublishedQuestion(args: {
  db: QueryableDb;
  tenantId: string;
  actorUserId: string;
  canonicalPath: string;
  prompt: string;
  helpText?: string | null;
  inputType: OfficialImmigrationFormPackage["requirements"][number]["inputType"];
  validationJson: Record<string, unknown>;
  options?: readonly { id: string; label: string }[];
}) {
  const logicalQuestion = await args.db
    .from("immigration_bank_questions")
    .select("id, canonical_identifier")
    .eq("tenant_id", args.tenantId)
    .eq("canonical_identifier", args.canonicalPath)
    .maybeSingle();

  if (logicalQuestion.error) {
    throw new Error(logicalQuestion.error.message || `Failed to resolve ${args.canonicalPath}.`);
  }

  const logicalQuestionId = readString(logicalQuestion.data?.id);
  if (logicalQuestionId) {
    const publishedVersion = await args.db
      .from("immigration_bank_question_versions")
      .select("id, prompt, help_text, input_type, validation_json, options_json")
      .eq("tenant_id", args.tenantId)
      .eq("question_id", logicalQuestionId)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (publishedVersion.error) {
      throw new Error(publishedVersion.error.message || `Failed to resolve the published version for ${args.canonicalPath}.`);
    }

    if (matchesQuestionDefinition({
      prompt: args.prompt,
      helpText: args.helpText ?? null,
      inputType: args.inputType,
      validationJson: args.validationJson,
      options: args.options ?? [],
      published: publishedVersion.data,
    })) {
      return logicalQuestionId;
    }
  }

  const draft = await createImmigrationBankQuestionDraft({
    db: args.db,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    canonicalIdentifier: args.canonicalPath,
    prompt: args.prompt,
    helpText: args.helpText ?? null,
    inputType: args.inputType,
    validationJson: args.validationJson,
    options: args.options ?? [],
  });

  await publishImmigrationBankQuestionVersion({
    db: args.db,
    tenantId: args.tenantId,
    actorUserId: args.actorUserId,
    versionId: draft.publishedVersion.id,
  });

  return draft.id;
}

async function replaceFormPackageRows(args: {
  db: QueryableDb;
  pkg: OfficialImmigrationFormPackage;
  template: FormTemplateRow;
  version: FormVersionRow;
  actorUserId: string;
  assetChecksum: string;
}) {
  const questionIdByCanonicalPath = new Map<string, string>();
  for (const requirement of args.pkg.requirements) {
    const questionId = await ensurePublishedQuestion({
      db: args.db,
      tenantId: args.template.tenant_id,
      actorUserId: args.actorUserId,
      canonicalPath: requirement.canonicalPath,
      prompt: requirement.prompt,
      helpText: requirement.helpText ?? null,
      inputType: requirement.inputType,
      validationJson: requirement.validationJson,
      options: requirement.options ?? [],
    });
    questionIdByCanonicalPath.set(requirement.canonicalPath, questionId);
  }

  const [deleteRequirements, deleteMappings] = await Promise.all([
    args.db
      .from("immigration_bank_form_requirements")
      .delete()
      .eq("tenant_id", args.template.tenant_id)
      .eq("form_template_version_id", args.version.id),
    args.db
      .from("immigration_bank_form_field_mappings")
      .delete()
      .eq("tenant_id", args.template.tenant_id)
      .eq("form_template_version_id", args.version.id),
  ]);

  if (deleteRequirements.error) {
    throw new Error(deleteRequirements.error.message || `Failed to clear requirements for ${args.pkg.officialFormCode}.`);
  }
  if (deleteMappings.error) {
    throw new Error(deleteMappings.error.message || `Failed to clear mappings for ${args.pkg.officialFormCode}.`);
  }
  for (const requirement of args.pkg.requirements) {
    const questionId = questionIdByCanonicalPath.get(requirement.canonicalPath);
    if (!questionId) {
      throw new Error(`Missing bank question id for ${requirement.canonicalPath}.`);
    }

    await upsertImmigrationBankFormRequirement({
      db: args.db,
      tenantId: args.template.tenant_id,
      actorUserId: args.actorUserId,
      formTemplateVersionId: args.version.id,
      questionId,
      sortOrder: requirement.sortOrder,
      metadata: mergeJsonRecords(readRecord(requirement.metadata), {
        source: "official_ircc_package",
        sourceUrl: args.pkg.sourceUrl,
        effectiveDate: args.pkg.effectiveDate,
      }),
    });

    await upsertImmigrationBankFormFieldMapping({
      db: args.db,
      tenantId: args.template.tenant_id,
      actorUserId: args.actorUserId,
      formTemplateVersionId: args.version.id,
      questionId,
      formatterKey: requirement.formatterKey ?? null,
      mappingJson: requirement.mappingJson,
      metadata: mergeJsonRecords(readRecord(requirement.metadata), {
        source: "official_ircc_package",
        sourceUrl: args.pkg.sourceUrl,
        effectiveDate: args.pkg.effectiveDate,
      }),
    });
  }

  if (args.pkg.xfaPaths.length > 0) {
    const { error } = await args.db
      .from("immigration_form_xfa_paths")
      .upsert(args.pkg.xfaPaths.map((entry) => ({
        tenant_id: args.template.tenant_id,
        form_template_version_id: args.version.id,
        xfa_path_template: entry.xfaPathTemplate,
        xfa_dataset_path: entry.xfaDatasetPath,
        field_type: entry.fieldType,
        repeat_mode: entry.repeatMode,
        is_required: entry.isRequired,
        ircc_validation_json: entry.irccValidationJson ?? {},
        verification_status: entry.verificationStatus ?? "verified",
        created_by: args.actorUserId,
      })), {
        onConflict: "form_template_version_id,xfa_path_template",
      });

    if (error) {
      throw new Error(error.message || `Failed to insert the XFA catalog for ${args.pkg.officialFormCode}.`);
    }
  }

  const versionRuleJson = buildSmartIntakePdfGenerationRuleJson({
    base: readRecord(args.version.rule_json),
    patch: {
      source: "official_ircc_package",
      packageKey: args.pkg.key,
      sourceUrl: args.pkg.sourceUrl,
      effectiveDate: args.pkg.effectiveDate,
      answerScopeStrategy: args.pkg.answerScopeStrategy,
      preferredPdfAdapter: args.pkg.preferredPdfAdapter ?? "pdf-lib-xfa",
      assetStorageBucket: parseStoragePath(args.pkg.assetStoragePath).bucket,
    },
    capabilities: args.pkg.generationCapabilities,
  });

  const { error: updateVersionError } = await args.db
    .from("immigration_form_template_versions")
    .update({
      version_label: args.pkg.versionLabel,
      activation_status: "active",
      asset_storage_path: args.pkg.assetStoragePath,
      asset_file_name: args.pkg.assetFileName,
      asset_checksum: args.assetChecksum,
      field_mapping_json: {},
      formatter_bindings_json: {},
      rule_json: versionRuleJson,
      sample_payload_json: args.pkg.samplePayloadJson,
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", args.template.tenant_id)
    .eq("id", args.version.id);

  if (updateVersionError) {
    throw new Error(updateVersionError.message || `Failed to update the active version for ${args.pkg.officialFormCode}.`);
  }

  const { error: updateTemplateError } = await args.db
    .from("immigration_form_templates")
    .update({
      title: args.pkg.title,
      current_version_id: args.version.id,
      metadata: mergeJsonRecords(readRecord(args.template.metadata), {
        source: "official_ircc_package",
        packageKey: args.pkg.key,
        sourceUrl: args.pkg.sourceUrl,
        effectiveDate: args.pkg.effectiveDate,
        rawFieldCount: args.pkg.xfaPaths.length,
        questionCount: args.pkg.requirements.length,
      }),
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", args.template.tenant_id)
    .eq("id", args.template.id);

  if (updateTemplateError) {
    throw new Error(updateTemplateError.message || `Failed to update the template metadata for ${args.pkg.officialFormCode}.`);
  }
}

async function syncPackageAcrossTenantCopies(args: {
  db: QueryableDb;
  pkg: OfficialImmigrationFormPackage;
  assetChecksum: string;
}) {
  const { data, error } = await args.db
    .from("immigration_form_templates")
    .select("id, tenant_id, slug, official_form_code, title, current_version_id, metadata")
    .eq("slug", args.pkg.slug)
    .eq("official_form_code", args.pkg.officialFormCode);

  if (error) {
    throw new Error(error.message || `Failed to load ${args.pkg.officialFormCode} templates.`);
  }

  const templates = (data ?? []) as FormTemplateRow[];
  if (templates.length === 0) {
    throw new Error(`No tenant copies of ${args.pkg.officialFormCode} were found.`);
  }

  for (const template of templates) {
    const actorUserId = await resolveActorUserId({
      db: args.db,
      tenantId: template.tenant_id,
    });
    if (!actorUserId) {
      throw new Error(`No actor user is available for tenant ${template.tenant_id}.`);
    }

    const versionId = readString(template.current_version_id);
    if (!versionId) {
      throw new Error(`Template ${template.id} is missing a current version id.`);
    }

    const versionResult = await args.db
      .from("immigration_form_template_versions")
      .select("id, tenant_id, form_template_id, version_label, activation_status, asset_storage_path, asset_file_name, asset_checksum, rule_json, sample_payload_json")
      .eq("tenant_id", template.tenant_id)
      .eq("id", versionId)
      .maybeSingle();

    if (versionResult.error || !versionResult.data?.id) {
      throw new Error(versionResult.error?.message || `Failed to load version ${versionId} for ${args.pkg.officialFormCode}.`);
    }

    await replaceFormPackageRows({
      db: args.db,
      pkg: args.pkg,
      template,
      version: versionResult.data as FormVersionRow,
      actorUserId,
      assetChecksum: args.assetChecksum,
    });

    console.log(`Synced ${args.pkg.officialFormCode} for tenant ${template.tenant_id} using version ${versionId}.`);
  }
}

async function main() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role credentials are required.");
  }

  for (const pkg of OFFICIAL_IMMIGRATION_FORM_PACKAGES) {
    const { bytes, localPath } = await downloadOfficialAsset(pkg);
    const { checksum } = await uploadOfficialAsset({
      db,
      pkg,
      bytes,
    });

    await syncPackageAcrossTenantCopies({
      db,
      pkg,
      assetChecksum: checksum,
    });

    console.log(`Uploaded ${pkg.officialFormCode} asset from ${localPath}.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
