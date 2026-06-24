import type { CSSProperties, ReactNode } from "react";

import {
  AppShell,
  Button,
  DocumentListRow,
  Field,
  Icon,
  LineChart,
  Pill,
  Scope,
  Section,
  StepFrame,
  Tag,
  TaskListRow,
  Topbar,
  WidgetIcon,
  WIcon,
} from "./primitives";

type Tone = "amber" | "blue" | "coral" | "gray" | "green" | "purple";

const templateOptions: Array<{
  description: string;
  icon: string;
  name: string;
  selected?: boolean;
  tone: Extract<Tone, "blue" | "coral" | "green" | "purple">;
}> = [
  {
    description: "Glanceable balances, tasks, documents",
    icon: "user-circle",
    name: "Member portfolio",
    selected: true,
    tone: "purple",
  },
  {
    description: "Requests, statements, advisor notes",
    icon: "briefcase",
    name: "Client engagement",
    tone: "blue",
  },
  {
    description: "Aggregated positions and performance",
    icon: "chart-pie",
    name: "Portfolio overview",
    tone: "green",
  },
  {
    description: "Start from an empty blueprint",
    icon: "stack-2",
    name: "Blank",
    tone: "coral",
  },
];

const audienceFields = [
  ["Tenant", "Cedar Trust"],
  ["Member class", "Individual investor"],
  ["Portal type", "Member"],
  ["Object class", "portfolio_position", true],
] as const;

const sourceBindings = [
  ["Airtable", "base_CT_positions · positions", "Bound", "published", true],
  ["Portal upload", "Member statement uploads", "Bound", "published", false],
  ["Manual edit", "Advisor notes", "Optional", "draft", false],
] as const;

const portalBlocks: Array<{
  dragging?: boolean;
  icon: string;
  name: string;
  order: number;
  size: string;
  source: string;
  tone?: Tone;
}> = [
  { icon: "send", name: "Open requests", order: 1, size: "S", source: "request.*", tone: "purple" },
  { icon: "wallet", name: "Portfolio balance", order: 2, size: "S", source: "portfolio_position", tone: "coral" },
  {
    dragging: true,
    icon: "chart-line",
    name: "Request throughput · 7d",
    order: 3,
    size: "M",
    source: "projection.outbox",
    tone: "blue",
  },
  { icon: "list-check", name: "Member tasks", order: 4, size: "M", source: "request.assigned", tone: "purple" },
  { icon: "file-description", name: "Recent documents", order: 5, size: "Wide", source: "document.shelf" },
];

const taskRows = [
  ["Review onboarding packet", "Today", false],
  ["Confirm Q3 statement", "Fri", false],
  ["Sign IRA rollover", "Done", true],
] as const;

const documentRows = [
  ["Q3 statement.pdf", "2d"],
  ["Onboarding packet.pdf", "5d"],
] as const;

const metricContracts: Array<{
  icon: string;
  meta: ReactNode;
  name: string;
  operator: "≤" | "≥";
  threshold: string;
  tone: Tone;
}> = [
  {
    icon: "clock",
    meta: (
      <>
        Airtable sync age across <code>base_CT_positions</code>
      </>
    ),
    name: "Source freshness",
    operator: "≤",
    threshold: "15m",
    tone: "green",
  },
  {
    icon: "rotate-clockwise",
    meta: (
      <>
        Lag on <code>projection.outbox</code> from event ingest to render
      </>
    ),
    name: "Projection freshness",
    operator: "≤",
    threshold: "2m",
    tone: "green",
  },
  {
    icon: "file-check",
    meta: "% of active members with current statement on file",
    name: "Document coverage",
    operator: "≥",
    threshold: "95%",
    tone: "amber",
  },
  {
    icon: "send",
    meta: "Dispatched requests completed within SLA",
    name: "Request completion",
    operator: "≥",
    threshold: "90%",
    tone: "green",
  },
	  {
	    icon: "quote",
	    meta: "AI/MCP answers after durable authorization",
	    name: "Authorized citations",
    operator: "≥",
    threshold: "90%",
    tone: "gray",
  },
  {
    icon: "replay",
    meta: "Failed runs requiring manual replay (rolling 7d)",
    name: "Operator replay rate",
    operator: "≤",
    threshold: "5%",
    tone: "gray",
  },
];

const readinessChecks: Array<{ label: string; sub: ReactNode }> = [
  { label: "Required source mappings bound", sub: "2 of 2 connectors configured" },
  { label: "Connector credentials valid", sub: "Airtable token expires in 47d" },
  {
    label: "Object schema matches",
    sub: <code style={{ fontFamily: "ui-monospace", fontSize: 11 }}>portfolio_position</code>,
  },
  { label: "Portal blocks defined", sub: "5 blocks, all bound to sources" },
  { label: "Metric contracts defined", sub: "6 contracts, 4 required for publish" },
];

const diffRows = [
  "solution: cedar_trust_member_portfolio",
  "connector: airtable.base_CT_positions",
  "connector: portal.upload.statements",
  "blueprint: 5 blocks (1S, 1S, 1M, 1M, 1W)",
  "metric: source_freshness ≤15m",
  "metric: projection_freshness ≤2m",
  "metric: document_coverage ≥95%",
  "metric: request_completion ≥90%",
  "metric: authorized_citations ≥90%",
  "metric: operator_replay ≤5%",
];

export function CreateDraftModalScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions · new">
      <div className="modal-overlay">
        <div className="modal">
          <div className="modal-header">
            <div>
              <h3 className="modal-title">New solution</h3>
              <p className="modal-subtitle">Creates a draft. You can publish it later.</p>
            </div>
            <button className="modal-close">
              <Icon name="x" />
            </button>
          </div>

          <div className="modal-body">
            <Field label="Name">
              <input
                className="field-input focused"
                defaultValue="Cedar Trust member portfolio"
                readOnly
                type="text"
              />
            </Field>

            <Field label="Start from template">
              <div className="template-grid">
                {templateOptions.map((template) => (
                  <TemplateCard key={template.name} {...template} />
                ))}
              </div>
            </Field>

            <Field label="Tenant">
              <div className="field-control">
                <Tag color="#D85A30" compact>
                  CT
                </Tag>
                <span className="val">Cedar Trust</span>
                <Icon name="chevron-down" className="chev" />
              </div>
            </Field>

            <SelectField label="Member class" value="Individual investor" />
          </div>

          <div className="modal-footer">
            <Button>Cancel</Button>
            <Button primary>Create draft</Button>
          </div>
        </div>
      </div>
    </StepFrame>
  );
}

export function DesignPortalBlocksScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions/sol_cedar_draft_4f · design">
      <AppShell>
        <BuilderTopbar
          actions={
            <>
              <Button>
                <Icon name="eye" />
                Preview
              </Button>
              <Button primary>Continue → Contracts</Button>
            </>
          }
          status={<Pill className="draft" style={{ marginLeft: 8 }}>Draft</Pill>}
        />

        <div className="builder-split">
          <div className="builder-main">
            <Section label="Audience">
              <div className="field-grid">
                {audienceFields.map(([label, value, mono]) => (
                  <SelectField key={label} label={label} mono={mono} value={value} />
                ))}
              </div>
            </Section>

            <Section label="Data sources">
              <div className="kv-list">
                {sourceBindings.map(([key, value, status, pillClassName, mono]) => (
                  <SourceBindingRow
                    key={key}
                    label={key}
                    mono={mono}
                    status={status}
                    statusClassName={pillClassName}
                    value={value}
                  />
                ))}
              </div>
            </Section>

            <Section label="Visible blocks">
              <div className="block-list">
                {portalBlocks.map((block) => (
                  <BlockRow key={block.order} {...block} />
                ))}
                <div className="add-row">
                  <Icon name="plus" />
                  <span>Add block</span>
                </div>
              </div>
            </Section>
          </div>

          <aside className="preview">
            <div className="preview-header">
              <span className="preview-label">Member preview</span>
              <span className="preview-tag">Read-only</span>
            </div>
            <div className="preview-canvas">
              <div className="preview-grid">
                <PreviewStat icon="send" label="Open requests" tone="purple" value="14" />
                <PreviewStat icon="wallet" label="Balance" tone="coral" value="$284k" />
                <PreviewChart />
                <PreviewTasks />
                <PreviewDocuments />
              </div>
            </div>
          </aside>
        </div>
      </AppShell>
    </StepFrame>
  );
}

export function MetricContractsScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions/sol_cedar_draft_4f · contracts">
      <AppShell>
        <BuilderTopbar
          actions={
            <>
              <Button>
                <Icon name="arrow-left" />
                Back to design
              </Button>
              <Button primary>Continue → Release</Button>
            </>
          }
          status={<Pill className="draft" style={{ marginLeft: 8 }}>Draft</Pill>}
        />

        <div style={{ padding: "24px 28px" }}>
          <div style={{ marginBottom: 18 }}>
            <div className="section-label" style={{ marginBottom: 4 }}>
              Metric contracts
            </div>
            <p style={{ color: "var(--text-2)", fontSize: 12.5, margin: 0 }}>
              Thresholds the runtime must satisfy. Failures surface as degraded status and Temporal run events.
            </p>
          </div>

          <div className="contract-list">
            {metricContracts.map((contract) => (
              <ContractRow key={contract.name} {...contract} />
            ))}
          </div>
        </div>
      </AppShell>
    </StepFrame>
  );
}

export function ReleaseReviewScreen() {
  return (
    <StepFrame url="internal.accelerator/solutions/sol_cedar_draft_4f · release">
      <AppShell>
        <BuilderTopbar
          actions={
            <>
              <Button>
                <Icon name="arrow-left" />
                Back to contracts
              </Button>
              <Button primary style={{ outline: "3px solid var(--blue-bg)", outlineOffset: 2 }}>
                <Icon name="rocket" />
                Publish release v1
              </Button>
            </>
          }
          status={<Pill className="draft" style={{ marginLeft: 8 }}>Draft → v1</Pill>}
        />

        <div className="release-grid">
          <ReleaseCard meta="5 of 5 checks passing" title="Readiness">
            <div className="checklist">
              {readinessChecks.map((check) => (
                <ChecklistRow key={check.label} {...check} />
              ))}
            </div>
          </ReleaseCard>

          <ReleaseCard meta="v0 (draft) → v1" title="Diff summary">
            <div className="diff-list">
              {diffRows.map((row) => (
                <DiffRow key={row}>{row}</DiffRow>
              ))}
            </div>
            <div
              style={{
                borderTop: "0.5px solid var(--border)",
                color: "var(--text-3)",
                fontSize: 11.5,
                marginTop: 14,
                paddingTop: 12,
              }}
            >
              Hash: <span style={{ color: "var(--text-2)", fontFamily: "ui-monospace" }}>sha256:a47c…ef21</span>
            </div>
          </ReleaseCard>

          <ReleaseCard meta="1 required · 1 received" style={{ gridColumn: "span 2" }} title="Approvals">
            <div style={{ alignItems: "center", display: "flex", gap: 14, padding: "8px 0" }}>
              <div style={{ alignItems: "center", display: "flex", gap: 8 }}>
                <div
                  className="avatar"
                  style={{
                    alignItems: "center",
                    background: "var(--text)",
                    borderRadius: "50%",
                    color: "var(--surface)",
                    display: "flex",
                    fontSize: 10,
                    fontWeight: 500,
                    height: 24,
                    justifyContent: "center",
                    width: 24,
                  }}
                >
                  MR
                </div>
                <div>
                  <div style={{ fontSize: 12.5 }}>Maya Rodriguez</div>
                  <div style={{ color: "var(--text-3)", fontSize: 11 }}>Platform engineering · approved 14m ago</div>
                </div>
              </div>
              <Pill className="published" style={{ marginLeft: "auto" }}>
                Approved
              </Pill>
            </div>
          </ReleaseCard>
        </div>
      </AppShell>
    </StepFrame>
  );
}

function BuilderTopbar({
  actions,
  status,
}: {
  actions: ReactNode;
  status: ReactNode;
}) {
  return (
    <Topbar
      actions={actions}
      context="Solutions"
      now="Cedar Trust member portfolio"
      scope={<Scope icon="shield-lock">Superadmin</Scope>}
      status={status}
    />
  );
}

function TemplateCard({
  description,
  icon,
  name,
  selected = false,
  tone,
}: {
  description: string;
  icon: string;
  name: string;
  selected?: boolean;
  tone: Extract<Tone, "blue" | "coral" | "green" | "purple">;
}) {
  return (
    <div className={`template-card${selected ? " selected" : ""}`}>
      <WIcon icon={icon} tone={tone} />
      <span className="name">{name}</span>
      <span className="desc">{description}</span>
    </div>
  );
}

function SelectField({
  label,
  mono = false,
  value,
}: {
  label: string;
  mono?: boolean;
  value: string;
}) {
  return (
    <Field label={label}>
      <div className="field-control">
        <span className={`val${mono ? " mono" : ""}`}>{value}</span>
        <Icon name="chevron-down" className="chev" />
      </div>
    </Field>
  );
}

function SourceBindingRow({
  label,
  mono,
  status,
  statusClassName,
  value,
}: {
  label: string;
  mono: boolean;
  status: string;
  statusClassName: "draft" | "published";
  value: string;
}) {
  return (
    <div className="kv-row">
      <span className="k">{label}</span>
      <span className={`v${mono ? " mono" : ""}`}>{value}</span>
      <span className="v-pill">
        <Pill className={statusClassName}>{status}</Pill>
      </span>
    </div>
  );
}

function BlockRow({
  dragging = false,
  icon,
  name,
  order,
  size,
  source,
  tone,
}: {
  dragging?: boolean;
  icon: string;
  name: string;
  order: number;
  size: string;
  source: string;
  tone?: Tone;
}) {
  return (
    <div className={`block-row${dragging ? " dragging" : ""}`}>
      <span className="ord">{order}</span>
      <WidgetIcon icon={icon} tone={tone} />
      <span className="name">{name}</span>
      <span className="source">{source}</span>
      <span className="size-tag">{size}</span>
      <span className="grip">
        <Icon name="grip-vertical" />
      </span>
    </div>
  );
}

function PreviewStat({
  icon,
  label,
  tone,
  value,
}: {
  icon: string;
  label: string;
  tone: Extract<Tone, "blue" | "coral" | "green" | "purple">;
  value: string;
}) {
  return (
    <div className="w">
      <WIcon icon={icon} tone={tone} />
      <div className="w-body">
        <div className="w-value">{value}</div>
        <div className="w-label">{label}</div>
      </div>
    </div>
  );
}

function PreviewChart() {
  return (
    <div className="w span-2">
      <div className="w-header">
        <WIcon icon="chart-line" tone="blue" />
        <div className="w-text">
          <div className="w-title">Request throughput</div>
          <div className="w-sub">Last 7 days</div>
        </div>
      </div>
      <div style={{ alignItems: "flex-end", display: "flex", flex: 1 }}>
        <LineChart
          height={50}
          polygonPoints="0,40 30,32 60,36 90,22 120,28 150,14 180,18 210,8 240,12 240,50 0,50"
          polylinePoints="0,40 30,32 60,36 90,22 120,28 150,14 180,18 210,8 240,12"
          viewBox="0 0 240 50"
        />
      </div>
    </div>
  );
}

function PreviewTasks() {
  return (
    <div className="w span-2">
      <div className="w-header">
        <WIcon icon="list-check" tone="purple" />
        <div className="w-text">
          <div className="w-title">My tasks</div>
          <div className="w-sub">3 active</div>
        </div>
      </div>
      <div className="w-list">
        {taskRows.map(([label, when, done]) => (
          <TaskListRow done={done} key={label} label={label} when={when} />
        ))}
      </div>
    </div>
  );
}

function PreviewDocuments() {
  return (
    <div className="w span-2">
      <div className="w-header">
        <WIcon icon="file-description" tone="coral" />
        <div className="w-text">
          <div className="w-title">Recent documents</div>
          <div className="w-sub">Updated this week</div>
        </div>
      </div>
      <div className="w-list">
        {documentRows.map(([document, when]) => (
          <DocumentListRow iconSize={12} key={document} name={document} when={when} />
        ))}
      </div>
    </div>
  );
}

function ContractRow({
  icon,
  meta,
  name,
  operator,
  threshold,
  tone,
}: {
  icon: string;
  meta: ReactNode;
  name: string;
  operator: "≤" | "≥";
  threshold: string;
  tone: Tone;
}) {
  return (
    <div className="contract-row">
      <WidgetIcon icon={icon} tone={tone} />
      <div className="body">
        <div className="name">{name}</div>
        <div className="meta">{meta}</div>
      </div>
      <span className="threshold">
        <span className="op">{operator}</span>
        {threshold}
      </span>
    </div>
  );
}

function ReleaseCard({
  children,
  meta,
  style,
  title,
}: {
  children: ReactNode;
  meta: string;
  style?: CSSProperties;
  title: string;
}) {
  return (
    <div className="release-card" style={style}>
      <div className="release-card-header">
        <span className="release-card-title">{title}</span>
        <span className="release-card-meta">{meta}</span>
      </div>
      {children}
    </div>
  );
}

function ChecklistRow({ label, sub }: { label: string; sub: ReactNode }) {
  return (
    <div className="checklist-row">
      <WidgetIcon icon="check" tone="green" />
      <div className="body">
        <div className="label">{label}</div>
        <div className="sub">{sub}</div>
      </div>
    </div>
  );
}

function DiffRow({ children }: { children: ReactNode }) {
  return (
    <div className="diff-row">
      <span className="sign add">+</span>
      <span className="text">{children}</span>
    </div>
  );
}
