import type { CSSProperties } from "react";
import type { AcceleratorTenantPortalAppRuntime } from "@/lib/accelerator/state-engine";
import type { GeneratedMemberPortalRuntimeState } from "@/lib/accelerator/app-runtime/member-portal-runtime-state";
import { GeneratedPortalMemberIntakeForm } from "./GeneratedPortalMemberIntakeForm";

export function GeneratedPortalRuntimeView({
  portalApp,
  runtimeState,
  userLabel,
}: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  runtimeState: GeneratedMemberPortalRuntimeState;
  userLabel: string;
}) {
  if (portalApp.memberSetup.sourceIntake && runtimeState.status === "waiting_for_answers") {
    return <GeneratedPortalMemberIntakeForm sourceIntake={portalApp.memberSetup.sourceIntake} />;
  }

  if (runtimeState.status === "submitting" || runtimeState.status === "missing_request") {
    return <SetupStatusPanel runtimeState={runtimeState} userLabel={userLabel} />;
  }

  return <ProjectedPortal runtimeState={runtimeState} userLabel={userLabel} />;
}

function SetupStatusPanel({
  runtimeState,
  userLabel,
}: {
  runtimeState: GeneratedMemberPortalRuntimeState;
  userLabel: string;
}) {
  const missing = runtimeState.status === "missing_request";
  return (
    <section style={panelStyle}>
      <p style={eyebrowStyle}>Member portal</p>
      <h1 style={headingStyle}>{missing ? "Setup is being provisioned" : "Preparing your portal"}</h1>
      <p style={bodyStyle}>
        {missing
          ? `${userLabel} has access, but the Temporal setup request has not arrived yet.`
          : "Your answers are moving through source ingestion, object instantiation, and widget projection."}
      </p>
      <div style={statusGridStyle}>
        <StatusItem label="Source events" value={`${runtimeState.capturedCount}/${runtimeState.requiredCount}`} />
        <StatusItem label="Object events" value={String(runtimeState.objectEventCount)} />
        <StatusItem label="Widget projections" value={String(runtimeState.projections.length)} />
      </div>
    </section>
  );
}

function ProjectedPortal({
  runtimeState,
  userLabel,
}: {
  runtimeState: GeneratedMemberPortalRuntimeState;
  userLabel: string;
}) {
  const fields = runtimeState.fields;
  const hasProjectedData = hasMeaningfulProjectionData(runtimeState);
  const title = readText(fields.displayName)
    ?? readText(fields.name)
    ?? readText(fields.company)
    ?? (hasProjectedData ? userLabel : "Projection awaiting display fields");
  const subtitle = readText(fields.bio)
    ?? readText(fields.oneLiner)
    ?? (hasProjectedData
      ? "Projected fields are available from the source-event lineage below."
      : "No display fields have been produced from source events, object events, and widget projections yet.");

  return (
    <main style={portalStyle}>
      <section style={heroStyle}>
        <p style={eyebrowStyle}>My portal</p>
        <h1 style={headingStyle}>{title}</h1>
        <p style={heroBodyStyle}>{subtitle}</p>
      </section>
      <section style={cardGridStyle}>
        {runtimeState.projectedWidgets.map((widget) => (
          <article key={widget.outputRef} style={cardStyle}>
            <p style={eyebrowStyle}>{humanize(widget.requirement.widgetId)}</p>
            <h2 style={cardTitleStyle}>{humanize(widget.requirement.runtimeKind || widget.requirement.widgetId)}</h2>
            <FieldRows fields={widget.fields} objectFields={widget.requirement.consumesObjectFields} />
            <div style={widgetLineageStyle}>
              <StatusItem label="Source event" value={widget.projection.sourceEventId} />
              <StatusItem label="Object" value={widget.projection.objectId} />
              <StatusItem label="Projection" value={widget.projection.projectionId} />
            </div>
          </article>
        ))}
      </section>
      <section style={lineageStyle}>
        <StatusItem label="Source events" value={String(runtimeState.sourceEvents.length)} />
        <StatusItem label="Object events" value={String(runtimeState.objectEventCount)} />
        <StatusItem label="Succeeded widget projections" value={String(runtimeState.projections.length)} />
        <StatusItem label="Lineage refs" value={formatLineageRefs(runtimeState)} />
      </section>
    </main>
  );
}

function FieldRows({ fields, objectFields }: { fields: Record<string, unknown>; objectFields: readonly string[] }) {
  const rows = objectFields.map((field) => [field, fields[field]] as const).filter(([, value]) => value != null);
  if (rows.length === 0) return <p style={bodyStyle}>No projected fields for this widget. Review the lineage refs below.</p>;
  return (
    <dl style={rowsStyle}>
      {rows.slice(0, 4).map(([key, value]) => (
        <div key={key} style={rowStyle}>
          <dt style={rowLabelStyle}>{humanize(key)}</dt>
          <dd style={rowValueStyle}>{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function StatusItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={rowLabelStyle}>{label}</p>
      <p style={statusValueStyle}>{value}</p>
    </div>
  );
}

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  if (typeof value === "object" && value) return JSON.stringify(value);
  return String(value);
}

function readText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function hasMeaningfulProjectionData(runtimeState: GeneratedMemberPortalRuntimeState) {
  return runtimeState.sourceEvents.length > 0
    && runtimeState.objectEventCount > 0
    && runtimeState.projections.length > 0
    && runtimeState.projectedWidgets.length > 0
    && Object.values(runtimeState.fields).some((value) => (
      value != null
      && (typeof value !== "string" || value.trim().length > 0)
      && (!Array.isArray(value) || value.length > 0)
    ));
}

function formatLineageRefs(runtimeState: GeneratedMemberPortalRuntimeState) {
  const refs = [
    ...runtimeState.sourceEvents.map((event) => `source:${event.sourceEventId}`),
    ...runtimeState.projections.map((projection) => `projection:${projection.projectionId}`),
  ];
  return refs.length > 0 ? refs.slice(0, 4).join(" / ") : "none";
}

function humanize(value: string) {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const panelStyle = { maxWidth: 960, margin: "0 auto", padding: 32 } satisfies CSSProperties;
const portalStyle = { maxWidth: 1080, margin: "0 auto", padding: "48px 32px 80px" } satisfies CSSProperties;
const heroStyle = { marginBottom: 34 } satisfies CSSProperties;
const eyebrowStyle = { margin: "0 0 10px", color: "#8a8882", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" } satisfies CSSProperties;
const headingStyle = { margin: 0, color: "#161615", fontSize: 48, lineHeight: 1.04, letterSpacing: "-0.03em" } satisfies CSSProperties;
const heroBodyStyle = { margin: "18px 0 0", color: "#6f6d66", fontSize: 18, lineHeight: 1.5, maxWidth: 680 } satisfies CSSProperties;
const bodyStyle = { margin: "12px 0 0", color: "#6f6d66", fontSize: 15, lineHeight: 1.55 } satisfies CSSProperties;
const cardGridStyle = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 18 } satisfies CSSProperties;
const cardStyle = { minHeight: 230, background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 18, padding: 24, boxShadow: "0 1px 2px rgba(0,0,0,0.04)" } satisfies CSSProperties;
const cardTitleStyle = { margin: 0, color: "#1b1a18", fontSize: 24, lineHeight: 1.18, letterSpacing: "-0.01em" } satisfies CSSProperties;
const rowsStyle = { display: "grid", gap: 0, margin: "28px 0 0" } satisfies CSSProperties;
const rowStyle = { display: "grid", gridTemplateColumns: "minmax(110px, 0.8fr) minmax(0, 1.2fr)", gap: 16, padding: "10px 0", borderTop: "1px solid rgba(0,0,0,0.08)" } satisfies CSSProperties;
const rowLabelStyle = { margin: 0, color: "#8a8882", fontSize: 13 } satisfies CSSProperties;
const rowValueStyle = { margin: 0, color: "#1b1a18", fontSize: 14, fontWeight: 700, overflowWrap: "anywhere" } satisfies CSSProperties;
const statusGridStyle = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, marginTop: 28 } satisfies CSSProperties;
const statusValueStyle = { margin: "6px 0 0", color: "#1b1a18", fontSize: 22, fontWeight: 800 } satisfies CSSProperties;
const lineageStyle = { display: "flex", gap: 28, marginTop: 22, color: "#6f6d66" } satisfies CSSProperties;
const widgetLineageStyle = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, marginTop: 24, borderTop: "1px solid rgba(0,0,0,0.08)", paddingTop: 14 } satisfies CSSProperties;
