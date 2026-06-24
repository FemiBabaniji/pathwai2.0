import type { CSSProperties } from "react";

import {
  AppShell,
  Button,
  Icon,
  Pill,
  Scope,
  StepFrame,
  Tag,
  Topbar,
  UserChip,
  WidgetIcon,
} from "./primitives";

type SolutionRow = {
  freshness: string;
  icon: string;
  iconTone?: "blue" | "green" | "purple";
  release: string;
  secondary: string;
  status: "degraded" | "installed" | "published" | "running";
  statusLabel: string;
  tenant: string;
  tenantColor: string;
  tenantInitials: string;
  title: string;
  updated: string;
};

const initialRows: SolutionRow[] = [
  {
    freshness: "4m",
    icon: "user-circle",
    iconTone: "purple",
    release: "v12",
    secondary: "sol_mbr_portfolio_v3",
    status: "published",
    statusLabel: "Published",
    tenant: "Northwind LLC",
    tenantColor: "#534AB7",
    tenantInitials: "NL",
    title: "Member portfolio",
    updated: "2h ago",
  },
  {
    freshness: "—",
    icon: "briefcase",
    iconTone: "blue",
    release: "v8",
    secondary: "sol_client_room_v2",
    status: "running",
    statusLabel: "Instantiating",
    tenant: "Brightwater Advisors",
    tenantColor: "#185FA5",
    tenantInitials: "BW",
    title: "Client engagement room",
    updated: "12s ago",
  },
  {
    freshness: "2m",
    icon: "chart-pie",
    iconTone: "green",
    release: "v7",
    secondary: "sol_pf_overview_v7",
    status: "published",
    statusLabel: "Published",
    tenant: "Apex Capital",
    tenantColor: "#3B6D11",
    tenantInitials: "AC",
    title: "Portfolio overview",
    updated: "1d ago",
  },
  {
    freshness: "3h",
    icon: "folder",
    release: "v4",
    secondary: "sol_doc_room_v1",
    status: "degraded",
    statusLabel: "Degraded",
    tenant: "Halsten Wealth",
    tenantColor: "#888780",
    tenantInitials: "HW",
    title: "Document room",
    updated: "6h ago",
  },
];

const installedRows: SolutionRow[] = [
  {
    freshness: "1m",
    icon: "user-circle",
    iconTone: "purple",
    release: "v1",
    secondary: "sol_cedar_v1",
    status: "installed",
    statusLabel: "Installed",
    tenant: "Cedar Trust",
    tenantColor: "#D85A30",
    tenantInitials: "CT",
    title: "Cedar Trust member portfolio",
    updated: "28s ago · system",
  },
  initialRows[0],
  initialRows[2],
];

export function SolutionsIndexScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions">
      <AppShell>
        <SolutionsTopbar />
        <div className="main">
          <SolutionsSidebar />
          <main className="content">
            <SolutionsPageHeader />
            <SolutionsFilterBar />
            <SolutionsTable rows={initialRows} />
          </main>
        </div>
      </AppShell>
    </StepFrame>
  );
}

export function InstalledSolutionScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions">
      <AppShell>
        <SolutionsTopbar />
        <div className="install-banner">
          <div className="icon">
            <Icon name="check" />
          </div>
          <div className="info">
            <div className="title">Cedar Trust member portfolio is live</div>
            <div className="sub">Installed v1 · pi_cedar_001 · 8 of 8 activities complete · 28s total</div>
          </div>
          <div className="url-pill">
            <Icon name="link" />
            <span>cedar-trust.accelerator.app/portal/member</span>
            <span className="copy">
              <Icon name="copy" />
            </span>
          </div>
        </div>
        <SolutionsTable highlightFirst rows={installedRows} style={{ marginTop: 12 }} />
      </AppShell>
    </StepFrame>
  );
}

function SolutionsTopbar() {
  return (
    <Topbar
      actions={<UserChip email="dilan@anthropic-internal" initials="DV" />}
      context="Accelerator"
      now="Solutions"
      scope={<Scope icon="shield-lock">Superadmin</Scope>}
    />
  );
}

function SolutionsSidebar() {
  return (
    <aside className="sidebar">
      <NavGroup
        label="Build"
        items={[
          ["stack-2", "Solutions", "14", true],
          ["rocket", "Releases", "42"],
          ["player-play", "Runs", "3"],
        ]}
      />
      <NavGroup
        label="Resources"
        items={[
          ["building", "Tenants"],
          ["plug-connected", "Connectors"],
          ["database", "Primitives"],
        ]}
      />
      <NavGroup
        label="Observe"
        items={[
          ["activity", "Temporal"],
          ["chart-dots", "Metrics"],
          ["history", "Lineage"],
        ]}
      />
    </aside>
  );
}

function NavGroup({
  items,
  label,
}: {
  items: Array<[string, string, string?, boolean?]>;
  label: string;
}) {
  return (
    <div className="nav-group">
      <div className="nav-label">{label}</div>
      {items.map(([icon, text, count, active]) => (
        <div className={`nav-item${active ? " active" : ""}`} key={text}>
          <Icon name={icon} />
          <span>{text}</span>
          {count ? <span className="count">{count}</span> : null}
        </div>
      ))}
    </div>
  );
}

function SolutionsPageHeader() {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">Solutions</h1>
        <p className="page-subtitle">Templates, tenant bindings, and instantiation runs</p>
      </div>
      <div className="page-actions">
        <Button>
          <Icon name="upload" />
          Import
        </Button>
        <Button primary style={{ outline: "3px solid var(--blue-bg)", outlineOffset: 2 }}>
          <Icon name="plus" />
          New solution
        </Button>
      </div>
    </div>
  );
}

function SolutionsFilterBar() {
  return (
    <div className="filter-bar">
      <div className="tabs">
        <span className="tab active">
          All <span className="num">14</span>
        </span>
        <span className="tab">
          Drafts <span className="num">3</span>
        </span>
        <span className="tab">
          Published <span className="num">8</span>
        </span>
        <span className="tab">
          Running <span className="num">3</span>
        </span>
      </div>
      <div className="search">
        <Icon name="search" />
        <span className="ph">Search</span>
      </div>
    </div>
  );
}

function SolutionsTable({
  highlightFirst = false,
  rows,
  style,
}: {
  highlightFirst?: boolean;
  rows: SolutionRow[];
  style?: CSSProperties;
}) {
  return (
    <table className="t" style={style}>
      <thead>
        <tr>
          <th style={{ width: "32%" }}>Solution</th>
          <th style={{ width: "20%" }}>Tenant</th>
          <th style={{ width: "12%" }}>Status</th>
          <th style={{ width: "10%" }}>Release</th>
          <th style={{ width: "14%" }}>Last run</th>
          <th style={{ width: "12%" }}>Freshness</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr className={highlightFirst && index === 0 ? "highlight" : undefined} key={`${row.tenant}-${row.title}`}>
            <td>
              <div className="row-cell">
                <WidgetIcon icon={row.icon} tone={row.iconTone} />
                <div className="name-stack">
                  <span className="primary">{row.title}</span>
                  <span className="secondary">{row.secondary}</span>
                </div>
              </div>
            </td>
            <td>
              <div className="tenant-cell">
                <Tag color={row.tenantColor} compact={highlightFirst}>
                  {row.tenantInitials}
                </Tag>
                <span>{row.tenant}</span>
              </div>
            </td>
            <td>
              <Pill className={row.status}>{row.statusLabel}</Pill>
            </td>
            <td className="mono">{row.release}</td>
            <td className="muted">{row.updated}</td>
            <td className="muted" style={row.status === "degraded" ? { color: "var(--amber)" } : undefined}>
              {row.freshness}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
