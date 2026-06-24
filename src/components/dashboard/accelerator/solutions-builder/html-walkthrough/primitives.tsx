import type { CSSProperties, ReactNode } from "react";

export function WalkthroughChrome({
  children,
  subtitle,
  title,
}: {
  children: ReactNode;
  subtitle: string;
  title: string;
}) {
  return (
    <div className="walkthrough">
      <div className="walkthrough-header">
        <h1 className="walkthrough-title">{title}</h1>
        <p className="walkthrough-subtitle">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export function WalkthroughStep({
  annotation,
  children,
  description,
  number,
  title,
}: {
  annotation: ReactNode;
  children: ReactNode;
  description: ReactNode;
  number: number;
  title: string;
}) {
  return (
    <div className="step" data-walkthrough-step={number}>
      <div className="step-label">
        <span className="step-num">{number}</span>
        <span className="step-title">{title}</span>
      </div>
      <p className="step-desc">{description}</p>
      {children}
      <div className="annotation">{annotation}</div>
    </div>
  );
}

export function StepFrame({ children, url }: { children: ReactNode; url: string }) {
  return (
    <div className="step-frame">
      <div className="frame-chrome">
        <span className="light" />
        <span className="light" />
        <span className="light" />
        <span className="url">{url}</span>
      </div>
      {children}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <div className="app-shell">{children}</div>;
}

export function Icon({
  name,
  className = "",
  style,
}: {
  className?: string;
  name: string;
  style?: CSSProperties;
}) {
  return <i className={`ti ti-${name}${className ? ` ${className}` : ""}`} style={style} />;
}

export function Scope({
  icon,
  tenant = false,
  children,
}: {
  children: ReactNode;
  icon: string;
  tenant?: boolean;
}) {
  return (
    <span className={`scope${tenant ? " tenant" : ""}`}>
      <Icon name={icon} />
      {children}
    </span>
  );
}

export function Topbar({
  actions,
  context,
  now,
  scope,
  status,
}: {
  actions: ReactNode;
  context?: string;
  now: string;
  scope: ReactNode;
  status?: ReactNode;
}) {
  return (
    <div className="topbar">
      <div className="crumb">
        {scope}
        {context ? (
          <>
            <Icon name="chevron-right" className="sep" />
            <span className="ctx">{context}</span>
          </>
        ) : null}
        <Icon name="chevron-right" className="sep" />
        <span className="now">{now}</span>
        {status}
      </div>
      <div className="top-right">{actions}</div>
    </div>
  );
}

export function UserChip({
  email,
  initials,
  member = false,
}: {
  email: string;
  initials: string;
  member?: boolean;
}) {
  return (
    <div className="user-chip">
      <div className={`avatar${member ? " member" : ""}`}>{initials}</div>
      <span>{email}</span>
    </div>
  );
}

export function Button({
  children,
  primary = false,
  style,
}: {
  children: ReactNode;
  primary?: boolean;
  style?: CSSProperties;
}) {
  return (
    <button className={`btn${primary ? " btn-primary" : ""}`} style={style}>
      {children}
    </button>
  );
}

export function Pill({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className: "degraded" | "draft" | "installed" | "published" | "running";
  style?: CSSProperties;
}) {
  return (
    <span className={`pill ${className}`} style={style}>
      <span className="dot" />
      {children}
    </span>
  );
}

export function Tag({
  children,
  color,
  compact = false,
}: {
  children: ReactNode;
  color: string;
  compact?: boolean;
}) {
  const style: CSSProperties = compact
    ? {
        alignItems: "center",
        background: color,
        borderRadius: 4,
        color: "#fff",
        display: "flex",
        fontSize: 9,
        fontWeight: 500,
        height: 18,
        justifyContent: "center",
        width: 18,
      }
    : { background: color };

  return (
    <div className="tag" style={style}>
      {children}
    </div>
  );
}

export function Field({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
    </div>
  );
}

export function FieldControl({
  children,
  mono = false,
}: {
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="field-control">
      <span className={`val${mono ? " mono" : ""}`}>{children}</span>
      <Icon name="chevron-down" className="chev" />
    </div>
  );
}

export function Section({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="builder-section">
      <div className="section-label">{label}</div>
      {children}
    </div>
  );
}

export function WidgetIcon({
  icon,
  tone,
}: {
  icon: string;
  tone?: "amber" | "blue" | "coral" | "gray" | "green" | "purple";
}) {
  return (
    <div className={`icon${tone ? ` ${tone}` : ""}`}>
      <Icon name={icon} />
    </div>
  );
}

export function WIcon({
  icon,
  tone,
}: {
  icon: string;
  tone?: "blue" | "coral" | "green" | "purple";
}) {
  return (
    <div className={`w-icon${tone ? ` ${tone}` : ""}`}>
      <Icon name={icon} />
    </div>
  );
}

export function LineChart({
  height,
  polygonPoints,
  polylinePoints,
  viewBox,
}: {
  height: number;
  polygonPoints: string;
  polylinePoints: string;
  viewBox: string;
}) {
  return (
    <svg preserveAspectRatio="none" style={{ height, width: "100%" }} viewBox={viewBox}>
      <polygon fill="#E6F1FB" points={polygonPoints} />
      <polyline
        fill="none"
        points={polylinePoints}
        stroke="#185FA5"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function TaskListRow({
  done = false,
  label,
  when,
}: {
  done?: boolean;
  label: string;
  when: string;
}) {
  return (
    <div className="row">
      <span className={`check${done ? " done" : ""}`} />
      <span className={done ? "done-text" : undefined}>{label}</span>
      <span className="when">{when}</span>
    </div>
  );
}

export function DocumentListRow({
  iconSize,
  name,
  when,
}: {
  iconSize: 12 | 13;
  name: string;
  when: string;
}) {
  return (
    <div className="row">
      <Icon name="file-type-pdf" style={{ color: "var(--text-2)", fontSize: iconSize }} />
      <span>{name}</span>
      <span className="when">{when}</span>
    </div>
  );
}
