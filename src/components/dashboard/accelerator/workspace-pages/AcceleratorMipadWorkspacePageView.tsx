import {
  Activity,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  DatabaseZap,
  GitBranch,
  KeyRound,
  Network,
  RadioTower,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { AcceleratorWorkspaceStatusPill } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorMipadWorkspacePageData } from "@/lib/accelerator/workspace-pages/mipad-data";

export function AcceleratorMipadWorkspacePageView({
  data,
}: {
  data: AcceleratorMipadWorkspacePageData;
}) {
  return (
    <main className="min-h-screen bg-[#F6F7F2] px-4 py-6 text-[#171B16] md:px-7">
      <div className="mx-auto grid max-w-7xl gap-6">
        <MipadHeader data={data} />
        <MipadCounters data={data} />
        <MipadBuildFlow data={data} />
        <MipadOperationsGrid data={data} />
        <MipadHonoreeTable data={data} />
        <MipadGateAudits data={data} />
      </div>
    </main>
  );
}

function MipadHeader({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <header className="border-b border-[#D8DCD2] pb-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-4xl">
          <SectionLabel icon={<Workflow size={15} />} label="Solutions / MIPAD" />
          <h1 className="mt-3 text-3xl font-semibold text-[#111610] md:text-4xl">
            MIPAD Honoree Portfolio Workspace
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[#4E574B]">
            {data.tenantName} is shown as a fixture-backed Accelerator workspace preview. Durable tenant, portal, source-event, primitive, projection, MCP, and Temporal rows are required before production gates close.
          </p>
        </div>
        <div className="grid gap-2 text-right text-xs text-[#5C6558]">
          <AcceleratorWorkspaceStatusPill tone="warning">{data.productionReadinessLabel}</AcceleratorWorkspaceStatusPill>
          <span className="max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap">{data.contextSource}</span>
          <span className="max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap">{data.flow.solutionType}</span>
          <span className="max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap">{data.flow.portalSlug}</span>
          <span className="max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap">{data.workspacePath}</span>
        </div>
      </div>
    </header>
  );
}

function MipadCounters({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <Metric icon={<DatabaseZap size={16} />} label="Source events" value={data.counters.sourceEvents.toString()} detail="accepted before object writes" />
      <Metric icon={<Boxes size={16} />} label="PortalObjects" value={data.counters.portalObjects.toString()} detail={data.flow.primaryObjectClass} />
      <Metric icon={<GitBranch size={16} />} label="Primitive runs" value={data.counters.primitiveRuns.toString()} detail="shared runtime metadata" />
      <Metric icon={<Network size={16} />} label="MCP resources" value={data.counters.mcpResources.toString()} detail={data.mcp.readinessPolicyDecision} />
    </section>
  );
}

function MipadBuildFlow({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
      <div className="rounded-[8px] border border-[#D9DDD2] bg-white p-5 shadow-sm">
        <SectionLabel icon={<Activity size={15} />} label="Operator flow" />
        <ol className="mt-4 grid gap-2">
          {data.creationSteps.map((step, index) => (
            <li key={step} className="grid grid-cols-[28px_minmax(0,1fr)] items-start gap-3 rounded-[6px] bg-[#F8F9F5] px-3 py-2 text-sm text-[#2C332B]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#173A2A] text-[11px] font-semibold text-white">
                {index + 1}
              </span>
              <span className="leading-6">{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-[8px] border border-[#D9DDD2] bg-white p-5 shadow-sm">
        <SectionLabel icon={<Boxes size={15} />} label="Selected widgets" />
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {data.widgets.map((widget) => (
            <article key={widget.blockId} className="rounded-[7px] border border-[#E4E6DD] bg-[#FAFAF7] px-3 py-3">
              <h2 className="text-sm font-semibold text-[#171B16]">{widget.label}</h2>
              <p className="mt-1 text-xs leading-5 text-[#5D665A]">{widget.widgetId}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function MipadOperationsGrid({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <section className="grid gap-5 xl:grid-cols-3">
      <Panel icon={<KeyRound size={15} />} label="External source bindings" meta={`${data.connectors.length} sources`}>
        <div className="grid gap-2">
          {data.connectors.map((connector) => (
            <div key={connector.bindingId} className="grid gap-2 rounded-[7px] border border-[#E1E4DB] bg-[#FAFAF7] px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#1B2019]">{connector.label}</span>
                <AcceleratorWorkspaceStatusPill tone={connector.readiness.productionConnected ? "success" : "warning"}>
                  {connector.connectionState}
                </AcceleratorWorkspaceStatusPill>
              </div>
              <p className="text-xs leading-5 text-[#5D665A]">
                {connector.sourceKind} / {connector.mode} / {connector.credentialBoundary}
              </p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel icon={<RadioTower size={15} />} label="Temporal workflow" meta={data.temporal.taskQueue}>
        <div className="grid gap-3 text-xs leading-5 text-[#596257]">
          <MonoLine value={data.temporal.workflowType} />
          <MonoLine value={data.temporal.workflowId ?? "pending workflow id"} />
          <div className="flex flex-wrap gap-2">
            {data.temporal.signals.map((signal) => (
              <span key={signal} className="rounded-[5px] bg-[#EDF2F8] px-2 py-1 text-[#315376]">{signal}</span>
            ))}
          </div>
        </div>
      </Panel>
      <Panel icon={<Network size={15} />} label="MCP hierarchy" meta={data.mcp.serverLoadedContextOnly ? "server-loaded" : "blocked"}>
        <div className="grid gap-2">
          {data.mcp.hierarchyResources.map((resource) => (
            <MonoLine key={resource} value={resource} />
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            {data.managementActions.map((action) => (
              <span key={action} className="rounded-[5px] bg-[#EEF3EA] px-2 py-1 text-[11px] text-[#37533B]">
                {action}
              </span>
            ))}
          </div>
        </div>
      </Panel>
    </section>
  );
}

function MipadHonoreeTable({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <section className="rounded-[8px] border border-[#D9DDD2] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionLabel icon={<ShieldCheck size={15} />} label="Honoree object hierarchy" />
        <div className="flex flex-wrap gap-2">
          <AcceleratorWorkspaceStatusPill tone={data.access.memberEntry ? "success" : "danger"}>member entry</AcceleratorWorkspaceStatusPill>
          <AcceleratorWorkspaceStatusPill tone={data.access.tenantOperator ? "success" : "danger"}>operator</AcceleratorWorkspaceStatusPill>
          <AcceleratorWorkspaceStatusPill tone={data.access.superTenant ? "success" : "warning"}>super tenant</AcceleratorWorkspaceStatusPill>
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[760px] w-full border-collapse text-left text-sm">
          <thead className="text-xs uppercase text-[#687164]">
            <tr className="border-b border-[#E0E3DA]">
              <th className="py-2 pr-3 font-medium">Honoree</th>
              <th className="py-2 pr-3 font-medium">PortalObject</th>
              <th className="py-2 pr-3 font-medium">Source event</th>
              <th className="py-2 pr-3 font-medium">Runtime</th>
              <th className="py-2 font-medium">Readiness</th>
            </tr>
          </thead>
          <tbody>
            {data.honorees.map((honoree) => (
              <tr key={honoree.honoreeId} className="border-b border-[#EEF0EA] align-top">
                <td className="py-3 pr-3 font-medium text-[#171B16]">{honoree.name}</td>
                <td className="py-3 pr-3 text-xs text-[#596257]">{honoree.objectId}</td>
                <td className="py-3 pr-3 text-xs text-[#596257]">{honoree.sourceEventId}</td>
                <td className="py-3 pr-3 text-xs text-[#596257]">{honoree.primitiveRuns} runs / {honoree.projections} projections</td>
                <td className="py-3">
                  <AcceleratorWorkspaceStatusPill tone={honoree.readinessStatus === "ready" ? "success" : "warning"}>
                    {honoree.readinessStatus}
                  </AcceleratorWorkspaceStatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MipadGateAudits({ data }: { data: AcceleratorMipadWorkspacePageData }) {
  return (
    <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {data.gateAudits.map((gate) => (
        <article key={gate.gateId} className="rounded-[8px] border border-[#D9DDD2] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#171B16]">{gate.label}</h2>
            {gate.status === "closed"
              ? <CheckCircle2 size={17} className="mt-0.5 text-[#24764A]" />
              : <AlertTriangle size={17} className="mt-0.5 text-[#9A5A00]" />}
          </div>
          <div className={gate.status === "closed"
            ? "mt-2 text-xs font-medium uppercase tracking-[0.14em] text-[#24764A]"
            : "mt-2 text-xs font-medium uppercase tracking-[0.14em] text-[#9A5A00]"}
          >
            {gate.status}
          </div>
          <p className="mt-3 text-xs leading-5 text-[#596257]">{gate.engineerAudit}</p>
          <p className="mt-2 overflow-hidden text-ellipsis text-xs text-[#687164]">{gate.evidence}</p>
        </article>
      ))}
    </section>
  );
}

function Metric({
  detail,
  icon,
  label,
  value,
}: {
  detail: string;
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <article className="rounded-[8px] border border-[#D9DDD2] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#5D665A]">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-3 text-2xl font-semibold text-[#121611]">{value}</div>
      <p className="mt-1 text-xs text-[#687164]">{detail}</p>
    </article>
  );
}

function Panel({
  children,
  icon,
  label,
  meta,
}: {
  children: ReactNode;
  icon: ReactNode;
  label: string;
  meta: string;
}) {
  return (
    <section className="rounded-[8px] border border-[#D9DDD2] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionLabel icon={icon} label={label} />
        <span className="text-xs text-[#687164]">{meta}</span>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function MonoLine({ value }: { value: string }) {
  return (
    <code className="block max-w-full overflow-hidden text-ellipsis rounded-[5px] border border-[#E1E4DB] bg-[#FAFAF7] px-2 py-1.5 text-[11px] text-[#384136]">
      {value}
    </code>
  );
}

function SectionLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#4F6556]">
      {icon}
      {label}
    </div>
  );
}
