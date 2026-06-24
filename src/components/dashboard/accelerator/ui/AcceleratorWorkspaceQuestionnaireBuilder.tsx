import type { HTMLAttributes, ReactNode } from "react";
import { ChevronRight, Search, X } from "lucide-react";

export type AcceleratorWorkspaceQuestionnaireTabKey = "minimize" | "questions" | "sources";

export type AcceleratorWorkspaceQuestionnaireTabModel = {
  count?: ReactNode;
  icon?: ReactNode;
  key: AcceleratorWorkspaceQuestionnaireTabKey;
  label: ReactNode;
};

export function AcceleratorWorkspaceQuestionnaireTabs({
  activeTab,
  collapseAction,
  onSearchChange,
  onTabChange,
  searchPlaceholder = "Find a question or group...",
  searchValue,
  tabs,
}: {
  activeTab: AcceleratorWorkspaceQuestionnaireTabKey;
  collapseAction?: ReactNode;
  onSearchChange?: (value: string) => void;
  onTabChange: (tab: AcceleratorWorkspaceQuestionnaireTabKey) => void;
  searchPlaceholder?: string;
  searchValue?: string;
  tabs: readonly AcceleratorWorkspaceQuestionnaireTabModel[];
}) {
  return (
    <div className="builder-tabs questionnaire-tabs">
      <div className="tabs-left">
        {tabs.map((tab) => (
          <button
            className={`btab ${activeTab === tab.key ? "active" : ""}`}
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            type="button"
          >
            {tab.icon}
            {tab.label}
            {tab.count === undefined ? null : <span className="ct">{tab.count}</span>}
          </button>
        ))}
        {collapseAction}
      </div>
      {onSearchChange ? (
        <AcceleratorWorkspaceQuestionnaireSearchField
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          value={searchValue ?? ""}
        />
      ) : null}
    </div>
  );
}

export function AcceleratorWorkspaceQuestionnaireSearchField({
  onChange,
  placeholder = "Find a question or group...",
  value,
}: {
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  return (
    <label className="question-search">
      <Search size={13} />
      <input
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  );
}

export function AcceleratorWorkspaceQuestionnaireIntro({
  description,
  eyebrow,
  icon,
  meta,
  title,
}: {
  description?: ReactNode;
  eyebrow: ReactNode;
  icon?: ReactNode;
  meta?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div className="intake-hero panel-intro">
      <div className="intake-eyebrow">
        {icon}
        {eyebrow}
      </div>
      <div className="intake-title">{title}</div>
      {description ? <p className="intake-desc">{description}</p> : null}
      {meta}
    </div>
  );
}

export function AcceleratorWorkspaceQuestionnaireMeta({
  items,
  search,
  status,
  tone = "ready",
}: {
  items: readonly ReactNode[];
  search?: ReactNode;
  status?: ReactNode;
  tone?: "ready" | "warn";
}) {
  return (
    <div className="intake-meta">
      {items.map((item, index) => (
        <span className="item" key={index}>
          {item}
          {index < items.length - 1 ? <span className="sep">·</span> : null}
        </span>
      ))}
      {search ? <span className="question-meta-search">{search}</span> : null}
      {status ? <span className={`ready ${tone === "warn" ? "warn" : ""}`}>{status}</span> : null}
    </div>
  );
}

export function AcceleratorWorkspaceQuestionnaireGroup({
  actions,
  children,
  count,
  icon,
  onToggle,
  open,
  source,
  sourceTone = "form",
  status,
  statusTone = "ready",
  subtitle,
  title,
  ...props
}: HTMLAttributes<HTMLElement> & {
  actions?: ReactNode;
  children?: ReactNode;
  count: ReactNode;
  icon?: ReactNode;
  onToggle?: () => void;
  open: boolean;
  source: ReactNode;
  sourceTone?: "airtable" | "form" | "manual" | "upload";
  status: ReactNode;
  statusTone?: "ready" | "warn";
  subtitle: ReactNode;
  title: ReactNode;
}) {
  return (
    <article {...props} className={`questionnaire-group ${open ? "open" : ""} ${props.className ?? ""}`}>
      <div className={`questionnaire-group-row ${icon ? "has-icon" : "no-icon"}`}>
        <button className="q-caret" onClick={onToggle} type="button">
          <ChevronRight size={13} />
        </button>
        {icon}
        <button className="questionnaire-group-main" onClick={onToggle} type="button">
          <span className="questionnaire-group-name">{title}</span>
          <span className="questionnaire-group-sub">{subtitle}</span>
        </button>
        <span className="group-count">{count}</span>
        <span className={`source-badge ${sourceTone}`}>{source}</span>
        <span className={`status-chip ${statusTone === "warn" ? "warn" : ""}`}>{status}</span>
        {actions}
      </div>
      {open ? <div className="questionnaire-group-body">{children}</div> : null}
    </article>
  );
}

export function AcceleratorWorkspaceQuestionListHeader() {
  return (
    <div className="question-list-header">
      <span />
      <span>Question</span>
      <span>Type</span>
      <span>Maps to</span>
      <span>Required</span>
      <span />
    </div>
  );
}

export function AcceleratorWorkspaceQuestionRow({
  index,
  mapTo,
  name,
  onClick,
  open,
  questionType,
  required,
}: {
  index: number;
  mapTo: ReactNode;
  name: ReactNode;
  onClick?: () => void;
  open: boolean;
  questionType: ReactNode;
  required: boolean;
}) {
  return (
    <button className={`question-row ${open ? "selected" : ""}`} onClick={onClick} type="button">
      <span className="q-index">{String(index + 1).padStart(2, "0")}</span>
      <span className="q-name">{name}</span>
      <span className="q-type">{questionType}</span>
      <span className="q-map">{mapTo}</span>
      <span className={`q-required ${required ? "req" : "opt"}`}>{required ? "Required" : "Optional"}</span>
      <span className={`q-caret ${open ? "open" : ""}`}><ChevronRight size={13} /></span>
    </button>
  );
}

export function AcceleratorWorkspaceQuestionInspectorPanel({
  children,
  eyebrow,
  onClose,
  subtitle,
  title,
}: {
  children: ReactNode;
  eyebrow?: ReactNode;
  onClose?: () => void;
  subtitle?: ReactNode;
  title: ReactNode;
}) {
  return (
    <aside aria-label="Question settings" className="question-inspector-panel">
      <div className="question-inspector-head">
        <div className="question-inspector-titleblock">
          {eyebrow ? <div className="question-inspector-eyebrow">{eyebrow}</div> : null}
          <div className="question-inspector-title">{title}</div>
          {subtitle ? <div className="question-inspector-subtitle">{subtitle}</div> : null}
        </div>
        <button aria-label="Close question settings" className="question-inspector-close" onClick={onClose} type="button">
          <X size={15} />
        </button>
      </div>
      <div className="question-inspector-body">
        {children}
      </div>
    </aside>
  );
}

export function AcceleratorWorkspaceQuestionDetail({
  children,
  helper,
  meta,
  prompt,
  wiring,
}: {
  children: ReactNode;
  helper: ReactNode;
  meta: ReactNode;
  prompt: ReactNode;
  wiring?: ReactNode;
}) {
  return (
    <div className="question-detail">
      <div className="member-question-preview">
        <div className="preview-eyebrow">Member sees this</div>
        <div className="preview-prompt">{prompt}</div>
        <div className="preview-helper">{helper}</div>
        {children}
        <div className="preview-meta">{meta}</div>
      </div>
      {wiring}
    </div>
  );
}

export function AcceleratorWorkspaceQuestionWiring({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <details className="question-wiring">
      <summary>Wiring and mapping</summary>
      {children}
    </details>
  );
}

export function AcceleratorWorkspaceQuestionAnswerMock({
  children,
  type,
}: {
  children: ReactNode;
  type: string;
}) {
  return <div className={`answer-mock ${type}`}>{children}</div>;
}
