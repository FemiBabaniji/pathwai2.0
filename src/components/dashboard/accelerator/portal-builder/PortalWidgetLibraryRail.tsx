import { Database, GripVertical, LayoutTemplate, Search } from "lucide-react";
import type { ReactNode } from "react";
import type { PortalBuilderWorkspaceModel } from "./portal-builder-model";

const templates = [
  { id: "member_portfolio", label: "Member portfolio" },
  { id: "honoree_member_portfolio", label: "Honoree member portfolio" },
  { id: "document_room", label: "Document room template" },
];

export function PortalWidgetLibraryRail({ model }: { model: PortalBuilderWorkspaceModel }) {
  return (
    <aside className="min-w-0 border-b border-[rgba(27,27,24,0.08)] bg-white p-4 lg:border-b-0 lg:border-r">
      <label className="flex h-9 items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white px-3 text-xs text-[#87857C]">
        <Search size={14} />
        Search widgets
      </label>
      <RailSection icon={<GripVertical size={14} />} title="Blocks">
        {model.blocks.slice(0, 8).map((block) => (
          <div key={block.blockId} className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-2" data-dnd-kit-sortable={block.blockId}>
            <div className="text-sm font-medium text-[#1B1B18]">{block.label}</div>
            <div className="mt-1 text-xs text-[#87857C]">{block.category} / {block.projectionPrimitiveId}</div>
          </div>
        ))}
      </RailSection>
      <RailSection icon={<Database size={14} />} title="Data sources">
        {model.sourceMappings.map((source) => (
          <span key={source.mappingId} className="rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-xs text-[#46443E]">
            {source.sourceKind} / {source.objectClass}
          </span>
        ))}
      </RailSection>
      <RailSection icon={<LayoutTemplate size={14} />} title="Templates">
        {templates.map((template) => (
          <span key={template.id} className="break-words rounded-[6px] border border-[rgba(27,27,24,0.08)] bg-white px-2.5 py-1 text-xs text-[#46443E]">
            {template.label}
          </span>
        ))}
      </RailSection>
    </aside>
  );
}

function RailSection({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <section className="mt-5">
      <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase text-[#87857C]">
        {icon}
        {title}
      </div>
      <div className="grid gap-2">{children}</div>
    </section>
  );
}
