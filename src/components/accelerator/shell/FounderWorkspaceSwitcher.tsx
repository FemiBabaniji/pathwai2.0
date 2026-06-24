"use client";

import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";

type FounderWorkspaceSwitcherProps = {
  activeView: "directory" | "profile";
  directoryHref?: string | null;
  profileHref: string;
};

function FounderWorkspaceLink({
  active,
  href,
  label,
}: {
  active: boolean;
  href: string;
  label: string;
}) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <a
      href={href}
      aria-current={active ? "page" : undefined}
      className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition"
      style={{
        background: active ? theme.palette.text : theme.palette.surface,
        border: `1px solid ${active ? theme.palette.text : theme.border.subtle}`,
        boxShadow: active ? "0 10px 24px rgba(23, 21, 25, 0.14)" : "none",
        color: active ? theme.palette.surface : theme.palette.text,
      }}
    >
      {label}
    </a>
  );
}

export function FounderWorkspaceSwitcher({
  activeView,
  directoryHref = null,
  profileHref,
}: FounderWorkspaceSwitcherProps) {
  if (!profileHref && !directoryHref) {
    return null;
  }

  return (
    <nav
      aria-label="Founder workspace"
      className="flex flex-wrap items-center gap-2"
    >
      <FounderWorkspaceLink
        active={activeView === "profile"}
        href={profileHref}
        label="Profile"
      />
      {directoryHref ? (
        <FounderWorkspaceLink
          active={activeView === "directory"}
          href={directoryHref}
          label="Directory"
        />
      ) : null}
    </nav>
  );
}
