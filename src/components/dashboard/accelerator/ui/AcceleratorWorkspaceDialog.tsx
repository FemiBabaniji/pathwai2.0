import type { InputHTMLAttributes, ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import {
  workspaceDialogClassNames,
  workspaceTemplateCardStyle,
} from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceOverlayCard({
  children,
  description,
  footer,
  onClose,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  title: ReactNode;
}) {
  return (
    <div className={workspaceDialogClassNames.overlay}>
      <section className={workspaceDialogClassNames.card}>
        <header className={workspaceDialogClassNames.header}>
          <div className={workspaceDialogClassNames.headerText}>
            <h2 className={workspaceDialogClassNames.title}>{title}</h2>
            {description ? <p className={workspaceDialogClassNames.description}>{description}</p> : null}
          </div>
          <button
            aria-label="Close"
            className={workspaceDialogClassNames.closeButton}
            onClick={onClose}
            type="button"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </header>
        <div className={workspaceDialogClassNames.body}>{children}</div>
        {footer ? <footer className={workspaceDialogClassNames.footer}>{footer}</footer> : null}
      </section>
    </div>
  );
}

export function AcceleratorWorkspaceDialogField({ children, label }: { children: ReactNode; label: ReactNode }) {
  return (
    <div className={workspaceDialogClassNames.field}>
      <span className={workspaceDialogClassNames.fieldLabel}>{label}</span>
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceDialogInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`${workspaceDialogClassNames.input} ${className}`}
    />
  );
}

export function AcceleratorWorkspaceDialogStack({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceDialogClassNames.stack}>{children}</div>;
}

export function AcceleratorWorkspaceDialogNotice({ children }: { children: ReactNode }) {
  return <div className={workspaceDialogClassNames.notice}>{children}</div>;
}

export function AcceleratorWorkspaceTemplateGrid({
  children,
  label,
}: {
  children: ReactNode;
  label: ReactNode;
}) {
  return (
    <fieldset className={workspaceDialogClassNames.templateShell}>
      <legend className={workspaceDialogClassNames.fieldLabel}>{label}</legend>
      <div className={workspaceDialogClassNames.templateGrid}>{children}</div>
    </fieldset>
  );
}

export function AcceleratorWorkspaceTemplateCard({
  active = false,
  description,
  icon,
  onClick,
  title,
}: {
  active?: boolean;
  description: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  title: ReactNode;
}) {
  return (
    <button
      aria-pressed={active}
      className={workspaceDialogClassNames.templateCard}
      onClick={onClick}
      style={workspaceTemplateCardStyle(active)}
      type="button"
    >
      <div className={workspaceDialogClassNames.templateIcon}>{icon}</div>
      <div className={workspaceDialogClassNames.templateTitle}>{title}</div>
      <div className={workspaceDialogClassNames.templateDescription}>{description}</div>
    </button>
  );
}

export function AcceleratorWorkspaceSelectShell({ icon, label }: { icon?: ReactNode; label: ReactNode }) {
  return (
    <button
      className={workspaceDialogClassNames.selectShell}
      type="button"
    >
      {icon}
      <span className={workspaceDialogClassNames.selectLabel}>{label}</span>
      <ChevronDown className={workspaceDialogClassNames.selectChevron} strokeWidth={1.8} />
    </button>
  );
}

export function AcceleratorWorkspaceSelectWrap({ children }: { children: ReactNode }) {
  return <div className={workspaceDialogClassNames.selectWrap}>{children}</div>;
}

export function AcceleratorWorkspaceSelectDropdown({ children }: { children: ReactNode }) {
  return <div className={workspaceDialogClassNames.selectDropdown}>{children}</div>;
}

export function AcceleratorWorkspaceSelectOption({
  action = false,
  children,
  onClick,
}: {
  action?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={`${workspaceDialogClassNames.selectOption} ${action ? workspaceDialogClassNames.selectOptionAction : ""}`}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
