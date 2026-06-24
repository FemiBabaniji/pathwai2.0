import { CheckCircle2, History, Network, RotateCcw } from "lucide-react";
import type { PortalBuilderWorkspaceModel } from "./portal-builder-model";

export function PortalPublishPanel({ model }: { model: PortalBuilderWorkspaceModel }) {
  return (
    <footer className="border-t border-[rgba(27,27,24,0.08)] bg-white p-4 text-[#1B1B18]">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase text-[#87857C]">
            <Network size={14} />
            Primitive publish path
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {model.publishChecks.map((check) => (
              <div key={check.checkId} className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <CheckCircle2 size={14} className="text-[#1F7A4D]" />
                  {check.label}
                </div>
                <div className="mt-1 break-words text-xs text-[#87857C]">{check.primitiveId}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] p-3">
          <div className="text-xs font-medium uppercase text-[#87857C]">Release and instantiate</div>
          <div className="mt-3 grid gap-2 break-all text-xs text-[#46443E]" style={{ overflowWrap: "anywhere" }}>
            <span>Release: {model.release.releaseId}</span>
            <span>Primitive release: {model.release.primitiveReleaseId}</span>
            <span>Instantiate: {model.instantiation.primitiveId}</span>
            <span>Business function: {model.instantiation.businessFunctionId}</span>
            <span>Transition: {model.instantiation.transition}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white px-2.5 py-1.5 text-xs">
              <RotateCcw size={13} />
              replay projections
            </button>
            <button className="inline-flex items-center gap-2 rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white px-2.5 py-1.5 text-xs">
              <History size={13} />
              lineage
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
