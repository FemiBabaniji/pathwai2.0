import type { ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { AcceleratorWorkspaceStatusPill } from "./AcceleratorWorkspaceBadges";
import { AcceleratorWorkspacePreviewIcon, type AcceleratorWorkspacePreviewTone } from "./AcceleratorWorkspacePreview";
import { workspaceBuilderClassNames } from "./AcceleratorWorkspaceBuilderTokens";
import type { WorkspaceTone } from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceBuilderCanvas({
  children,
}: {
  children: ReactNode;
}) {
  return <main className={workspaceBuilderClassNames.canvas}>{children}</main>;
}

export function AcceleratorWorkspaceBuilderSection({
  children,
  action,
  description,
  id,
  label,
}: {
  children: ReactNode;
  action?: ReactNode;
  description?: ReactNode;
  id?: string;
  label: string;
}) {
  return (
    <section className={workspaceBuilderClassNames.section} id={id}>
      <div className={workspaceBuilderClassNames.sectionHeader}>
        <div className={workspaceBuilderClassNames.sectionTitle}>{label}</div>
        {action ? <div className={workspaceBuilderClassNames.sectionAction}>{action}</div> : null}
      </div>
      {description ? <p className={workspaceBuilderClassNames.sectionDescription}>{description}</p> : null}
      {children}
    </section>
  );
}

export function AcceleratorWorkspaceBuilderFieldGrid({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceBuilderClassNames.fieldGrid}>{children}</div>;
}

export function AcceleratorWorkspaceBuilderField({
  label,
  mono,
  value,
}: {
  label: string;
  mono: boolean;
  value: string;
}) {
  return (
    <label className={workspaceBuilderClassNames.fieldShell}>
      <span className={workspaceBuilderClassNames.fieldLabel}>{label}</span>
      <span className={workspaceBuilderClassNames.fieldValue}>
        <span className={`${workspaceBuilderClassNames.fieldText} ${mono ? "font-mono" : ""}`}>{value}</span>
        <ChevronDown size={16} />
      </span>
    </label>
  );
}

export function AcceleratorWorkspaceBoundList({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.boundList}>
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceBoundListEmpty({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceBuilderClassNames.empty}>{children}</div>;
}

export function AcceleratorWorkspaceSourceBindingCard({
  active = false,
  count,
  icon,
  iconTone,
  label,
  metadata,
  onClick,
  status,
  tone,
}: {
  active?: boolean;
  count: ReactNode;
  icon: ReactNode;
  iconTone: AcceleratorWorkspacePreviewTone;
  label: ReactNode;
  metadata: ReactNode;
  onClick?: () => void;
  status: ReactNode;
  tone: WorkspaceTone;
}) {
  const className = `${workspaceBuilderClassNames.sourceCard} ${onClick ? "w-full cursor-pointer text-left transition hover:bg-[#FBFBFA]" : ""} ${active ? "bg-[#E6F1FB] shadow-[inset_3px_0_0_#185FA5]" : ""}`;
  const content = (
    <div className="flex min-w-0 items-start gap-4">
      <div className="pt-0.5">
        <AcceleratorWorkspacePreviewIcon tone={iconTone}>{icon}</AcceleratorWorkspacePreviewIcon>
      </div>
      <div className={`${workspaceBuilderClassNames.sourceText} min-w-0 flex-1`}>
        <div className={`${workspaceBuilderClassNames.sourceTitleRow} items-center`}>
          <span className={workspaceBuilderClassNames.sourceTitle}>{label}</span>
          <AcceleratorWorkspaceStatusPill size="table" tone={tone}>{status}</AcceleratorWorkspaceStatusPill>
          <span className={workspaceBuilderClassNames.sourceCount}>{count}</span>
        </div>
        <div className={workspaceBuilderClassNames.sourceMeta}>{metadata}</div>
        <div className="mt-4 flex items-center gap-2 text-[12px] text-[#9A9790]">
          <span className={workspaceBuilderClassNames.squareMark} />
          <span>Question block group</span>
        </div>
      </div>
    </div>
  );
  if (onClick) {
    return (
      <button className={className} onClick={onClick} type="button">
        {content}
      </button>
    );
  }
  return (
    <div className={className}>
      {content}
    </div>
  );
}

export function AcceleratorWorkspaceSourceQuestionGroupList({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceBuilderClassNames.sourceQuestionGroupList}>{children}</div>;
}

export function AcceleratorWorkspaceSourceQuestionGroupRow({
  count,
  onClick,
  title,
}: {
  count: ReactNode;
  onClick?: () => void;
  title: ReactNode;
}) {
  return (
    <button className={workspaceBuilderClassNames.sourceQuestionGroupRow} onClick={onClick} type="button">
      <span className={workspaceBuilderClassNames.sourceQuestionGroupTitle}>{title}</span>
      <span className={workspaceBuilderClassNames.sourceQuestionGroupCount}>{count}</span>
    </button>
  );
}

export function AcceleratorWorkspaceBlockSummaryRow({
  awaitingSchema,
  fullyBound,
  total,
}: {
  awaitingSchema: number;
  fullyBound: number;
  total: number;
}) {
  return (
    <div className={workspaceBuilderClassNames.blockSummary}>
      <span className={workspaceBuilderClassNames.squareMark} />
      <span>{total} blocks</span>
      <span>·</span>
      <span>{fullyBound} fully bound</span>
      {awaitingSchema > 0 ? (
        <>
          <span>·</span>
          <span className={workspaceBuilderClassNames.blockSummaryWarning}>{awaitingSchema} awaiting source schema</span>
        </>
      ) : null}
    </div>
  );
}

export function AcceleratorWorkspaceSourceBindingRow({
  label,
  mono,
  status,
  tone,
  value,
}: {
  label: ReactNode;
  mono?: boolean;
  status: ReactNode;
  tone: WorkspaceTone;
  value: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.sourceCard}>
      <div className={workspaceBuilderClassNames.sourceTitle}>{label}</div>
      <div className={`${workspaceBuilderClassNames.sourceMeta} ${mono ? "font-mono" : ""}`}>
        {value}
      </div>
      <AcceleratorWorkspaceStatusPill size="table" tone={tone}>
        {status}
      </AcceleratorWorkspaceStatusPill>
    </div>
  );
}

export function AcceleratorWorkspaceAddRow({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.addRow}>
      <Plus size={20} />
      <span>{children}</span>
    </div>
  );
}

export function AcceleratorWorkspaceAvailableBlockList({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceBuilderClassNames.availableList}>{children}</div>;
}

export function AcceleratorWorkspaceAddBlockDropdown({
  children,
  label,
  open,
  onToggle,
}: {
  children: ReactNode;
  label: ReactNode;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={workspaceBuilderClassNames.addDropdown}>
      <button className={workspaceBuilderClassNames.addDropdownButton} onClick={onToggle} type="button">
        <span>{label}</span>
        <ChevronDown size={16} />
      </button>
      {open ? <AcceleratorWorkspaceAvailableBlockList>{children}</AcceleratorWorkspaceAvailableBlockList> : null}
    </div>
  );
}

export function AcceleratorWorkspaceAvailableBlockRow({
  action,
  primitive,
  title,
}: {
  action: ReactNode;
  primitive: ReactNode;
  title: ReactNode;
}) {
  return (
    <div className={workspaceBuilderClassNames.availableRow}>
      <div className={workspaceBuilderClassNames.sourceText}>
        <div className={workspaceBuilderClassNames.availableTitle}>{title}</div>
        <div className={workspaceBuilderClassNames.availablePrimitive}>{primitive}</div>
      </div>
      {action}
    </div>
  );
}

export function AcceleratorWorkspaceBlockRowActions({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceBuilderClassNames.rowActions}>{children}</div>;
}

export function AcceleratorWorkspaceBlockInspector({
  sections,
}: {
  sections: readonly {
    lines: readonly { label: ReactNode; value: ReactNode }[];
    title: ReactNode;
  }[];
}) {
  return (
    <div className={workspaceBuilderClassNames.inspector}>
      <div className={workspaceBuilderClassNames.inspectorGrid}>
        {sections.map((section, index) => (
          <section className={workspaceBuilderClassNames.inspectorSection} key={index}>
            <div className={workspaceBuilderClassNames.inspectorTitle}>{section.title}</div>
            {section.lines.map((line, lineIndex) => (
              <div className={workspaceBuilderClassNames.inspectorLine} key={lineIndex}>
                <span className={workspaceBuilderClassNames.inspectorLabel}>{line.label}</span>
                <span className={workspaceBuilderClassNames.inspectorValue}>{line.value}</span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
