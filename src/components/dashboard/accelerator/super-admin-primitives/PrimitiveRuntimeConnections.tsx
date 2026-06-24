"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, Loader2, Plug } from "lucide-react";
import { primitivesClassNames } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import type { SuperAdminPrimitiveModule } from "@/lib/accelerator/platform/super-admin-primitives";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type ExecutionStatus = "idle" | "running" | "succeeded" | "failed";

export function PrimitiveRuntimeConnections({
  module,
  selectedTenant,
  tenantOptions,
}: {
  module: SuperAdminPrimitiveModule;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  const execution = usePrimitiveExecution({ module, selectedTenant });
  const directoryGenerator = module.runtimeAdapter === "accelerator.directory_app.generator.v1";
  const primaryOpensGeneratedRoute = directoryGenerator && Boolean(execution.generatedRoutePath);
  const primaryLabel = execution.isRunning
    ? "Generating"
    : primaryOpensGeneratedRoute
      ? "Open"
      : directoryGenerator
        ? "Generate"
        : "Execute";
  const PrimaryIcon = primaryOpensGeneratedRoute ? ExternalLink : Plug;

  return (
    <div className={primitivesClassNames.runtimeShell}>
      <div className={primitivesClassNames.runtimeControl}>
        <span className="relative min-w-0 flex-1">
          <select
            aria-label="Connect tenant"
            className={primitivesClassNames.runtimeSelect}
            onChange={(event) => execution.setTenantSlug(event.target.value)}
            value={execution.tenantSlug}
          >
            {tenantOptions.map((tenant) => (
              <option key={tenant.tenantSlug} value={tenant.tenantSlug}>{tenant.tenantName}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 coarray-ws-text-faint" size={12} />
        </span>
        <button
          className={primitivesClassNames.runtimeButton}
          disabled={execution.isRunning || (!primaryOpensGeneratedRoute && module.status === "blocked")}
          onClick={primaryOpensGeneratedRoute ? execution.openGeneratedRoute : execution.executeModule}
          type="button"
        >
          {execution.isRunning ? <Loader2 className="animate-spin" size={12} /> : <PrimaryIcon size={12} />}
          {primaryLabel}
        </button>
      </div>
      <div className={primitivesClassNames.runtimeMeta}>
        <span>MCP output bus</span>
        <span>/</span>
        <span>Temporal worker</span>
        <span>/</span>
        <span>{module.group.replaceAll("_", " ")}</span>
      </div>
      {execution.message ? (
        <div className={execution.state === "failed" ? "coarray-type-note coarray-ws-text-danger" : "coarray-type-note coarray-ws-text-success"}>
          {execution.message}
        </div>
      ) : null}
      {execution.generatedRoutePath || execution.operatorRoutePath ? (
        <div className="flex flex-wrap gap-1.5">
          {execution.generatedRoutePath ? (
            <GeneratedRouteLink href={execution.generatedRoutePath} label="Open directory" />
          ) : null}
          {execution.operatorRoutePath ? (
            <GeneratedRouteLink href={execution.operatorRoutePath} label="Open operator" />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function usePrimitiveExecution({
  module,
  selectedTenant,
}: {
  module: SuperAdminPrimitiveModule;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const router = useRouter();
  const [tenantSlug, setTenantSlug] = useState(selectedTenant.tenantSlug);
  const [state, setState] = useState<ExecutionStatus>("idle");
  const [generatedRoutePath, setGeneratedRoutePath] = useState<string | null>(null);
  const [operatorRoutePath, setOperatorRoutePath] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const resolvedGeneratedRoutePath = generatedRoutePath ?? (
    tenantSlug === selectedTenant.tenantSlug ? module.domainHref : null
  );
  const resolvedOperatorRoutePath = operatorRoutePath ?? (
    tenantSlug === selectedTenant.tenantSlug ? module.operatorHref : null
  );

  function updateTenantSlug(value: string) {
    setTenantSlug(value);
    setGeneratedRoutePath(null);
    setOperatorRoutePath(null);
    setMessage(null);
    setState("idle");
  }

  async function executeModule() {
    setState("running");
    setGeneratedRoutePath(null);
    setOperatorRoutePath(null);
    setMessage(null);
    const result = await executePrimitiveModule({ module, tenantSlug });
    setState(result.state);
    setGeneratedRoutePath(result.generatedRoutePath);
    setOperatorRoutePath(result.operatorRoutePath);
    setMessage(result.message);
    if (result.state === "succeeded") router.refresh();
  }

  function openGeneratedRoute() {
    if (resolvedGeneratedRoutePath) {
      window.location.href = resolvedGeneratedRoutePath;
    }
  }

  return {
    executeModule,
    generatedRoutePath: resolvedGeneratedRoutePath,
    isRunning: state === "running",
    message,
    openGeneratedRoute,
    operatorRoutePath: resolvedOperatorRoutePath,
    setTenantSlug: updateTenantSlug,
    state,
    tenantSlug,
  };
}

async function executePrimitiveModule(args: {
  module: SuperAdminPrimitiveModule;
  tenantSlug: string;
}) {
  try {
    const payload = await postPrimitiveExecution(args);
    const routePath = typeof payload.routePath === "string" ? payload.routePath : null;
    const operatorRoutePath = typeof payload.operatorRoutePath === "string" ? payload.operatorRoutePath : null;
    const profileCount = typeof payload.profileCount === "number" ? payload.profileCount : null;
    return {
      generatedRoutePath: routePath,
      message: buildExecutionMessage({ operatorRoutePath, profileCount, routePath }),
      operatorRoutePath,
      state: "succeeded" as const,
    };
  } catch (error) {
    return {
      generatedRoutePath: null,
      message: error instanceof Error ? error.message : "Primitive function execution failed.",
      operatorRoutePath: null,
      state: "failed" as const,
    };
  }
}

function GeneratedRouteLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      className={primitivesClassNames.runtimeLink}
      href={href}
    >
      <span className="truncate">{label}</span>
      <ExternalLink className="h-3 w-3 shrink-0 coarray-ws-text-faint" />
    </a>
  );
}

async function postPrimitiveExecution(args: {
  module: SuperAdminPrimitiveModule;
  tenantSlug: string;
}) {
  const response = await fetch(`/api/admin/accelerator/primitives/functions/${encodeURIComponent(args.module.id)}/execute`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      appSlug: args.module.runtimeAdapter === "accelerator.directory_app.generator.v1" ? "directory" : undefined,
      tenantSlug: args.tenantSlug,
    }),
  });
  const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(readErrorMessage(payload) ?? `Primitive execution failed with HTTP ${response.status}.`);
  }
  return payload;
}

function buildExecutionMessage(args: {
  operatorRoutePath: string | null;
  profileCount: number | null;
  routePath: string | null;
}) {
  if (args.routePath && args.operatorRoutePath) {
    return `Generated ${args.profileCount ?? 0} profiles at ${args.routePath} and ${args.operatorRoutePath}.`;
  }
  if (args.routePath) {
    return `Generated ${args.profileCount ?? 0} profiles at ${args.routePath}.`;
  }
  return "Primitive function execution succeeded.";
}

function readErrorMessage(payload: Record<string, unknown>) {
  return typeof payload.error === "string" && payload.error.trim().length > 0
    ? payload.error
    : null;
}
