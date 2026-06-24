import { createSupabaseMock } from "./supabase";

type Row = Record<string, unknown>;
type Filter = { op: string; column?: string; value?: unknown };
type QueryState = {
  table: string;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  values?: unknown;
  filters: Filter[];
};

const primaryKeys: Record<string, string> = {
  accelerator_customer_data_planes: "data_plane_id",
  accelerator_deliverable_emission_receipts: "receipt_id",
  accelerator_deliverable_reviews: "review_id",
  accelerator_deliverable_versions: "version_id",
  accelerator_deliverables: "deliverable_id",
  accelerator_external_field_authority_rules: "rule_id",
  accelerator_external_object_bindings: "binding_id",
  accelerator_external_systems: "external_system_id",
  accelerator_managed_objects: "managed_object_id",
  accelerator_managed_object_receipts: "receipt_id",
  accelerator_managed_object_activity_records: "activity_id",
  accelerator_managed_object_runs: "run_id",
  accelerator_managed_object_state_transitions: "transition_id",
  accelerator_object_projections: "projection_id",
  accelerator_output_materialization_receipts: "receipt_id",
  accelerator_output_routes: "output_route_id",
  accelerator_portal_app_artifacts: "artifact_id",
  accelerator_portal_instances: "portal_instance_id",
  accelerator_portal_member_access_jobs: "access_job_id",
  accelerator_portal_member_intake_requests: "intake_request_id",
  accelerator_portal_member_intake_submissions: "intake_submission_id",
  accelerator_portal_member_setup_sessions: "setup_session_id",
  accelerator_portal_object_events: "object_event_id",
  accelerator_portal_objects: "object_id",
  accelerator_primitive_runs: "id",
  accelerator_projection_outbox: "outbox_item_id",
  accelerator_release_graph: "release_graph_id",
  accelerator_runtime_state_transitions: "transition_id",
  accelerator_runtime_scope_projection_targets: "projection_target_id",
  accelerator_runtime_scopes: "runtime_scope_id",
  accelerator_shared_widget_sync_jobs: "sync_job_id",
  accelerator_source_events: "source_event_id",
  accelerator_source_payload_refs: "payload_ref_id",
  accelerator_synthetic_demo_cohorts: "cohort_id",
  accelerator_tenant_context_packets: "packet_id",
  accelerator_mcp_audit_receipts: "receipt_id",
  accelerator_tool_capability_grants: "grant_id",
  accelerator_tool_connections: "connection_id",
  accelerator_tool_session_outputs: "output_id",
  accelerator_tool_sessions: "session_id",
  accelerator_managed_object_runtime_executions: "execution_id",
  accelerator_managed_object_runtime_proposals: "proposal_id",
  accelerator_writeback_compensations: "compensation_id",
  accelerator_writeback_approval_policies: "policy_id",
  accelerator_writeback_dispatches: "dispatch_id",
  accelerator_writeback_proposals: "proposal_id",
  accelerator_writeback_receipts: "receipt_id",
  accelerator_writeback_validations: "validation_id",
  tenants: "id",
};

const singleLookupColumns: Record<string, readonly string[]> = {
  accelerator_tenant_context_packets: ["scope_id"],
  accelerator_portal_instances: ["portal_id"],
  accelerator_release_graph: ["release_id"],
  tenants: ["slug"],
};

export function createStatefulSupabaseStateEngineDb() {
  const tables = new Map<string, Row[]>();
  const db = createSupabaseMock((query) => resolve(tables, query as QueryState));

  return {
    db,
    rows(table: string) {
      return [...tableRows(tables, table)];
    },
  };
}

function resolve(tables: Map<string, Row[]>, query: QueryState) {
  if (query.action === "select") {
    const rows = matchingRows(tables, query);
    return { data: returnsSingleRow(query) ? rows[0] ?? null : rows, error: null };
  }

  if (query.action === "upsert" || query.action === "insert") {
    const rows = asRows(query.values);
    for (const row of rows) upsertRow(tables, query.table, row);
    return { data: rows.length === 1 ? rows[0] : rows, error: null };
  }

  if (query.action === "update") {
    const updated: Row[] = [];
    const values = asRow(query.values);
    const rows = tableRows(tables, query.table);
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]!;
      if (!matchesFilters(row, query.filters)) continue;
      rows[index] = { ...row, ...values };
      updated.push(rows[index]!);
    }
    return { data: returnsSingleRow(query) ? updated[0] ?? null : updated, error: null };
  }

  return { data: null, error: null };
}

function upsertRow(tables: Map<string, Row[]>, table: string, row: Row) {
  const rows = tableRows(tables, table);
  const key = primaryKeys[table];
  if (!key) {
    rows.push(row);
    return;
  }
  const value = row[key];
  const existingIndex = rows.findIndex((candidate) => candidate[key] === value);
  if (existingIndex >= 0) {
    rows[existingIndex] = { ...rows[existingIndex], ...row };
    return;
  }
  rows.push(row);
}

function matchingRows(tables: Map<string, Row[]>, query: QueryState) {
  return tableRows(tables, query.table).filter((row) => matchesFilters(row, query.filters));
}

function matchesFilters(row: Row, filters: readonly Filter[]) {
  return filters.every((filter) => {
    if (!filter.column) return true;
    if (filter.op === "eq") return row[filter.column] === filter.value;
    if (filter.op === "neq") return row[filter.column] !== filter.value;
    if (filter.op === "is") return filter.value === null ? row[filter.column] == null : row[filter.column] === filter.value;
    if (filter.op === "in" && Array.isArray(filter.value)) return filter.value.includes(row[filter.column]);
    if (filter.op === "or" && typeof filter.value === "string") return matchesOrFilter(row, filter.value);
    return true;
  });
}

function matchesOrFilter(row: Row, value: string) {
  return value.split(",").some((part) => {
    const isNull = part.match(/^([A-Za-z0-9_]+)\.is\.null$/);
    if (isNull) return row[isNull[1]!] == null;
    const equals = part.match(/^([A-Za-z0-9_]+)\.eq\.(.*)$/);
    if (equals) return row[equals[1]!] === equals[2];
    return true;
  });
}

function returnsSingleRow(query: QueryState) {
  const key = primaryKeys[query.table];
  const singleColumns = [key, ...(singleLookupColumns[query.table] ?? [])].filter(Boolean);
  return singleColumns.some((column) => (
    query.filters.some((filter) => filter.op === "eq" && filter.column === column)
  ));
}

function tableRows(tables: Map<string, Row[]>, table: string) {
  if (!tables.has(table)) tables.set(table, []);
  return tables.get(table)!;
}

function asRows(value: unknown) {
  return Array.isArray(value) ? value.map(asRow) : [asRow(value)];
}

function asRow(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}
