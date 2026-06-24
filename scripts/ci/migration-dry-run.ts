import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const SUPABASE_START_EXCLUDES = [
  "gotrue",
  "realtime",
  "storage-api",
  "imgproxy",
  "kong",
  "mailpit",
  "postgrest",
  "postgres-meta",
  "studio",
  "edge-runtime",
  "logflare",
  "vector",
  "supavisor",
];

type RunCommandOptions = {
  allowFailure?: boolean;
};

const LOCAL_DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

function isMissingExecutable(error: Error | undefined) {
  return (error as NodeJS.ErrnoException | undefined)?.code === "ENOENT";
}

function canRunPsql() {
  const result = spawnSync("psql", ["--version"], {
    stdio: "ignore",
    env: process.env,
  });

  if (isMissingExecutable(result.error)) {
    return false;
  }

  if (result.error) {
    throw result.error;
  }

  return true;
}

function runCommand(
  command: string,
  args: string[],
  options: RunCommandOptions = {},
) {
  const spawnOptions: SpawnSyncOptions = {
    stdio: "inherit",
    env: process.env,
  };

  console.log(`\n$ ${command} ${args.join(" ")}`);

  const result = spawnSync(command, args, spawnOptions);

  if (result.error) {
    throw result.error;
  }

  if ((result.status ?? 1) !== 0 && !options.allowFailure) {
    throw new Error(`Command failed: ${command} ${args.join(" ")}`);
  }
}

function runSql(sql: string) {
  if (canRunPsql()) {
    runCommand("psql", [
      LOCAL_DB_URL,
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      sql,
    ]);
    return;
  }

  runCommand("supabase", [
    "db",
    "query",
    sql,
    "--db-url",
    LOCAL_DB_URL,
    "--output",
    "table",
    "--agent=no",
  ]);
}

function assertUniqueMigrationVersions() {
  const migrationsDir = path.resolve("supabase/migrations");
  const migrationFiles = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const versions = new Map<string, string>();

  for (const file of migrationFiles) {
    const [version] = file.split("_", 1);

    if (!version) {
      continue;
    }

    const existing = versions.get(version);
    if (existing) {
      throw new Error(
        `Duplicate Supabase migration version "${version}" in ${existing} and ${file}`,
      );
    }

    versions.set(version, file);
  }
}

function smokePortalStateGatedRpc() {
  runSql(`
DO $$
DECLARE
  template_id UUID;
  template_version_id UUID;
  mutation_result JSONB;
BEGIN
  INSERT INTO public.tenants (
    id,
    slug,
    name,
    status,
    settings,
    metadata
  ) VALUES (
    '00000000-0000-0000-0000-00000000aa01'::uuid,
    'ci-gated-rpc',
    'CI Gated RPC',
    'active',
    '{}'::jsonb,
    '{"vertical":"accelerator"}'::jsonb
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.portal_templates (
    id,
    tenant_id,
    slug,
    name,
    section,
    summary,
    is_system,
    is_planned,
    draft,
    published,
    published_at,
    version
  ) VALUES (
    '00000000-0000-0000-0000-00000000cc01'::uuid,
    '00000000-0000-0000-0000-00000000aa01'::uuid,
    'ci-gated-template',
    'CI Gated Template',
    'CI',
    'Published template lineage for CI gated portal mutation smoke test',
    TRUE,
    FALSE,
    '{"schemaVersion":1,"vertical":"accelerator","sections":[]}'::jsonb,
    '{"schemaVersion":1,"vertical":"accelerator","sections":[]}'::jsonb,
    now(),
    1
  )
  ON CONFLICT (tenant_id, slug) DO UPDATE
    SET published = EXCLUDED.published,
        published_at = COALESCE(public.portal_templates.published_at, EXCLUDED.published_at),
        summary = EXCLUDED.summary
  RETURNING id INTO template_id;

  INSERT INTO public.portal_template_versions (
    id,
    portal_template_id,
    tenant_id,
    version,
    status,
    template_json,
    branding_json,
    schema_version,
    published_at
  ) VALUES (
    '00000000-0000-0000-0000-00000000cc02'::uuid,
    template_id,
    '00000000-0000-0000-0000-00000000aa01'::uuid,
    1,
    'published',
    '{"schemaVersion":1,"vertical":"accelerator","sections":[]}'::jsonb,
    '{}'::jsonb,
    1,
    now()
  )
  ON CONFLICT (portal_template_id, version) DO UPDATE
    SET status = 'published',
        template_json = EXCLUDED.template_json,
        branding_json = EXCLUDED.branding_json,
        published_at = COALESCE(public.portal_template_versions.published_at, EXCLUDED.published_at)
  RETURNING id INTO template_version_id;

  UPDATE public.portal_templates
  SET active_published_version_id = template_version_id,
      active_draft_version_id = template_version_id
  WHERE id = template_id;

  INSERT INTO public.engagements (
    id,
    tenant_id,
    portal_template_id,
    portal_template_version_id,
    slug,
    name,
    portal_state,
    portal_state_gated
  ) VALUES (
    '00000000-0000-0000-0000-00000000bb01'::uuid,
    '00000000-0000-0000-0000-00000000aa01'::uuid,
    template_id,
    template_version_id,
    'ci-gated-portal',
    'CI Gated Portal',
    '{}'::jsonb,
    NULL
  )
  ON CONFLICT (id) DO NOTHING;

  mutation_result := public.accelerator_apply_portal_mutation(
    '00000000-0000-0000-0000-00000000bb01'::uuid,
    '00000000-0000-0000-0000-00000000aa01'::uuid,
    jsonb_build_object(
      'runtimeFamily', 'accelerator',
      'publishedAt', '2026-05-13T00:00:00.000Z',
      'vertical', 'accelerator',
      'template', jsonb_build_object(
        'id', 'template-ci',
        'versionId', 'template-ci-v1',
        'slug', 'template-ci',
        'ref', 'template-ci@1',
        'name', 'CI Template',
        'summary', 'CI gated portal mutation smoke test',
        'version', 1,
        'draft', false
      ),
      'acceleratorDataPack', '{}'::jsonb,
      'portalDataPack', '{}'::jsonb,
      'acceleratorPresentation', '{}'::jsonb,
      'portfolioState', NULL,
      'portalLedger', NULL
    ),
    jsonb_build_object(
      'contact.email', 'naomi@example.com'
    ),
    TRUE,
    'CI Gated Portal',
    '[]'::jsonb,
    '[]'::jsonb
  );

  IF mutation_result IS NULL THEN
    RAISE EXCEPTION 'accelerator_apply_portal_mutation returned null';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.engagements
    WHERE id = '00000000-0000-0000-0000-00000000bb01'::uuid
      AND published_runtime_family = 'accelerator'
      AND portal_state_gated @> '{"contact.email":"naomi@example.com"}'::jsonb
  ) THEN
    RAISE EXCEPTION 'accelerator_apply_portal_mutation did not persist portal_state_gated';
  END IF;
END
$$;
  `);
}

function main() {
  let started = false;

  try {
    assertUniqueMigrationVersions();

    runCommand("supabase", [
      "start",
      "--exclude",
      SUPABASE_START_EXCLUDES.join(","),
      "--ignore-health-check",
    ]);
    started = true;

    runCommand("supabase", [
      "db",
      "reset",
      "--local",
      "--no-seed",
      "--yes",
    ]);
    smokePortalStateGatedRpc();
  } finally {
    if (started) {
      runCommand("supabase", ["stop", "--no-backup", "--yes"], {
        allowFailure: true,
      });
    }
  }
}

main();
