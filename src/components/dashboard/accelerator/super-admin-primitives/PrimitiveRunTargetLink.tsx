import { ExternalLink } from "lucide-react";
import {
  primitivesClassNames,
  primitivesCx,
} from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import type { SuperAdminPrimitiveRun } from "@/lib/accelerator/platform/super-admin-primitives";

export function PrimitiveRunTargetLink({ run }: { run: SuperAdminPrimitiveRun }) {
  const target = run.routePath ?? run.outputRef ?? run.primitiveRunId;
  if (!run.routePath) {
    return <div className="coarray-type-caption min-w-0 break-words coarray-ws-text-muted">{run.status ?? "recorded"} / {target}</div>;
  }

  return (
    <div className="coarray-type-caption flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 coarray-ws-text-muted">
      <span>{run.status ?? "recorded"} /</span>
      <PrimitiveRouteAnchor href={run.routePath} label={run.routePath} />
      {run.operatorRoutePath ? (
        <>
          <span>/</span>
          <PrimitiveRouteAnchor href={run.operatorRoutePath} label="operator" />
        </>
      ) : null}
    </div>
  );
}

function PrimitiveRouteAnchor({ href, label }: { href: string; label: string }) {
  return (
    <a
      className={primitivesCx(primitivesClassNames.link, "max-w-full coarray-ws-text-ink coarray-ws-hover-soft")}
      href={href}
    >
      <span className="truncate">{label}</span>
      <ExternalLink className="h-3 w-3 shrink-0 coarray-ws-text-faint" />
    </a>
  );
}
