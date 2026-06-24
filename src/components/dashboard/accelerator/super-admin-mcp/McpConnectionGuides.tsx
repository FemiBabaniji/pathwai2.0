"use client";

import { useState } from "react";
import { Check, CheckCircle2, ChevronDown, Copy, Terminal } from "lucide-react";
import { ConnectorBrandLogo, type ConnectorBrandLogoSpec } from "@/components/dashboard/accelerator/super-admin-mcp/ConnectorBrandLogo";
import { mcpClassNames, mcpCx, mcpStatusLabel, mcpStatusTone, type McpStatus } from "@/components/dashboard/accelerator/super-admin-mcp/SuperAdminMcpTokens";
import type { SuperAdminMcpConnectPageData } from "@/components/dashboard/accelerator/super-admin-mcp/SuperAdminMcpConnectPage";
import { AcceleratorWorkspaceStatusPill } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { CLAUDE_ICON } from "@/lib/brand-icons";

export function McpConnectionGuides({
  data,
  localStatus,
  remoteStatus,
}: {
  data: SuperAdminMcpConnectPageData;
  localStatus: McpStatus;
  remoteStatus: McpStatus;
}) {
  const remoteUrl = data.remoteMcpUrl ?? "https://mcp.yourdomain.com/mcp";
  const guides = buildConnectGuides({ data, localStatus, remoteStatus, remoteUrl });

  return (
    <section className={mcpClassNames.section}>
      <div className={mcpClassNames.sectionBar}>
        <h2 className="coarray-type-caption coarray-ws-text-faint">Connect</h2>
        <span className="coarray-type-caption min-w-0 max-w-full truncate coarray-ws-text-faint">{data.serverName} / {data.selectedTenant.tenantSlug}</span>
      </div>
      <div className={mcpClassNames.endpointGrid}>
        <EndpointCard
          code={data.localCommand}
          label="Local endpoint"
          meta={data.selectedMember ? `stdio / ${data.selectedMember.memberId}` : "stdio"}
          status={localStatus}
          value={data.localCommandLabel}
        />
        <EndpointCard
          code={remoteUrl}
          label="Remote endpoint"
          meta={data.remoteMcpUrl ? "https" : "not published"}
          status={remoteStatus}
          value={data.remoteMcpUrl ?? "Set ACCELERATOR_MCP_PUBLIC_URL"}
        />
      </div>
      <div className={mcpClassNames.panel}>
        <div className={mcpCx("hidden gap-6 border-b coarray-ws-border coarray-ws-bg-raised px-5 py-3 coarray-type-caption coarray-ws-text-faint sm:grid sm:grid-cols-[minmax(260px,1fr)_minmax(180px,0.5fr)_minmax(120px,auto)_24px]")}>
          <span>Client</span>
          <span>Transport</span>
          <span>State</span>
          <span />
        </div>
        {guides.map((guide) => (
          <ConnectGuideRow guide={guide} key={guide.title} />
        ))}
      </div>
    </section>
  );
}

function buildConnectGuides(args: {
  data: SuperAdminMcpConnectPageData;
  localStatus: McpStatus;
  remoteStatus: McpStatus;
  remoteUrl: string;
}) {
  return [
    localClaudeCodeGuide(args.data, args.localStatus),
    localClaudeDesktopGuide(args.data, args.localStatus),
    codexGuide(args.data, args.remoteStatus, args.remoteUrl),
    chatGptGuide(args.data, args.remoteStatus),
  ] satisfies readonly ConnectGuide[];
}

function localClaudeCodeGuide(data: SuperAdminMcpConnectPageData, status: McpStatus): ConnectGuide {
  return {
    body: data.selectedMember
      ? `Run the command, then run /mcp and look for ${data.selectedMember.label}'s scoped output-bus server.`
      : "Run the command, then run /mcp and look for accelerator-output-bus.",
    code: data.claudeCodeCommand,
    codeLabel: "Claude Code command",
    defaultOpen: true,
    logo: { glyph: CLAUDE_ICON, tone: "claude" },
    status,
    subtitle: "Fastest local setup",
    title: "Claude Code",
  };
}

function localClaudeDesktopGuide(data: SuperAdminMcpConnectPageData, status: McpStatus): ConnectGuide {
  return {
    body: data.selectedMember
      ? "Paste this into Settings > Developer > Edit Config, restart Claude Desktop, then confirm the member-scoped server appears."
      : "Paste this into Settings > Developer > Edit Config, restart Claude Desktop, then check /mcp.",
    code: data.claudeDesktopConfig,
    codeLabel: "Claude Desktop config",
    logo: { glyph: CLAUDE_ICON, tone: "claude" },
    status,
    subtitle: "Local desktop app",
    title: "Claude Desktop",
  };
}

function codexGuide(data: SuperAdminMcpConnectPageData, status: McpStatus, remoteUrl: string): ConnectGuide {
  return {
    body: data.remoteMcpUrl
      ? "Add a custom MCP server in Settings > MCP Servers using Streamable HTTP; remote calls still need tenant and member-scoped grants."
      : "Publish ACCELERATOR_MCP_PUBLIC_URL first, then add this as a Streamable HTTP server.",
    code: JSON.stringify({ name: "coarray-output-bus", type: "streamable_http", url: remoteUrl }, null, 2),
    codeLabel: "Codex MCP server",
    logo: { kind: "chatgpt", tone: "api" },
    status,
    subtitle: "Streamable HTTP",
    title: "Codex",
  };
}

function chatGptGuide(data: SuperAdminMcpConnectPageData, status: McpStatus): ConnectGuide {
  return {
    body: data.remoteMcpUrl
      ? "Use this MCP tool config when calling the Responses API; authenticate first, then pass short-lived member-scoped grants."
      : "ChatGPT and API clients need a public HTTPS MCP URL before this can go live.",
    code: data.responsesApiToolConfig,
    codeLabel: "Responses API MCP tool",
    logo: { kind: "chatgpt", tone: "gpt" },
    status,
    subtitle: "Remote connector",
    title: "ChatGPT / OpenAI API",
  };
}

type ConnectGuide = {
  body: string;
  code: string;
  codeLabel: string;
  defaultOpen?: boolean;
  logo: ConnectorBrandLogoSpec;
  status: McpStatus;
  subtitle: string;
  title: string;
};

function EndpointCard({
  code,
  label,
  meta,
  status,
  value,
}: {
  code: string;
  label: string;
  meta: string;
  status: McpStatus;
  value: string;
}) {
  return (
    <div className={mcpClassNames.endpointRow}>
      <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <div className="coarray-type-caption coarray-ws-text-faint">{label}</div>
          <div className="coarray-type-mono mt-1 truncate coarray-ws-text-ink">{value}</div>
        </div>
        <StatusPill status={status} />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-3 border-t coarray-ws-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="coarray-type-note inline-flex min-w-0 items-center gap-2 truncate coarray-ws-text-muted">
          <Terminal size={13} />
          {meta}
        </span>
        <CopyButton value={code} />
      </div>
    </div>
  );
}

function ConnectGuideRow({ guide }: { guide: ConnectGuide }) {
  return (
    <details className="group border-b coarray-ws-border last:border-b-0" open={guide.defaultOpen}>
      <summary className={mcpClassNames.detailSummary}>
        <span className="flex min-w-0 items-center gap-3">
          <ConnectorBrandLogo logo={guide.logo} />
          <span className="min-w-0">
            <span className={mcpClassNames.detailTitle}>{guide.title}</span>
            <span className="coarray-type-note block truncate coarray-ws-text-muted">{guide.subtitle}</span>
          </span>
        </span>
        <span className="coarray-type-note hidden truncate coarray-ws-text-muted sm:block">{guide.codeLabel}</span>
        <StatusPill status={guide.status} />
        <ChevronDown className="shrink-0 coarray-ws-text-faint transition group-open:rotate-180" size={15} />
      </summary>
      <div className={mcpClassNames.detailContent}>
        <p className={mcpClassNames.bodyText}>{guide.body}</p>
        <CopyableCode label={guide.codeLabel} value={guide.code} />
        <div className="coarray-type-note inline-flex items-center gap-2 coarray-ws-text-muted">
          <CheckCircle2 className="coarray-ws-text-success" size={14} />
          Verify by listing MCP servers and confirming the four governed output-bus tools appear.
        </div>
      </div>
    </details>
  );
}

function CopyableCode({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="coarray-type-caption coarray-ws-text-faint">{label}</span>
        <CopyButton value={value} />
      </div>
      <pre className={mcpClassNames.codeBlock}>
        <code>{value}</code>
      </pre>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button
      className={mcpClassNames.copyButton}
      onClick={copy}
      type="button"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function StatusPill({ status }: { status: McpStatus }) {
  return (
    <AcceleratorWorkspaceStatusPill className="justify-self-start" size="table" tone={mcpStatusTone(status)}>
      {mcpStatusLabel(status)}
    </AcceleratorWorkspaceStatusPill>
  );
}
