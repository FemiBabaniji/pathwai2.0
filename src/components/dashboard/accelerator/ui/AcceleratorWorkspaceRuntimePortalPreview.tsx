import type { ReactNode } from "react";
import { workspaceRuntimePortalClassNames } from "./AcceleratorWorkspaceBuilderTokens";

export type AcceleratorWorkspaceRuntimePortalFrame = {
  memberInitials: ReactNode;
  memberName: ReactNode;
  memberRole: ReactNode;
  subtitle: ReactNode;
  tenantName: ReactNode;
  title: ReactNode;
};

export function AcceleratorWorkspaceRuntimePortalPreview({
  children,
  frame,
  mode = "dashboard",
}: {
  children: ReactNode;
  frame: AcceleratorWorkspaceRuntimePortalFrame;
  mode?: "dashboard" | "workspace";
}) {
  return (
    <div className={workspaceRuntimePortalClassNames.chrome}>
      <div className={workspaceRuntimePortalClassNames.nav}>
        <div className={workspaceRuntimePortalClassNames.navLeft}>
          <span className={workspaceRuntimePortalClassNames.brand}>{frame.tenantName}</span>
          <span className={workspaceRuntimePortalClassNames.navTitle}>My portfolio</span>
        </div>
        <div className={workspaceRuntimePortalClassNames.user}>
          <span className={workspaceRuntimePortalClassNames.avatar}>{frame.memberInitials}</span>
          <span className={workspaceRuntimePortalClassNames.userName}>{frame.memberName}</span>
          <span className={workspaceRuntimePortalClassNames.badge}>{frame.memberRole}</span>
        </div>
      </div>
      {mode === "dashboard" ? (
        <div className={workspaceRuntimePortalClassNames.hero}>
          <h2 className={workspaceRuntimePortalClassNames.title}>{frame.title}</h2>
          <p className={workspaceRuntimePortalClassNames.subtitle}>{frame.subtitle}</p>
        </div>
      ) : null}
      {children}
    </div>
  );
}
