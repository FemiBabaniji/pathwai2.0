import { AlertTriangle, GitBranch, KeyRound, ListChecks } from "lucide-react";
import type { ReactNode } from "react";
import type {
  PortalBuilderBlock,
  PortalBlockInstance,
  PortalBuilderPrimitiveRoutePlan,
} from "@/lib/accelerator/portal-builder";

const tabs = ["Content", "Data", "Actions", "Visibility", "Style"] as const;

export function PortalWidgetInspector({
  block,
  instance,
  routePlan,
}: {
  block: PortalBuilderBlock | null;
  instance: PortalBlockInstance | null;
  routePlan: PortalBuilderPrimitiveRoutePlan;
}) {
  return (
    <aside className="min-w-0 border-t border-[rgba(27,27,24,0.08)] bg-white p-4 lg:border-l lg:border-t-0">
      <div className="text-xs font-medium uppercase text-[#87857C]">Inspector</div>
      <div className="mt-3 flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <span key={tab} className={`rounded-[6px] px-2.5 py-1 text-xs ${tab === "Data" ? "bg-[#1B1B18] text-white" : "bg-[#F6F5F2] text-[#46443E]"}`}>
            {tab}
          </span>
        ))}
      </div>
      {block && instance ? (
        <div className="mt-4 grid gap-4">
          <InspectorBlock icon={<ListChecks size={14} />} title="Contract">
            <Line label="Widget" value={block.widgetId} />
            <Line label="Object classes" value={block.supportedObjectClasses.join(", ")} />
            <Line label="Projection" value={block.projectionPrimitiveId} />
          </InspectorBlock>
          <InspectorBlock icon={<KeyRound size={14} />} title="Bindings">
            <Line label="Source kinds" value={block.sourceBindingKinds.join(", ")} />
            <Line label="Current source" value={instance.dataBinding?.sourceBindingKind ?? "unbound"} />
            <Line label="Release scoped" value={instance.dataBinding?.releaseScoped ? "yes" : "no"} />
          </InspectorBlock>
          <InspectorBlock icon={<GitBranch size={14} />} title="Actions">
            {block.primitiveActionBindings.map((action) => (
              <Line key={action.actionId} label={action.actionId} value={action.businessFunctionId ?? action.primitiveId} />
            ))}
          </InspectorBlock>
          <div className="rounded-[8px] border border-[#F0D6B7] bg-[#FFF8ED] p-3 text-xs text-[#6A4B1F]">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle size={14} />
              Broken binding warnings
            </div>
            <p className="mt-2 leading-5">No broken bindings. Live reads use {routePlan.runtimeReads[0]} and lineage opens through {routePlan.runtimeReads[1]}.</p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-[#87857C]">Select a widget to inspect bindings and lineage.</p>
      )}
    </aside>
  );
}

function InspectorBlock({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase text-[#87857C]">
        {icon}
        {title}
      </div>
      <div className="grid gap-2">{children}</div>
    </section>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-2.5 py-2">
      <div className="text-[11px] uppercase text-[#87857C]">{label}</div>
      <div className="mt-1 break-words text-xs font-medium text-[#46443E]">{value}</div>
    </div>
  );
}
