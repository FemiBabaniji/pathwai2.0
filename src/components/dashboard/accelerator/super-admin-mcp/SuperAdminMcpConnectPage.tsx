"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, Shield } from "lucide-react";
import { McpConnectionGuides } from "@/components/dashboard/accelerator/super-admin-mcp/McpConnectionGuides";
import { mcpClassNames, mcpCx, mcpStatusLabel, mcpStatusTone, type McpStatus } from "@/components/dashboard/accelerator/super-admin-mcp/SuperAdminMcpTokens";
import {
  AcceleratorWorkspaceDashboardShell,
  AcceleratorWorkspaceMobileNavigationButton,
  AcceleratorWorkspaceStatusPill,
  AcceleratorWorkspaceTopbar,
  AcceleratorWorkspaceUserChip,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { SolutionsDashboardSidebar } from "@/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboardSidebar";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type SuperAdminMcpConnectPageData = {
  activeGrantCount: number | null;
  claudeCodeCommand: string;
  claudeDesktopConfig: string;
  docs: readonly { href: string; label: string }[];
  durableStoreConfigured: boolean;
  env: readonly { configured: boolean; key: string; purpose: string }[];
  localCommand: string;
  localCommandLabel: string;
  memberOptions: readonly SuperAdminMcpMemberOption[];
  platformAdminEmail: string;
  platformAdminInitials: string;
  remoteMcpUrl: string | null;
  resources: readonly string[];
  responsesApiToolConfig: string;
  selectedMember: SuperAdminMcpMemberOption | null;
  selectedTenant: AcceleratorSolutionsTenantOption;
  serverName: string;
  serverVersion: string;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
  tools: readonly string[];
};

export type SuperAdminMcpMemberOption = {
  commandSlug: string;
  companyName: string | null;
  currentState: string | null;
  label: string;
  managedObjectId: string;
  memberId: string;
  objectClass: string | null;
};

export function SuperAdminMcpConnectPage({ data }: { data: SuperAdminMcpConnectPageData }) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  function selectTenant(tenantSlug: string) {
    router.push(`/admin/accelerator/mcp?${new URLSearchParams({ tenantSlug }).toString()}`);
  }

  function selectMember(managedObjectId: string) {
    router.push(`/admin/accelerator/mcp?${new URLSearchParams({
      managedObjectId,
      tenantSlug: data.selectedTenant.tenantSlug,
    }).toString()}`);
  }

  return (
    <AcceleratorWorkspaceDashboardShell
      mobileSidebar={<SolutionsDashboardSidebar activeItemId="connectors" presentation="drawer" tenantSlug={data.selectedTenant.tenantSlug} />}
      mobileSidebarOpen={mobileSidebarOpen}
      onMobileSidebarClose={() => setMobileSidebarOpen(false)}
      sidebar={<SolutionsDashboardSidebar activeItemId="connectors" tenantSlug={data.selectedTenant.tenantSlug} />}
      topbar={(
        <AcceleratorWorkspaceTopbar
          actions={<AcceleratorWorkspaceUserChip initials={data.platformAdminInitials} label={data.platformAdminEmail} />}
          context={["Accelerator"]}
          current="Connectors"
          leading={<AcceleratorWorkspaceMobileNavigationButton onClick={() => setMobileSidebarOpen(true)} />}
          scopeIcon={<Shield size={14} />}
          scopeLabel="Superadmin"
        />
      )}
    >
      <McpOverview data={data} onMemberChange={selectMember} onTenantChange={selectTenant} />
    </AcceleratorWorkspaceDashboardShell>
  );
}

function McpOverview({
  data,
  onMemberChange,
  onTenantChange,
}: {
  data: SuperAdminMcpConnectPageData;
  onMemberChange: (managedObjectId: string) => void;
  onTenantChange: (tenantSlug: string) => void;
}) {
  const authConfigured = data.env.some((entry) => entry.key === "ACCELERATOR_MCP_SCOPE_AUTH_SECRET" && entry.configured);
  const grantsReady = data.activeGrantCount != null && data.activeGrantCount > 0;
  const memberReady = Boolean(data.selectedMember);
  const localStatus: McpStatus = authConfigured && data.durableStoreConfigured && grantsReady && memberReady ? "live" : "blocked";
  const remoteStatus: McpStatus = data.remoteMcpUrl ? localStatus : "off";
  const grantStatus: McpStatus = data.activeGrantCount == null ? "off" : data.activeGrantCount > 0 ? "live" : "blocked";

  return (
    <div className={mcpClassNames.page}>
      <div className={mcpClassNames.pageGrid}>
        <Header data={data} onMemberChange={onMemberChange} onTenantChange={onTenantChange} />
        <McpConnectionGuides
          data={data}
          localStatus={localStatus}
          remoteStatus={remoteStatus}
        />
        <ActivityStream
          authConfigured={authConfigured}
          grantStatus={grantStatus}
          grants={data.activeGrantCount}
          memberReady={memberReady}
          remoteStatus={remoteStatus}
          storeReady={data.durableStoreConfigured}
        />
        <Drilldowns data={data} />
      </div>
    </div>
  );
}

function Header({
  data,
  onMemberChange,
  onTenantChange,
}: {
  data: SuperAdminMcpConnectPageData;
  onMemberChange: (managedObjectId: string) => void;
  onTenantChange: (tenantSlug: string) => void;
}) {
  return (
    <header className={mcpClassNames.header}>
      <div>
        <div className={mcpClassNames.headerMeta}>
          <strong className="font-medium coarray-ws-text-ink">{data.selectedTenant.tenantSlug}</strong>
          <span className="mx-2 coarray-ws-text-faint">/</span>
          MCP
        </div>
        <h1 className={mcpClassNames.title}>Connectors</h1>
        <p className="coarray-type-body mt-3 max-w-[760px]">
          Tenant-scoped MCP connectors for local assistants, desktop clients, and remote AI surfaces. Every endpoint is bound to grants, runtime checks, and an auditable output bus.
        </p>
      </div>
      <TenantSelect
        onChange={onTenantChange}
        selectedTenant={data.selectedTenant}
        tenantOptions={data.tenantOptions}
      />
      <MemberSelect
        memberOptions={data.memberOptions}
        onChange={onMemberChange}
        selectedMember={data.selectedMember}
      />
    </header>
  );
}

function TenantSelect({
  onChange,
  selectedTenant,
  tenantOptions,
}: {
  onChange: (tenantSlug: string) => void;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  return (
    <label className={mcpClassNames.field}>
      <span className={mcpClassNames.caption}>Tenant</span>
      <span className="relative">
        <select
          className={mcpClassNames.select}
          onChange={(event) => onChange(event.target.value)}
          value={selectedTenant.tenantSlug}
        >
          {tenantOptions.map((tenant) => (
            <option key={tenant.tenantSlug} value={tenant.tenantSlug}>
              {tenant.tenantName}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 coarray-ws-text-faint" size={14} />
      </span>
    </label>
  );
}

function MemberSelect({
  memberOptions,
  onChange,
  selectedMember,
}: {
  memberOptions: readonly SuperAdminMcpMemberOption[];
  onChange: (managedObjectId: string) => void;
  selectedMember: SuperAdminMcpMemberOption | null;
}) {
  return (
    <label className={mcpClassNames.field}>
      <span className={mcpClassNames.caption}>Member</span>
      <span className="relative">
        <select
          className={mcpClassNames.select}
          disabled={memberOptions.length === 0}
          onChange={(event) => onChange(event.target.value)}
          value={selectedMember?.managedObjectId ?? ""}
        >
          {memberOptions.length === 0 ? (
            <option value="">No managed members</option>
          ) : memberOptions.map((member) => (
            <option key={member.managedObjectId} value={member.managedObjectId}>
              {member.companyName ? `${member.label} / ${member.companyName}` : member.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 coarray-ws-text-faint" size={14} />
      </span>
    </label>
  );
}

function ActivityStream({
  authConfigured,
  grants,
  grantStatus,
  memberReady,
  remoteStatus,
  storeReady,
}: {
  authConfigured: boolean;
  grants: number | null;
  grantStatus: McpStatus;
  memberReady: boolean;
  remoteStatus: McpStatus;
  storeReady: boolean;
}) {
  const rows = [
    { label: "Output bus process", meta: authConfigured ? "auth secret present" : "missing signing secret", status: authConfigured ? "live" as const : "blocked" as const, time: "boot" },
    { label: "Durable output store", meta: storeReady ? "service-role boundary configured" : "Supabase env missing", status: storeReady ? "live" as const : "blocked" as const, time: "boot" },
    { label: "Managed member scope", meta: memberReady ? "tenant member selected" : "select a managed member", status: memberReady ? "live" as const : "blocked" as const, time: "member" },
    { label: "Member capability grants", meta: grants == null ? "grant table not queried" : `${grants} active member grant${grants === 1 ? "" : "s"}`, status: grantStatus, time: "scope" },
    { label: "Remote connector URL", meta: remoteStatus === "live" ? "ready for cloud clients" : "local clients only", status: remoteStatus, time: "remote" },
  ];
  return (
    <section className={mcpClassNames.section}>
      <SectionHeader meta={`${rows.length} checks`} title="Runtime checks" />
      <div className={mcpClassNames.panel}>
        <div className={mcpClassNames.tableScroller}>
          <div className={mcpCx(mcpClassNames.rowHeader, "sm:grid-cols-[minmax(220px,0.8fr)_minmax(360px,1.4fr)_minmax(120px,auto)_minmax(84px,0.3fr)]")}>
            <span>Check</span>
            <span>Evidence</span>
            <span>State</span>
            <span>Scope</span>
          </div>
          {rows.map((row) => (
            <div className={mcpCx(mcpClassNames.rowShell, "sm:grid-cols-[minmax(220px,0.8fr)_minmax(360px,1.4fr)_minmax(120px,auto)_minmax(84px,0.3fr)]")} key={row.label}>
              <div className="min-w-0">
                <span className="coarray-type-control font-medium coarray-ws-text-ink">{row.label}</span>
              </div>
              <span className="coarray-type-note truncate coarray-ws-text-muted">{row.meta}</span>
              <StatusPill status={row.status} />
              <span className="coarray-type-mono coarray-ws-text-faint">{row.time}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Drilldowns({ data }: { data: SuperAdminMcpConnectPageData }) {
  return (
    <section className={mcpClassNames.section}>
      <SectionHeader meta="audit material" title="Setup drilldown" />
      <div className={mcpClassNames.panel}>
        <Drilldown title="Authorization" summary="Grant-bound signed scope envelope">
          <CodeBlock label="Tool call shape" value={buildToolAuthorizationExample(data)} />
        </Drilldown>
        <Drilldown title="Tools and resources" summary={`${data.tools.length} tools / ${data.resources.length} resource`}>
          <ChipList items={[...data.tools, ...data.resources]} />
        </Drilldown>
        <Drilldown title="References" summary="Provider setup docs">
          <ul className="grid gap-2">
            {data.docs.map((doc) => (
              <li key={doc.href}>
                <a className="coarray-type-note inline-flex items-center gap-2 coarray-ws-text-info underline coarray-ws-link-underline underline-offset-2 transition" href={doc.href} rel="noreferrer" target="_blank">
                  <ExternalLink size={13} />
                  {doc.label}
                </a>
              </li>
            ))}
          </ul>
        </Drilldown>
      </div>
    </section>
  );
}

function Drilldown({
  children,
  summary,
  title,
}: {
  children: ReactNode;
  summary: string;
  title: string;
}) {
  return (
    <details className="group border-b coarray-ws-border last:border-b-0">
      <summary className={mcpCx(mcpClassNames.detailSummary, "sm:grid-cols-[minmax(280px,1fr)_minmax(360px,1.2fr)_24px]")}>
        <span className="min-w-0">
          <span className={mcpClassNames.detailTitle}>{title}</span>
          <span className="coarray-type-note mt-1 block truncate coarray-ws-text-muted">{summary}</span>
        </span>
        <span className="hidden coarray-type-note coarray-ws-text-muted sm:block">Open the row to inspect setup material</span>
        <ChevronDown className="shrink-0 coarray-ws-text-faint transition group-open:rotate-180" size={15} />
      </summary>
      <div className={mcpClassNames.detailContent}>{children}</div>
    </details>
  );
}

function SectionHeader({ meta, title }: { meta?: string; title: string }) {
  return (
    <div className={mcpClassNames.sectionBar}>
      <h2 className="coarray-type-caption coarray-ws-text-faint">{title}</h2>
      {meta ? <span className="coarray-type-caption coarray-ws-text-faint">{meta}</span> : null}
    </div>
  );
}

function StatusPill({ status }: { status: McpStatus }) {
  return (
    <AcceleratorWorkspaceStatusPill className="justify-self-start" size="table" tone={mcpStatusTone(status)}>
      {mcpStatusLabel(status)}
    </AcceleratorWorkspaceStatusPill>
  );
}

function ChipList({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li className="truncate rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-3 py-2 coarray-type-mono coarray-ws-text-muted" key={item}>{item}</li>
      ))}
    </ul>
  );
}

function CodeBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-2">
      <div className="coarray-type-caption coarray-ws-text-faint">{label}</div>
      <pre className={mcpClassNames.codeBlock}>
        <code>{value}</code>
      </pre>
    </div>
  );
}

function buildToolAuthorizationExample(data: SuperAdminMcpConnectPageData) {
  return JSON.stringify({
    authorization: {
      actorId: "operator-or-service",
      authorizationId: "short-lived-request-id",
      grantId: "durable-capability-grant-id",
      toolId: "claude",
      toolName: "read_citation_packet",
      subjectUserId: "user-id",
      tenantId: data.selectedTenant.tenantSlug,
      portalId: "portal-id-or-null",
      dataPlaneId: "accelerator",
      runtimeScopeId: "runtime-scope-id",
      memberId: data.selectedMember?.memberId ?? "member-id",
      managedObjectId: data.selectedMember?.managedObjectId ?? "managed-object-id",
      outputRouteId: null,
      receiptId: "output-receipt-id",
      issuedAt: "2026-05-21T00:00:00.000Z",
      expiresAt: "2026-05-21T00:10:00.000Z",
      signature: "hmac-sha256-signature",
    },
    receiptId: "output-receipt-id",
  }, null, 2);
}
