import { CheckCircle2, Eye, Rocket, Save, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { PortalPreviewModeSwitch } from "./PortalPreviewModeSwitch";
import type { PortalBuilderWorkspaceModel } from "./portal-builder-model";

export function PortalBuilderTopBar({ model }: { model: PortalBuilderWorkspaceModel }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 bg-[#F6F5F2] px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase text-[#87857C]">Portal builder</span>
        {model.portalTypes.map((type) => (
          <span
            key={type.id}
            className={`rounded-[6px] border px-2.5 py-1 text-xs ${type.id === "member" ? "border-[rgba(27,27,24,0.18)] bg-white text-[#1B1B18]" : "border-[rgba(27,27,24,0.10)] bg-white text-[#46443E]"}`}
          >
            {type.label}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip icon={<Save size={14} />} label="Draft" tone="neutral" />
        <StatusChip icon={<Eye size={14} />} label="Preview" tone="neutral" />
        <StatusChip icon={<CheckCircle2 size={14} />} label="Publishable" tone="success" />
        <PortalPreviewModeSwitch />
        <button className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white px-3 text-xs font-medium text-[#46443E]">
          <Undo2 size={14} />
          Rollback
        </button>
        <button
          className="inline-flex h-9 items-center gap-2 rounded-[6px] bg-[#1B1B18] px-3 text-xs font-medium text-white"
          data-primitive-route={model.primitiveRoutePlan.publish}
        >
          <Rocket size={14} />
          Publish
        </button>
      </div>
    </header>
  );
}

function StatusChip({
  icon,
  label,
  tone,
}: {
  icon: ReactNode;
  label: string;
  tone: "neutral" | "success";
}) {
  const classes = tone === "success"
    ? "border-[rgba(31,122,77,0.16)] bg-[#E8F2EC] text-[#1F7A4D]"
    : "border-[rgba(27,27,24,0.10)] bg-white text-[#46443E]";
  return (
    <span className={`inline-flex h-8 items-center gap-1.5 rounded-[6px] border px-2.5 text-xs ${classes}`}>
      {icon}
      {label}
    </span>
  );
}
