"use client";

import { useMemo, useState, type CSSProperties } from "react";
import type { GeneratedMemberPortalRuntimeState } from "@/lib/accelerator/app-runtime/member-portal-runtime-state";

type CanvasModule = {
  id: string;
  title: string;
  kind: string;
  status: "synced" | "waiting";
  fields: Record<string, unknown>;
  blocks: CanvasBlock[];
  lineage: {
    objectId: string | null;
    projectionId: string | null;
    sourceEventId: string | null;
  };
};

type CanvasBlock = {
  id: string;
  label: string;
  value: string;
};

const STARTER_MODULES: readonly Omit<CanvasModule, "lineage">[] = [{
  id: "profile",
  title: "Profile",
  kind: "Profile",
  status: "waiting",
  fields: {},
  blocks: [{
    id: "profile:about",
    label: "About you",
    value: "Your profile details will collect here as you answer questions and share updates.",
  }, {
    id: "profile:next",
    label: "Next",
    value: "Add the basics first: name, company, one-liner, and what you are building.",
  }],
}, {
  id: "documents",
  title: "Documents",
  kind: "Files",
  status: "waiting",
  fields: {},
  blocks: [{
    id: "documents:intake",
    label: "Files",
    value: "Decks, forms, and supporting files will live here when you share them.",
  }],
}, {
  id: "readiness",
  title: "Readiness",
  kind: "Checklist",
  status: "waiting",
  fields: {},
  blocks: [{
    id: "readiness:score",
    label: "Score",
    value: "Your checklist will update as your profile, documents, and requests come together.",
  }],
}, {
  id: "requests",
  title: "Requests",
  kind: "Tasks",
  status: "waiting",
  fields: {},
  blocks: [{
    id: "requests:next",
    label: "Next action",
    value: "Questions, follow-ups, and things to complete will collect here.",
  }],
}];

export function GeneratedPortalMemberCanvasApp({
  runtimeState,
  userLabel,
}: {
  runtimeState: GeneratedMemberPortalRuntimeState;
  userLabel: string;
}) {
  const modules = useMemo(() => buildCanvasModules(runtimeState), [runtimeState]);
  const [activeModuleId, setActiveModuleId] = useState(() => modules[0]?.id ?? "overview");
  const activeModule = modules.find((module) => module.id === activeModuleId) ?? modules[0] ?? null;
  const fields = runtimeState.fields;
  const title = readText(fields.displayName)
    ?? readText(fields.name)
    ?? readText(fields.company)
    ?? userLabel;
  const hasProjectedData = hasMeaningfulProjectionData(runtimeState);

  return (
    <main style={shellStyle}>
      <header style={headerStyle}>
        <div>
          <p style={eyebrowStyle}>Member canvas</p>
          <h1 style={titleStyle}>{title}</h1>
        </div>
        <div style={syncPanelStyle} aria-label="Runtime sync status">
          <StatusDot status={hasProjectedData ? "synced" : "waiting"} />
          <span>{hasProjectedData ? "Up to date" : "Getting started"}</span>
        </div>
      </header>

      <section style={layoutStyle}>
        <nav style={moduleRailStyle} aria-label="Member modules">
          {modules.map((module) => (
            <button
              aria-pressed={module.id === activeModule?.id}
              key={module.id}
              onClick={() => setActiveModuleId(module.id)}
              style={module.id === activeModule?.id ? activeModuleButtonStyle : moduleButtonStyle}
              type="button"
            >
              <span style={moduleButtonTopStyle}>
                <span>{module.title}</span>
                <StatusDot status={module.status} />
              </span>
              <span style={moduleButtonMetaStyle}>{module.kind}</span>
            </button>
          ))}
        </nav>

        <section style={workspaceStyle}>
          <ModuleWorkspace module={activeModule ?? modules[0]} />
        </section>
      </section>
    </main>
  );
}

function ModuleWorkspace({
  module,
}: {
  module: CanvasModule;
}) {
  return (
    <>
      <div style={workspaceHeaderStyle}>
        <div>
          <p style={eyebrowStyle}>{module.kind}</p>
          <h2 style={workspaceTitleStyle}>{module.title}</h2>
        </div>
        <button style={openButtonStyle} type="button">
          Open
        </button>
      </div>

      <div style={blockGridStyle}>
        {module.blocks.map((block) => (
          <article key={block.id} style={blockStyle}>
            <p style={blockLabelStyle}>{block.label}</p>
            <p style={blockValueStyle}>{block.value}</p>
          </article>
        ))}
      </div>

      <section style={summaryStyle}>
        <StatusItem label="What's here" value={`${module.blocks.length} ${module.blocks.length === 1 ? "block" : "blocks"}`} />
        <StatusItem label="Status" value={module.status === "synced" ? "Up to date" : "Waiting for details"} />
        <StatusItem label="Next" value={module.status === "synced" ? "Review or update" : nextActionFor(module)} />
      </section>
    </>
  );
}

function StatusItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={bindingLabelStyle}>{label}</p>
      <p style={statusValueStyle}>{value}</p>
    </div>
  );
}

function StatusDot({ status }: { status: CanvasModule["status"] }) {
  return (
    <span
      aria-hidden="true"
      style={status === "synced" ? syncedDotStyle : waitingDotStyle}
    />
  );
}

function buildCanvasModules(runtimeState: GeneratedMemberPortalRuntimeState): CanvasModule[] {
  const modules = runtimeState.projectedWidgets.map((widget) => {
    const title = humanize(widget.requirement.widgetId);
    const fields = widget.fields;
    const objectFields = widget.requirement.consumesObjectFields;
    const blocks = objectFields
      .map((field) => ({
        id: `${widget.outputRef}:${field}`,
        label: humanize(field),
        value: formatValue(fields[field]),
      }))
      .filter((block) => block.value.length > 0);

    return {
      id: widget.outputRef,
      title,
      kind: simplifyModuleKind(widget.requirement.runtimeKind),
      status: blocks.length > 0 ? "synced" as const : "waiting" as const,
      fields,
      blocks: blocks.length > 0 ? blocks : [{
        id: `${widget.outputRef}:empty`,
        label: "Waiting",
        value: "This module is waiting for details.",
      }],
      lineage: {
        objectId: widget.projection.objectId,
        projectionId: widget.projection.projectionId,
        sourceEventId: widget.projection.sourceEventId,
      },
    };
  });

  const overviewBlocks = Object.entries(runtimeState.fields)
    .map(([key, value]) => ({
      id: `field:${key}`,
      label: humanize(key),
      value: formatValue(value),
    }))
    .filter((block) => block.value.length > 0);

  if (overviewBlocks.length > 0) {
    modules.push({
      id: "overview",
      title: "Overview",
      kind: "Summary",
      status: "synced",
      fields: runtimeState.fields,
      blocks: overviewBlocks.slice(0, 8),
      lineage: {
        objectId: null,
        projectionId: runtimeState.projections[0]?.projectionId ?? null,
        sourceEventId: runtimeState.sourceEvents[0]?.sourceEventId ?? null,
      },
    });
  }

  const existingTitles = new Set(modules.map((module) => module.title.toLowerCase()));
  const starterModules = STARTER_MODULES
    .filter((module) => !existingTitles.has(module.title.toLowerCase()))
    .map((module) => ({
      ...module,
      lineage: {
        objectId: null,
        projectionId: runtimeState.projections[0]?.projectionId ?? null,
        sourceEventId: runtimeState.sourceEvents[0]?.sourceEventId ?? null,
      },
    }));
  return [...modules, ...starterModules];
}

function formatValue(value: unknown): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(formatValue).filter(Boolean).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).trim();
}

function readText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function hasMeaningfulProjectionData(runtimeState: GeneratedMemberPortalRuntimeState) {
  return runtimeState.sourceEvents.length > 0
    && runtimeState.objectEventCount > 0
    && runtimeState.projections.length > 0
    && Object.values(runtimeState.fields).some((value) => formatValue(value).length > 0);
}

function humanize(value: string) {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function nextActionFor(module: CanvasModule) {
  if (module.id === "documents") return "Share a file";
  if (module.id === "requests") return "Check for asks";
  if (module.id === "readiness") return "Complete basics";
  return "Add details";
}

function simplifyModuleKind(kind: string | null | undefined) {
  const normalized = kind?.toLowerCase() ?? "";
  if (normalized.includes("profile")) return "Profile";
  if (normalized.includes("document")) return "Documents";
  if (normalized.includes("readiness")) return "Readiness";
  if (normalized.includes("request")) return "Requests";
  return "Module";
}

const shellStyle = {
  maxWidth: 1180,
  margin: "0 auto",
  padding: "32px clamp(18px, 4vw, 40px) 72px",
} satisfies CSSProperties;

const headerStyle = {
  alignItems: "flex-start",
  display: "flex",
  gap: 16,
  justifyContent: "space-between",
  marginBottom: 28,
} satisfies CSSProperties;

const eyebrowStyle = {
  color: "#79756d",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 0,
  margin: "0 0 8px",
  textTransform: "uppercase",
} satisfies CSSProperties;

const titleStyle = {
  color: "#161615",
  fontSize: "clamp(32px, 6vw, 58px)",
  fontWeight: 650,
  letterSpacing: 0,
  lineHeight: 1,
  margin: 0,
} satisfies CSSProperties;

const syncPanelStyle = {
  alignItems: "center",
  background: "#fffefa",
  border: "1px solid rgba(22, 22, 21, 0.1)",
  borderRadius: 8,
  color: "#3d3b36",
  display: "flex",
  flexShrink: 0,
  fontSize: 13,
  gap: 8,
  padding: "10px 12px",
} satisfies CSSProperties;

const layoutStyle = { display: "grid", gap: 18, gridTemplateColumns: "minmax(190px, 240px) minmax(0, 1fr)" } satisfies CSSProperties;
const moduleRailStyle = { alignContent: "start", display: "grid", gap: 8 } satisfies CSSProperties;

const moduleButtonStyle = {
  background: "#fffefa",
  border: "1px solid rgba(22, 22, 21, 0.1)",
  borderRadius: 8,
  color: "#1b1a18",
  cursor: "pointer",
  display: "grid",
  gap: 6,
  minHeight: 82,
  padding: 14,
  textAlign: "left",
} satisfies CSSProperties;

const activeModuleButtonStyle = {
  ...moduleButtonStyle,
  background: "#171713",
  borderColor: "#171713",
  color: "#fffefa",
} satisfies CSSProperties;

const moduleButtonTopStyle = { alignItems: "center", display: "flex", fontSize: 15, fontWeight: 700, gap: 8, justifyContent: "space-between" } satisfies CSSProperties;
const moduleButtonMetaStyle = { color: "inherit", fontSize: 12, opacity: 0.68 } satisfies CSSProperties;

const workspaceStyle = {
  background: "#fffefa",
  border: "1px solid rgba(22, 22, 21, 0.1)",
  borderRadius: 8,
  minHeight: 620,
  padding: "clamp(18px, 3vw, 28px)",
} satisfies CSSProperties;

const workspaceHeaderStyle = { alignItems: "flex-start", display: "flex", gap: 16, justifyContent: "space-between", marginBottom: 22 } satisfies CSSProperties;

const workspaceTitleStyle = {
  color: "#1b1a18",
  fontSize: 28,
  fontWeight: 650,
  letterSpacing: 0,
  lineHeight: 1.1,
  margin: 0,
} satisfies CSSProperties;

const openButtonStyle = { background: "#d6fb47", border: "1px solid rgba(22, 22, 21, 0.14)", borderRadius: 8, color: "#171713", cursor: "pointer", fontSize: 14, fontWeight: 800, padding: "10px 14px" } satisfies CSSProperties;
const blockGridStyle = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" } satisfies CSSProperties;

const blockStyle = { background: "#f4f2ee", border: "1px solid rgba(22, 22, 21, 0.09)", borderRadius: 8, minHeight: 126, padding: 16 } satisfies CSSProperties;
const blockLabelStyle = { color: "#79756d", fontSize: 12, fontWeight: 700, margin: "0 0 14px" } satisfies CSSProperties;

const blockValueStyle = {
  color: "#171713",
  fontSize: 16,
  fontWeight: 650,
  lineHeight: 1.35,
  margin: 0,
  overflowWrap: "anywhere",
} satisfies CSSProperties;

const summaryStyle = {
  borderTop: "1px solid rgba(22, 22, 21, 0.09)",
  display: "grid",
  gap: 12,
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  marginTop: 24,
  paddingTop: 18,
} satisfies CSSProperties;

const bindingLabelStyle = { color: "#79756d", fontSize: 12, margin: 0 } satisfies CSSProperties;
const statusValueStyle = { color: "#171713", fontSize: 16, fontWeight: 750, lineHeight: 1.3, margin: "4px 0 0" } satisfies CSSProperties;
const syncedDotStyle = {
  background: "#2f6f3e",
  borderRadius: 999,
  display: "inline-block",
  height: 8,
  width: 8,
} satisfies CSSProperties;

const waitingDotStyle = {
  ...syncedDotStyle,
  background: "#9c6a16",
} satisfies CSSProperties;
