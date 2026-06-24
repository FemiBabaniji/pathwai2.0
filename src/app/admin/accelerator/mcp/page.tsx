import { SuperAdminMcpConnectPage, type SuperAdminMcpConnectPageData } from "@/components/dashboard/accelerator/super-admin-mcp/SuperAdminMcpConnectPage";
import {
  buildCurrentSuperAdminTenantOption,
  listSuperAdminAcceleratorTenantOptions,
} from "@/lib/accelerator/platform/super-admin-tenant-options";
import { requirePlatformAdminPage } from "@/lib/platform-admin";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug, type TenantHostContext } from "@/lib/tenant/resolve";

export const dynamic = "force-dynamic";

type SuperAdminMcpSearchParams = Record<string, string | string[] | undefined>;

const MCP_AUTH_SECRET_ENV = "ACCELERATOR_MCP_SCOPE_AUTH_SECRET";

const MCP_TOOL_NAMES = [
  "propose_output_materialization",
  "inspect_output_receipt",
  "inspect_projection_freshness",
  "read_citation_packet",
];

const MCP_OUTPUT_CAPABILITY_SCOPES = [
  "output.materialization.propose",
  "output.receipt.inspect",
  "output.freshness.inspect",
  "output.citation.read",
] as const;

const MCP_CLIENT_TOOL_IDS = ["claude", "chatgpt", "openai_api"] as const;

export default async function SuperAdminAcceleratorMcpPage({
  searchParams,
}: {
  searchParams: Promise<SuperAdminMcpSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const platformAdmin = await requirePlatformAdminPage("/admin/accelerator/mcp");
  const db = getDemoAdminClient();
  const tenantSelection = await loadMcpTenantSelection(readSingle(resolvedSearchParams.tenantSlug ?? resolvedSearchParams.tenant), db);
  const memberSelection = await loadMcpMemberSelection({
    db,
    requestedManagedObjectId: readSingle(resolvedSearchParams.managedObjectId),
    requestedMemberId: readSingle(resolvedSearchParams.memberId ?? resolvedSearchParams.member),
    selectedTenant: tenantSelection.selectedTenant,
  });
  const repoRoot = process.cwd();
  const localCommand = buildLocalMcpCommand({
    member: memberSelection.selectedMember,
    repoRoot,
    tenantSlug: tenantSelection.selectedTenant.tenantSlug,
  });
  const localCommandLabel = memberSelection.selectedMember
    ? `npm run mcp:accelerator-output-bus -- --member ${memberSelection.selectedMember.memberId}`
    : "npm run mcp:accelerator-output-bus";
  const remoteMcpUrl = readPublicMcpUrl();
  const durableStoreConfigured = isDurableOutputStoreConfigured();
  const activeGrantCount = await countActiveMcpCapabilityGrants(db, tenantSelection.selectedTenant, memberSelection.selectedMember);
  const serverLabel = buildMcpServerLabel(memberSelection.selectedMember);
  const data: SuperAdminMcpConnectPageData = {
    activeGrantCount,
    claudeCodeCommand: buildClaudeCodeCommand(localCommand, serverLabel),
    claudeDesktopConfig: JSON.stringify({
      mcpServers: {
        [serverLabel]: {
          command: "/bin/zsh",
          args: ["-lc", localCommand],
        },
      },
    }, null, 2),
    docs: [
      {
        href: "https://paper.design/docs/mcp",
        label: "Paper MCP: client connection reference",
      },
      {
        href: "https://developers.openai.com/apps-sdk/deploy/connect-chatgpt",
        label: "OpenAI Apps SDK: Connect from ChatGPT",
      },
      {
        href: "https://developers.openai.com/api/docs/mcp",
        label: "OpenAI API: MCP servers for ChatGPT and API integrations",
      },
      {
        href: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
        label: "Claude: Custom connectors using remote MCP",
      },
      {
        href: "https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop",
        label: "Claude Desktop: Local MCP servers and desktop extensions",
      },
      {
        href: "https://modelcontextprotocol.io/docs/getting-started/intro",
        label: "Model Context Protocol overview",
      },
    ],
    durableStoreConfigured,
    env: [
      {
        configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()),
        key: "NEXT_PUBLIC_SUPABASE_URL",
        purpose: "Lets the stdio server create the service-role Supabase client.",
      },
      {
        configured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
        key: "SUPABASE_SERVICE_ROLE_KEY",
        purpose: "Required for durable output-store reads through the service-role boundary.",
      },
      {
        configured: (process.env.ACCELERATOR_MCP_SCOPE_AUTH_SECRET?.trim().length ?? 0) >= 32,
        key: MCP_AUTH_SECRET_ENV,
        purpose: "Required at process startup. The MCP server refuses to boot without it.",
      },
      {
        configured: Boolean(remoteMcpUrl),
        key: "ACCELERATOR_MCP_PUBLIC_URL",
        purpose: "Optional public HTTPS /mcp endpoint for ChatGPT and Claude remote connectors.",
      },
    ],
    localCommand,
    localCommandLabel,
    memberOptions: memberSelection.memberOptions,
    platformAdminEmail: platformAdmin.employeeEmail,
    platformAdminInitials: initialsForAdmin(platformAdmin.employeeEmail),
    remoteMcpUrl,
    resources: ["accelerator://output-bus/schema"],
    responsesApiToolConfig: JSON.stringify({
      tools: [
        {
          type: "mcp",
          server_label: serverLabel.replaceAll("-", "_"),
          server_url: remoteMcpUrl ?? "https://mcp.yourdomain.com/mcp",
          allowed_tools: MCP_TOOL_NAMES,
          require_approval: "never",
        },
      ],
    }, null, 2),
    serverName: "accelerator-output-bus",
    serverVersion: "0.1.0",
    tenantOptions: tenantSelection.tenantOptions,
    selectedTenant: tenantSelection.selectedTenant,
    selectedMember: memberSelection.selectedMember,
    tools: MCP_TOOL_NAMES,
  };

  return <SuperAdminMcpConnectPage data={data} />;
}

type McpMemberSelectionArgs = {
  db: ReturnType<typeof getDemoAdminClient>;
  requestedManagedObjectId: string | null;
  requestedMemberId: string | null;
  selectedTenant: SuperAdminMcpConnectPageData["selectedTenant"];
};

async function loadMcpMemberSelection(args: McpMemberSelectionArgs): Promise<Pick<SuperAdminMcpConnectPageData, "memberOptions" | "selectedMember">> {
  if (!args.db || args.selectedTenant.tenantSlug === "select-tenant") {
    return { memberOptions: [], selectedMember: null };
  }
  const tenantIds = [...new Set([args.selectedTenant.tenantId, args.selectedTenant.tenantSlug].filter(Boolean))];
  if (tenantIds.length === 0) return { memberOptions: [], selectedMember: null };

  try {
    const { data, error } = await args.db
      .from("accelerator_managed_objects")
      .select("managed_object_id, tenant_id, member_id, cohort_id, object_class, current_state, canonical_fields_json, derived_fields_json, updated_at")
      .in("tenant_id", tenantIds)
      .order("updated_at", { ascending: false })
      .limit(200);
    if (error) return { memberOptions: [], selectedMember: null };
    const memberOptions = Array.isArray(data)
      ? data.map(parseMcpManagedObjectMemberOption).filter((option): option is NonNullable<typeof option> => Boolean(option))
      : [];
    const selectedMember = memberOptions.find((member) => (
      member.managedObjectId === args.requestedManagedObjectId
      || member.memberId === args.requestedMemberId
    )) ?? memberOptions[0] ?? null;
    return { memberOptions, selectedMember };
  } catch {
    return { memberOptions: [], selectedMember: null };
  }
}

async function loadMcpTenantSelection(
  requestedTenantSlug: string | null,
  db: ReturnType<typeof getDemoAdminClient>,
): Promise<Pick<SuperAdminMcpConnectPageData, "selectedTenant" | "tenantOptions">> {
  const selectedTenant = await resolveSelectedTenant(requestedTenantSlug, db);
  const current = buildCurrentSuperAdminTenantOption({
    tenantId: selectedTenant.id,
    tenantName: selectedTenant.name,
    tenantSlug: selectedTenant.slug,
  });
  if (!db) {
    return { selectedTenant: current, tenantOptions: [current] };
  }

  try {
    const tenantOptions = await listSuperAdminAcceleratorTenantOptions({ current, db });
    return {
      selectedTenant: tenantOptions.find((tenant) => tenant.tenantSlug === selectedTenant.slug) ?? current,
      tenantOptions,
    };
  } catch {
    return { selectedTenant: current, tenantOptions: [current] };
  }
}

async function resolveSelectedTenant(requestedTenantSlug: string | null, db: ReturnType<typeof getDemoAdminClient>) {
  const requestedTenant = await resolveTenantBySlug(requestedTenantSlug);
  if (requestedTenant) return requestedTenant;
  const fallback = await resolveFirstAcceleratorTenant(db);
  if (fallback) return fallback;
  return {
    domainKind: null,
    hostname: "tenant.coarray.com",
    id: "tenant_unselected",
    isPrimary: false,
    metadata: { vertical: "accelerator" },
    name: "Select a tenant",
    ownerUserId: null,
    slug: "select-tenant",
    status: "missing",
  } satisfies TenantHostContext;
}

async function resolveFirstAcceleratorTenant(db: ReturnType<typeof getDemoAdminClient>) {
  if (!db) return null;
  const { data } = await db
    .from("tenants")
    .select("slug")
    .eq("status", "active")
    .order("name", { ascending: true })
    .limit(20);
  const rows = Array.isArray(data) ? data as Array<{ slug?: string | null }> : [];
  for (const row of rows) {
    const tenant = await resolveTenantBySlug(row.slug);
    if (tenant && tenant.metadata?.vertical === "accelerator") return tenant;
  }
  return null;
}

function buildClaudeCodeCommand(localCommand: string, serverLabel: string) {
  return `claude mcp add-json ${serverLabel} '${JSON.stringify({
    type: "stdio",
    command: "/bin/zsh",
    args: ["-lc", localCommand],
  })}'`;
}

function buildLocalMcpCommand(args: {
  member: SuperAdminMcpConnectPageData["selectedMember"];
  repoRoot: string;
  tenantSlug: string;
}) {
  const scopeArgs = [
    "--tenant",
    args.tenantSlug,
    ...(args.member ? [
      "--member",
      args.member.memberId,
      "--managed-object",
      args.member.managedObjectId,
    ] : []),
  ];
  const scopeSuffix = scopeArgs.length > 0
    ? ` -- ${scopeArgs.map(shellQuote).join(" ")}`
    : "";
  return `cd ${shellQuote(args.repoRoot)} && set -a && source .env.local && set +a && npm run mcp:accelerator-output-bus${scopeSuffix}`;
}

function buildMcpServerLabel(member: SuperAdminMcpConnectPageData["selectedMember"]) {
  return member ? `coarray-output-bus-${member.commandSlug}` : "coarray-output-bus";
}

function initialsForAdmin(email: string) {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._+\-\s]+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return initials || "SA";
}

function readPublicMcpUrl() {
  return process.env.ACCELERATOR_MCP_PUBLIC_URL?.trim()
    || process.env.NEXT_PUBLIC_ACCELERATOR_MCP_PUBLIC_URL?.trim()
    || null;
}

function isDurableOutputStoreConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

async function countActiveMcpCapabilityGrants(
  db: ReturnType<typeof getDemoAdminClient>,
  selectedTenant: SuperAdminMcpConnectPageData["selectedTenant"],
  selectedMember: SuperAdminMcpConnectPageData["selectedMember"],
) {
  if (!db || selectedTenant.tenantSlug === "select-tenant") return null;
  const tenantIds = [...new Set([selectedTenant.tenantId, selectedTenant.tenantSlug].filter(Boolean))];
  if (tenantIds.length === 0) return null;

  try {
    const { data, error } = await db
      .from("accelerator_tool_capability_grants")
      .select("grant_id, tool_id, capability_scopes_json, resource_filters_json, expires_at, revoked_at")
      .in("tenant_id", tenantIds);
    if (error) return null;
    const now = Date.now();
    const rows = Array.isArray(data)
      ? data as Array<{
        capability_scopes_json?: unknown;
        expires_at?: string | null;
        resource_filters_json?: unknown;
        revoked_at?: string | null;
        tool_id?: string | null;
      }>
      : [];
    return rows.filter((row) => isActiveOutputMcpCapabilityGrant(row, selectedTenant, selectedMember, now)).length;
  } catch {
    return null;
  }
}

function isActiveOutputMcpCapabilityGrant(
  row: {
    capability_scopes_json?: unknown;
    expires_at?: string | null;
    resource_filters_json?: unknown;
    revoked_at?: string | null;
    tool_id?: string | null;
  },
  selectedTenant: SuperAdminMcpConnectPageData["selectedTenant"],
  selectedMember: SuperAdminMcpConnectPageData["selectedMember"],
  now: number,
) {
  if (row.revoked_at || Date.parse(row.expires_at ?? "") <= now) return false;
  if (!MCP_CLIENT_TOOL_IDS.includes(row.tool_id as (typeof MCP_CLIENT_TOOL_IDS)[number])) return false;
  const scopes = Array.isArray(row.capability_scopes_json) ? row.capability_scopes_json : [];
  const hasOutputScope = scopes.some((scope) => typeof scope === "string" && MCP_OUTPUT_CAPABILITY_SCOPES.includes(scope as (typeof MCP_OUTPUT_CAPABILITY_SCOPES)[number]));
  if (!hasOutputScope) return false;
  const resourceFilters = readRecord(row.resource_filters_json);
  const filterTenantId = typeof resourceFilters.tenantId === "string" ? resourceFilters.tenantId : null;
  const runtimeScopeId = typeof resourceFilters.runtimeScopeId === "string" ? resourceFilters.runtimeScopeId : null;
  if (!runtimeScopeId || (filterTenantId !== selectedTenant.tenantId && filterTenantId !== selectedTenant.tenantSlug)) return false;
  return selectedMember ? resourceFiltersIncludeMember(resourceFilters, selectedMember) : true;
}

function parseMcpManagedObjectMemberOption(value: unknown): SuperAdminMcpConnectPageData["selectedMember"] {
  const record = readRecord(value);
  const managedObjectId = readString(record.managed_object_id);
  const memberId = readString(record.member_id);
  if (!managedObjectId || !memberId) return null;
  const canonicalFields = readRecord(record.canonical_fields_json);
  const derivedFields = readRecord(record.derived_fields_json);
  const founderName = readFirstString(
    canonicalFields.founder_name,
    canonicalFields.name,
    readRecord(canonicalFields.subject).name,
    derivedFields.founder_name,
  );
  const companyName = readFirstString(
    canonicalFields.company_name,
    canonicalFields.company,
    canonicalFields.startup_name,
    readRecord(canonicalFields.company).name,
  );
  const label = founderName ?? companyName ?? memberId;
  return {
    commandSlug: slugForMcpCommand(label || memberId),
    companyName,
    currentState: readString(record.current_state),
    label,
    managedObjectId,
    memberId,
    objectClass: readString(record.object_class),
  };
}

function resourceFiltersIncludeMember(
  resourceFilters: Record<string, unknown>,
  selectedMember: NonNullable<SuperAdminMcpConnectPageData["selectedMember"]>,
) {
  const scopeKind = readString(resourceFilters.scopeKind);
  const scopeId = readString(resourceFilters.scopeId);
  return readString(resourceFilters.memberId) === selectedMember.memberId
    || readString(resourceFilters.managedObjectId) === selectedMember.managedObjectId
    || readString(resourceFilters.objectId) === selectedMember.managedObjectId
    || (scopeKind === "member" && (scopeId === selectedMember.memberId || scopeId === selectedMember.managedObjectId));
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readFirstString(...values: unknown[]) {
  for (const value of values) {
    const stringValue = readString(value);
    if (stringValue) return stringValue;
  }
  return null;
}

function readSingle(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0]?.trim() || null;
  return value?.trim() || null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function slugForMcpCommand(value: string) {
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return slug || "member";
}

function shellQuote(value: string) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}
