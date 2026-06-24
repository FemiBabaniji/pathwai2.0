import { spawnSync } from "node:child_process";

type Filter = {
  column: string;
  op: "eq" | "in";
  value: unknown;
};

type QueryState = {
  action: "select" | "update" | "upsert";
  filters: Filter[];
  single: boolean;
  table: string;
  values?: unknown;
};

const primaryKeys: Record<string, string> = {
  accelerator_mcp_audit_receipts: "receipt_id",
  accelerator_deliverable_emission_receipts: "receipt_id",
  accelerator_deliverable_reviews: "review_id",
  accelerator_deliverable_versions: "version_id",
  accelerator_deliverables: "deliverable_id",
  accelerator_managed_object_activity_records: "activity_id",
  accelerator_managed_object_receipts: "receipt_id",
  accelerator_managed_object_runs: "run_id",
  accelerator_managed_object_state_transitions: "transition_id",
  accelerator_managed_objects: "managed_object_id",
  accelerator_synthetic_demo_cohorts: "cohort_id",
  accelerator_tenant_context_packets: "packet_id",
  accelerator_tool_capability_grants: "grant_id",
  accelerator_tool_connections: "connection_id",
  accelerator_tool_session_outputs: "output_id",
  accelerator_tool_sessions: "session_id",
  accelerator_managed_object_runtime_executions: "execution_id",
  accelerator_managed_object_runtime_proposals: "proposal_id",
  tenants: "id",
};

export type PsqlSupabaseAdapter = ReturnType<typeof createPsqlSupabaseAdapter>;

export function createPsqlSupabaseAdapter(args: {
  dbUrl?: string;
} = {}) {
  const dbUrl = args.dbUrl ?? localSupabaseDbUrl();
  return {
    dbUrl,
    from(table: string) {
      return createBuilder(dbUrl, table);
    },
    rows(table: string, filters: Record<string, unknown> = {}) {
      return selectRows(dbUrl, table, filters);
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      return callRpc(dbUrl, fn, args);
    },
    exec(sql: string) {
      return runPsql(dbUrl, sql);
    },
  };
}

export function localSupabaseDbUrl() {
  return process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
}

export function resetSyntheticDemoManagedObjectTables(dbUrl = localSupabaseDbUrl()) {
  runPsql(dbUrl, `
DELETE FROM public.accelerator_mcp_audit_receipts WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_deliverable_emission_receipts WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_deliverable_reviews WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_deliverable_versions WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_deliverables WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_runtime_executions WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_runtime_proposals WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_tool_session_outputs WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_tool_sessions WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_activity_records WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_receipts WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_state_transitions WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_object_runs WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_tool_capability_grants WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_tool_connections WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_tenant_context_packets WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_managed_objects WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.accelerator_synthetic_demo_cohorts WHERE tenant_id IN ('tenant_demo_accelerator', 'tenant_other');
DELETE FROM public.tenants WHERE slug IN ('tenant_demo_accelerator', 'tenant_other');
`);
}

export function expectPsqlFailure(dbUrl: string, sql: string, pattern: RegExp) {
  const result = spawnSync("psql", [
    dbUrl,
    "-X",
    "-q",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    sql,
  ], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 20,
  });
  if ((result.status ?? 1) === 0) {
    throw new Error(`Expected SQL to fail, but it succeeded:\n${sql}`);
  }
  const output = `${result.stderr}\n${result.stdout}`;
  if (!pattern.test(output)) {
    throw new Error(`Expected SQL failure to match ${pattern}, received:\n${output}`);
  }
}

function createBuilder(dbUrl: string, table: string) {
  const state: QueryState = {
    action: "select",
    filters: [],
    single: false,
    table,
  };

  const builder = {
    select(_columns?: string) {
      if (state.action === "select") state.action = "select";
      return builder;
    },
    upsert(values: unknown) {
      state.action = "upsert";
      state.values = values;
      return builder;
    },
    update(values: unknown) {
      state.action = "update";
      state.values = values;
      return builder;
    },
    eq(column: string, value: unknown) {
      state.filters.push({ column, op: "eq", value });
      return builder;
    },
    in(column: string, value: readonly unknown[]) {
      state.filters.push({ column, op: "in", value: [...value] });
      return builder;
    },
    maybeSingle() {
      state.single = true;
      return executeState(dbUrl, state);
    },
    single() {
      state.single = true;
      return executeState(dbUrl, state);
    },
    then(
      onFulfilled: (value: { data: unknown; error: null }) => unknown,
      onRejected?: (reason: unknown) => unknown,
    ) {
      return executeState(dbUrl, state).then(onFulfilled, onRejected);
    },
  };

  return builder;
}

async function executeState(dbUrl: string, state: QueryState) {
  if (state.action === "upsert") {
    upsertRows(dbUrl, state.table, asRows(state.values));
    return { data: state.values ?? null, error: null };
  }

  if (state.action === "update") {
    const rows = updateRows(dbUrl, state.table, asRow(state.values), state.filters);
    return { data: rows, error: null };
  }

  const rows = selectRows(dbUrl, state.table, state.filters);
  return { data: state.single ? rows[0] ?? null : rows, error: null };
}

function upsertRows(dbUrl: string, table: string, rows: Record<string, unknown>[]) {
  const key = primaryKeys[table];
  if (!key) throw new Error(`No primary key registered for ${table}.`);
  for (const row of rows) {
    const columns = Object.keys(row);
    const updateColumns = columns.filter((column) => column !== key);
    runPsql(dbUrl, `
INSERT INTO public.${identifier(table)} (${columns.map(identifier).join(", ")})
VALUES (${columns.map((column) => sqlLiteral(row[column])).join(", ")})
ON CONFLICT (${identifier(key)}) DO UPDATE SET
${updateColumns.map((column) => `${identifier(column)} = EXCLUDED.${identifier(column)}`).join(",\n")};
`);
  }
}

function updateRows(
  dbUrl: string,
  table: string,
  values: Record<string, unknown>,
  filters: readonly Filter[],
): Record<string, unknown>[] {
  const assignments = Object.entries(values)
    .map(([column, value]) => `${identifier(column)} = ${sqlLiteral(value)}`)
    .join(", ");
  const output = runPsql(dbUrl, `
WITH updated AS (
UPDATE public.${identifier(table)}
SET ${assignments}
${whereClause(filters)}
RETURNING *
)
SELECT COALESCE(json_agg(row_to_json(updated)), '[]'::json)::text
FROM updated;
`);
  const trimmed = output.trim();
  return trimmed ? JSON.parse(trimmed) as Record<string, unknown>[] : [];
}

function selectRows(
  dbUrl: string,
  table: string,
  filters: Record<string, unknown> | readonly Filter[],
): Record<string, unknown>[] {
  const where = whereClause(Array.isArray(filters)
    ? filters
    : Object.entries(filters).map(([column, value]) => ({
        column,
        op: "eq" as const,
        value,
      })));
  const output = runPsql(dbUrl, `
SELECT COALESCE(json_agg(row_to_json(rows)), '[]'::json)::text
FROM (
  SELECT *
  FROM public.${identifier(table)}
  ${where}
) rows;
`);
  const trimmed = output.trim();
  return trimmed ? JSON.parse(trimmed) as Record<string, unknown>[] : [];
}

function callRpc(dbUrl: string, fn: string, args: Record<string, unknown>) {
  if (fn !== "review_accelerator_managed_object_runtime_proposal" && fn !== "execute_accelerator_managed_object_runtime_proposal") {
    throw new Error(`No RPC adapter registered for ${fn}.`);
  }
  const orderedArgs = fn === "review_accelerator_managed_object_runtime_proposal"
    ? [
        args.p_tenant_id,
        args.p_proposal_id,
        args.p_action,
        args.p_reviewer_actor_id,
        args.p_review_note,
        args.p_reviewed_at,
        args.p_receipt_id,
        args.p_input_hash,
        args.p_output_hash,
        args.p_runtime_decision,
        args.p_review_lineage,
        args.p_next_status,
      ]
    : [
        args.p_tenant_id,
        args.p_proposal_id,
        args.p_execution_id,
        args.p_execution_kind,
        args.p_temporal_workflow_id,
        args.p_input_hash,
        args.p_output_hash,
        args.p_emission_json,
        args.p_receipt_id,
        args.p_executed_at,
      ];
  const output = runPsql(dbUrl, `
SELECT public.${identifier(fn)}(${orderedArgs.map(sqlLiteral).join(", ")})::text;
`);
  const trimmed = output.trim();
  return { data: trimmed ? JSON.parse(trimmed) : null, error: null };
}

function whereClause(filters: readonly Filter[]) {
  if (filters.length === 0) return "";
  return `WHERE ${filters.map((filter) => (
    filter.op === "in"
      ? `${identifier(filter.column)} IN (${(Array.isArray(filter.value) ? filter.value : []).map(sqlLiteral).join(", ") || "NULL"})`
      : `${identifier(filter.column)} = ${sqlLiteral(filter.value)}`
  )).join(" AND ")}`;
}

function runPsql(dbUrl: string, sql: string) {
  const result = spawnSync("psql", [
    dbUrl,
    "-X",
    "-A",
    "-q",
    "-t",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    sql,
  ], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 20,
  });
  if (result.error) throw result.error;
  if ((result.status ?? 1) !== 0) {
    throw new Error(`psql failed:\n${result.stderr}\nSQL:\n${sql}`);
  }
  return result.stdout;
}

function asRows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(asRow) : [asRow(value)];
}

function asRow(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Expected a row object.");
  }
  return value as Record<string, unknown>;
}

function identifier(value: string) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) {
    throw new Error(`Unsafe SQL identifier: ${value}`);
  }
  return `"${value}"`;
}

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  return dollarQuote(serialized);
}

function dollarQuote(value: string) {
  let tag = "$coarray$";
  while (value.includes(tag)) {
    tag = `$coarray_${tag.length}$`;
  }
  return `${tag}${value}${tag}`;
}
