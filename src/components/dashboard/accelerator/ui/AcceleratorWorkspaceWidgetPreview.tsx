import type { ReactNode } from "react";
import {
  workspacePreviewClassNames,
  workspacePreviewViewportButtonStyle,
  workspaceTokenEditorClassNames,
  type WorkspacePreviewViewport,
  type WorkspaceWidgetSize,
  type WorkspaceWidgetTone,
} from "./AcceleratorWorkspaceBuilderTokens";
import {
  workspacePortalViewportShellClassName,
  workspaceWidgetCardClassName,
  workspaceWidgetIconClassName,
} from "./AcceleratorWorkspaceWidgetStylePrimitives";

export type AcceleratorWorkspacePreviewViewport = WorkspacePreviewViewport;

export function AcceleratorWorkspacePreviewInspectorGrid({
  children,
  open,
}: {
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <div
      className={[
        workspaceTokenEditorClassNames.previewGrid,
        open ? workspaceTokenEditorClassNames.previewGridOpen : "",
      ].filter(Boolean).join(" ")}
    >
      {children}
    </div>
  );
}

export function AcceleratorWorkspacePortalPreviewSurface({
  blueprintHash,
  children,
  headerAction,
  instantiatePrimitive,
  onViewportChange,
  previewRunId,
  runtimeSnapshotPrimitive,
  sampleObjectId,
  subtitle,
  title,
  viewport = "desktop",
}: {
  blueprintHash?: string;
  children: ReactNode;
  headerAction?: ReactNode;
  instantiatePrimitive: string;
  onViewportChange?: (viewport: AcceleratorWorkspacePreviewViewport) => void;
  previewRunId?: string;
  runtimeSnapshotPrimitive?: string;
  sampleObjectId?: string;
  subtitle?: ReactNode;
  title?: ReactNode;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  return (
    <aside
      className={workspacePreviewClassNames.shell}
      data-blueprint-hash={blueprintHash}
      data-portal-instantiation-primitive={instantiatePrimitive}
      data-preview-run-id={previewRunId}
      data-preview-viewport={viewport}
      data-runtime-snapshot-primitive={runtimeSnapshotPrimitive}
      data-sample-object-id={sampleObjectId}
    >
      <div className={workspacePreviewClassNames.frame}>
        <div className={workspacePreviewClassNames.topbar}>
          <div className={workspacePreviewClassNames.topbarLabelGroup}>
            <div className={workspacePreviewClassNames.topbarLabel}>Portal preview</div>
          </div>
          <div className={workspacePreviewClassNames.topbarLabelGroup}>
            {headerAction}
            {onViewportChange ? (
              <AcceleratorWorkspacePreviewViewportTabs active={viewport} onChange={onViewportChange} />
            ) : null}
            <span className={workspacePreviewClassNames.readOnly}>Read-only</span>
          </div>
        </div>
        <div className={`${workspacePortalViewportShellClassName(viewport)} ${workspacePreviewClassNames.surface}`}>
          <div className={workspacePreviewClassNames.chrome}>
            {title ? <h2 className={workspacePreviewClassNames.value}>{title}</h2> : null}
            {subtitle ? <p className={workspacePreviewClassNames.valueCaption}>{subtitle}</p> : null}
            {children}
          </div>
        </div>
      </div>
    </aside>
  );
}

export function AcceleratorWorkspaceWidgetCard({
  children,
  onClick,
  selected,
  size,
  viewport = "desktop",
}: {
  children: ReactNode;
  onClick?: () => void;
  selected?: boolean;
  size: WorkspaceWidgetSize;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  const className = workspaceWidgetCardClassName({
    interactive: Boolean(onClick),
    selected,
    size,
    viewport,
  });

  if (onClick) {
    return (
      <button className={className} onClick={onClick} type="button">
        {children}
      </button>
    );
  }

  return (
    <section className={className}>
      {children}
    </section>
  );
}

export function AcceleratorWorkspaceWidgetHeader({
  icon,
  primitive,
  title,
  tone,
}: {
  icon: ReactNode;
  primitive?: ReactNode;
  title: ReactNode;
  tone: WorkspaceWidgetTone;
}) {
  return (
    <div className={workspacePreviewClassNames.header}>
      <span className={workspaceWidgetIconClassName(tone)}>
        {icon}
      </span>
      <div className={workspacePreviewClassNames.headerBody}>
        <h3 className={workspacePreviewClassNames.title}>{title}</h3>
        {primitive ? <p className={workspacePreviewClassNames.primitive}>{primitive}</p> : null}
      </div>
    </div>
  );
}

export function AcceleratorWorkspaceWidgetMetric({
  caption,
  icon,
  onClick,
  primitive,
  selected,
  title,
  tone,
  value,
  viewport,
}: {
  caption: ReactNode;
  icon: ReactNode;
  onClick?: () => void;
  primitive: ReactNode;
  selected?: boolean;
  title: ReactNode;
  tone: WorkspaceWidgetTone;
  value: ReactNode;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  return (
    <AcceleratorWorkspaceWidgetCard onClick={onClick} selected={selected} size="metric" viewport={viewport}>
      <AcceleratorWorkspaceWidgetHeader icon={icon} primitive={primitive} title={title} tone={tone} />
      <div className={workspacePreviewClassNames.value}>{value}</div>
      <div className={workspacePreviewClassNames.valueCaption}>{caption}</div>
    </AcceleratorWorkspaceWidgetCard>
  );
}

export function AcceleratorWorkspaceWidgetTrend({
  icon,
  onClick,
  primitive,
  selected,
  title,
  viewport,
}: {
  icon: ReactNode;
  onClick?: () => void;
  primitive: ReactNode;
  selected?: boolean;
  title: ReactNode;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  return (
    <AcceleratorWorkspaceWidgetCard onClick={onClick} selected={selected} size="chart" viewport={viewport}>
      <AcceleratorWorkspaceWidgetHeader icon={icon} primitive={primitive} title={title} tone="info" />
      <div className={workspacePreviewClassNames.trend}>
        <svg aria-hidden className={workspacePreviewClassNames.trendSvg} preserveAspectRatio="none" viewBox="0 0 460 84">
          <path d="M0 64 L62 52 L126 58 L190 36 L253 45 L318 20 L390 28 L460 16 L460 84 L0 84 Z" fill="#E2F0FC" />
          <path d="M0 64 L62 52 L126 58 L190 36 L253 45 L318 20 L390 28 L460 16" fill="none" stroke="#126BC4" strokeWidth="3" />
        </svg>
      </div>
    </AcceleratorWorkspaceWidgetCard>
  );
}

export function AcceleratorWorkspaceWidgetList({
  body,
  children,
  icon,
  onClick,
  primitive,
  selected,
  size = "wide",
  title,
  tone,
  viewport,
}: {
  body?: ReactNode;
  children: ReactNode;
  icon: ReactNode;
  onClick?: () => void;
  primitive: ReactNode;
  selected?: boolean;
  size?: WorkspaceWidgetSize;
  title: ReactNode;
  tone: WorkspaceWidgetTone;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  return (
    <AcceleratorWorkspaceWidgetCard onClick={onClick} selected={selected} size={size} viewport={viewport}>
      <AcceleratorWorkspaceWidgetHeader icon={icon} primitive={primitive} title={title} tone={tone} />
      {body ? <AcceleratorWorkspaceWidgetBodyText>{body}</AcceleratorWorkspaceWidgetBodyText> : null}
      <div className={workspacePreviewClassNames.list}>{children}</div>
    </AcceleratorWorkspaceWidgetCard>
  );
}

export function AcceleratorWorkspaceWidgetBodyText({ children }: { children: ReactNode }) {
  return <p className={workspacePreviewClassNames.bodyText}>{children}</p>;
}

export function AcceleratorWorkspaceWidgetListRow({
  checked = false,
  label,
  value,
}: {
  checked?: boolean;
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className={workspacePreviewClassNames.listRow}>
      <span className={checked ? workspacePreviewClassNames.listCheckDone : workspacePreviewClassNames.listCheck} />
      <span className={checked ? workspacePreviewClassNames.listLabelDone : workspacePreviewClassNames.listLabel}>{label}</span>
      <span className={workspacePreviewClassNames.listValue}>{value}</span>
    </div>
  );
}

export function AcceleratorWorkspaceWidgetMappingRow({
  label,
  value,
}: {
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className={workspacePreviewClassNames.mappingRow}>
      <span className={workspacePreviewClassNames.mappingLabel}>{label}</span>
      <span className={workspacePreviewClassNames.mappingValue}>{value}</span>
    </div>
  );
}

export function AcceleratorWorkspaceWidgetSampleRow({
  label,
  value,
}: {
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div className={workspacePreviewClassNames.sampleRow}>
      <span className={workspacePreviewClassNames.sampleLabel}>{label}</span>
      <span className={workspacePreviewClassNames.sampleValue}>{value}</span>
    </div>
  );
}

function AcceleratorWorkspacePreviewViewportTabs({
  active,
  onChange,
}: {
  active: AcceleratorWorkspacePreviewViewport;
  onChange: (viewport: AcceleratorWorkspacePreviewViewport) => void;
}) {
  const items: AcceleratorWorkspacePreviewViewport[] = ["mobile", "tablet", "desktop"];
  return (
    <div className={workspacePreviewClassNames.viewportTabs}>
      {items.map((item) => (
        <button
          aria-pressed={active === item}
          className={workspacePreviewClassNames.viewportButton}
          key={item}
          onClick={() => onChange(item)}
          style={workspacePreviewViewportButtonStyle(active === item)}
          type="button"
        >
          {item}
        </button>
      ))}
    </div>
  );
}
