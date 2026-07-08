import type { CSSProperties } from "react";
import type { AcceleratorTenantPortalAppRuntime } from "@/lib/accelerator/state-engine";
import type { GeneratedMemberPortalRuntimeState } from "@/lib/accelerator/app-runtime/member-portal-runtime-state";
import { GeneratedPortalMemberCanvasApp } from "./GeneratedPortalMemberCanvasApp";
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

  return <GeneratedPortalMemberCanvasApp runtimeState={runtimeState} userLabel={userLabel} />;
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

function StatusItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={rowLabelStyle}>{label}</p>
      <p style={statusValueStyle}>{value}</p>
    </div>
  );
}

const panelStyle = { maxWidth: 960, margin: "0 auto", padding: 32 } satisfies CSSProperties;
const eyebrowStyle = { margin: "0 0 10px", color: "#8a8882", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" } satisfies CSSProperties;
const headingStyle = { margin: 0, color: "#161615", fontSize: 48, lineHeight: 1.04, letterSpacing: "-0.03em" } satisfies CSSProperties;
const bodyStyle = { margin: "12px 0 0", color: "#6f6d66", fontSize: 15, lineHeight: 1.55 } satisfies CSSProperties;
const rowLabelStyle = { margin: 0, color: "#8a8882", fontSize: 13 } satisfies CSSProperties;
const statusGridStyle = { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, marginTop: 28 } satisfies CSSProperties;
const statusValueStyle = { margin: "6px 0 0", color: "#1b1a18", fontSize: 22, fontWeight: 800 } satisfies CSSProperties;
