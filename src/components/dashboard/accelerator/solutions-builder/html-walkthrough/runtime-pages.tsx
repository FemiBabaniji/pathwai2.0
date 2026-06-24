import type { ReactNode } from "react";

import {
  AppShell,
  Button,
  DocumentListRow,
  Icon,
  LineChart,
  Scope,
  StepFrame,
  TaskListRow,
  Topbar,
  UserChip,
  WIcon,
} from "./primitives";

const runActivities: Array<{
  description: string;
  label: string;
  state?: "active" | "done" | "pending";
  time: string;
}> = [
  {
    description: "Loaded release v1 · hash sha256:a47c…ef21",
    label: "load_solution_release",
    state: "done",
    time: "+0.4s",
  },
  {
    description: "2 connectors validated · Airtable, portal upload",
    label: "validate_connector_bindings",
    state: "done",
    time: "+2.1s",
  },
  {
    description: "release_graph node id rgn_88a · 14 edges",
    label: "bind_release_graph",
    state: "done",
    time: "+4.6s",
  },
  {
    description: "portal_instance pi_cedar_001 created",
    label: "instantiate_portal_solution",
    state: "done",
    time: "+7.2s",
  },
  {
    description: "Hydrating projection.outbox · 142 of 318 records",
    label: "materialize_initial_projections",
    state: "active",
    time: "+11s",
  },
  {
    description: "Pending — waits for projections",
    label: "create_initial_requests",
    state: "pending",
    time: "—",
  },
  {
    description: "Pending",
    label: "write_solution_run_event",
    state: "pending",
    time: "—",
  },
  {
    description: "Pending — initial baseline for all 6 contracts",
    label: "write_metric_snapshot",
    state: "pending",
    time: "—",
  },
];

const tenantTasks = [
  ["Review onboarding packet", "Today", false],
  ["Confirm Q3 statement", "Fri", false],
  ["Sign IRA rollover", "Done", true],
] as const;

const tenantDocuments = [
  ["Q3 statement.pdf", "2d ago"],
  ["Onboarding packet.pdf", "5d ago"],
  ["Engagement letter.pdf", "2w ago"],
] as const;

export function TemporalRunScreen() {
  return (
    <StepFrame url="internal.accelerator/solution-runs/run_2k9x">
      <AppShell>
        <Topbar
          actions={
            <>
              <Button>
                <Icon name="player-stop" />
                Cancel
              </Button>
              <Button>
                <Icon name="refresh" />
                Replay
              </Button>
            </>
          }
          context="Runs"
          now="run_2k9x"
          scope={<Scope icon="shield-lock">Superadmin</Scope>}
        />

        <div className="run-state">
          <div className="spinner" />
          <div className="info">
            <div className="title">Instantiating Cedar Trust member portfolio</div>
            <div className="sub">workflow.solution_instantiation · started 18s ago · 4 of 8 activities complete</div>
          </div>
          <span className="run-id">run_2k9x · v1</span>
        </div>

        <div className="activity-list">
          {runActivities.map((activity) => (
            <ActivityRow key={activity.label} {...activity} />
          ))}
        </div>
      </AppShell>
    </StepFrame>
  );
}

export function TenantRuntimeScreen() {
  return (
    <StepFrame url="cedar-trust.accelerator.app/portal/member">
      <div className="tenant-shell">
        <Topbar
          actions={<UserChip email="Sarah Rivera" initials="SR" member />}
          now="My portfolio"
          scope={
            <Scope icon="building" tenant>
              Cedar Trust
            </Scope>
          }
        />

        <div className="tenant-content">
          <div className="tenant-greeting">
            <h1>Good morning, Sarah</h1>
            <p>Here&apos;s what&apos;s happening with your portfolio</p>
          </div>

          <div className="tenant-grid">
            <TenantStat icon="send" label="Open requests" tone="purple" value="3" />
            <TenantStat
              icon="wallet"
              label="Balance"
              tone="coral"
              value={
                <>
                  $284<span className="unit">k</span>
                </>
              }
            />
            <TenantChart />
            <TenantListWidget icon="list-check" subtitle="3 active" title="My tasks" tone="purple">
              {tenantTasks.map(([label, when, done]) => (
                <TaskListRow done={done} key={label} label={label} when={when} />
              ))}
            </TenantListWidget>
            <TenantListWidget icon="file-description" subtitle="Updated this week" title="Recent documents" tone="coral">
              {tenantDocuments.map(([document, when]) => (
                <DocumentListRow iconSize={13} key={document} name={document} when={when} />
              ))}
            </TenantListWidget>
          </div>
        </div>
      </div>
    </StepFrame>
  );
}

function ActivityRow({
  description,
  label,
  state = "done",
  time,
}: {
  description: string;
  label: string;
  state?: "active" | "done" | "pending";
  time: string;
}) {
  return (
    <div className={`activity-row${state === "pending" ? " pending" : ""}`}>
      <div className={`step-icon ${state}`}>{state === "active" ? null : <Icon name={state === "done" ? "check" : "clock"} />}</div>
      <div className="body">
        <div className="label">{label}</div>
        <div className="desc">{description}</div>
      </div>
      <span className="time">{time}</span>
    </div>
  );
}

function TenantStat({
  icon,
  label,
  tone,
  value,
}: {
  icon: string;
  label: string;
  tone: "coral" | "purple";
  value: ReactNode;
}) {
  return (
    <div className="tenant-w span-1">
      <WIcon icon={icon} tone={tone} />
      <div className="w-body" style={{ marginTop: 14 }}>
        <div className="w-value">{value}</div>
        <div className="w-label">{label}</div>
      </div>
    </div>
  );
}

function TenantChart() {
  return (
    <div className="tenant-w span-2">
      <TenantWidgetHeader icon="chart-line" subtitle="Last 7 days" title="Request throughput" tone="blue" />
      <div style={{ alignItems: "flex-end", display: "flex", flex: 1 }}>
        <LineChart
          height={60}
          polygonPoints="0,48 35,40 70,44 105,28 140,34 175,18 210,22 245,8 280,14 280,60 0,60"
          polylinePoints="0,48 35,40 70,44 105,28 140,34 175,18 210,22 245,8 280,14"
          viewBox="0 0 280 60"
        />
      </div>
    </div>
  );
}

function TenantListWidget({
  children,
  icon,
  subtitle,
  title,
  tone,
}: {
  children: ReactNode;
  icon: string;
  subtitle: string;
  title: string;
  tone: "coral" | "purple";
}) {
  return (
    <div className="tenant-w span-2">
      <TenantWidgetHeader icon={icon} subtitle={subtitle} title={title} tone={tone} />
      <div className="w-list">{children}</div>
    </div>
  );
}

function TenantWidgetHeader({
  icon,
  subtitle,
  title,
  tone,
}: {
  icon: string;
  subtitle: string;
  title: string;
  tone: "blue" | "coral" | "purple";
}) {
  return (
    <div className="w-header">
      <WIcon icon={icon} tone={tone} />
      <div>
        <div className="w-title">{title}</div>
        <div className="w-sub">{subtitle}</div>
      </div>
    </div>
  );
}
