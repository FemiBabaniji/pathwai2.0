import type { ReactNode } from "react";
import { workspaceTokenEditorClassNames } from "../AcceleratorWorkspaceBuilderTokens";

export function PortalWidgetSidebarSection({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <section className={workspaceTokenEditorClassNames.section}>
      <div className={workspaceTokenEditorClassNames.sectionLabel}>{label}</div>
      {children}
    </section>
  );
}

export function PortalWidgetSidebarLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className={workspaceTokenEditorClassNames.contractLine}>
      <span className={workspaceTokenEditorClassNames.contractLabel}>{label}</span>
      <span className={workspaceTokenEditorClassNames.contractValue}>{value}</span>
    </div>
  );
}

export function PortalWidgetSidebarTokenButton({
  meta,
  onClick,
  token,
}: {
  meta: string;
  onClick?: () => void;
  token: string;
}) {
  return (
    <button
      className={workspaceTokenEditorClassNames.tokenButton}
      onClick={onClick}
      type="button"
    >
      <span className={workspaceTokenEditorClassNames.tokenCode}>{`{${token}}`}</span>
      <span className={workspaceTokenEditorClassNames.tokenMeta}>{meta}</span>
    </button>
  );
}

export function PortalWidgetSidebarList({ children }: { children: ReactNode }) {
  return <div className={workspaceTokenEditorClassNames.tokenList}>{children}</div>;
}
