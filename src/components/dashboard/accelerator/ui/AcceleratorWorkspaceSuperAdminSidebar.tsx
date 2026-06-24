import { Activity, BookOpen, Building, History, Inbox, Layers3, LineChart, Plug, Rocket, SquareStack, Workflow } from "lucide-react";
import type {
  SuperAdminNavigationIconId,
  SuperAdminNavigationModel,
} from "@/lib/accelerator/platform/super-admin-navigation";
import { AcceleratorWorkspaceReferenceSidebar } from "./AcceleratorWorkspaceSidebar";

export function AcceleratorWorkspaceSuperAdminSidebar({
  model,
  presentation = "desktop",
}: {
  model: SuperAdminNavigationModel;
  presentation?: "desktop" | "drawer";
}) {
  return (
    <AcceleratorWorkspaceReferenceSidebar
      groups={model.groups.map((group) => ({
        label: group.label,
        items: group.items.map((item) => ({
          active: item.active,
          count: item.count,
          href: item.href,
          icon: renderSuperAdminSidebarIcon(item.iconId),
          label: item.label,
          variant: item.variant,
        })),
      }))}
      presentation={presentation}
      showHeader={false}
      subtitle={model.subtitle}
      title={model.title}
    />
  );
}

function renderSuperAdminSidebarIcon(iconId: SuperAdminNavigationIconId) {
  switch (iconId) {
    case "activity":
      return <Activity size={14} />;
    case "book-open":
      return <BookOpen size={14} />;
    case "building":
      return <Building size={14} />;
    case "connectors":
      return <Plug size={14} />;
    case "history":
      return <History size={14} />;
    case "inbox":
      return <Inbox size={14} />;
    case "layers":
      return <Layers3 size={14} />;
    case "line-chart":
      return <LineChart size={14} />;
    case "releases":
      return <Rocket size={14} />;
    case "runs":
      return <Workflow size={14} />;
    case "solutions":
      return <SquareStack size={14} />;
  }
}
