"use client";

import { useState } from "react";
import { ChevronRight, Database } from "lucide-react";
import { PrimitiveRuntimeConnections } from "@/components/dashboard/accelerator/super-admin-primitives/PrimitiveRuntimeConnections";
import { PrimitiveRunTargetLink } from "@/components/dashboard/accelerator/super-admin-primitives/PrimitiveRunTargetLink";
import {
  primitiveBindingTone,
  primitivesClassNames,
  primitiveStatusTone,
} from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesTokens";
import { AcceleratorWorkspaceStatusPill } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { SuperAdminPrimitiveModule } from "@/lib/accelerator/platform/super-admin-primitives";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export function PrimitiveModuleCatalog({
  initialModuleId,
  modules,
  selectedTenant,
  tenantOptions,
}: {
  initialModuleId?: string | null;
  modules: readonly SuperAdminPrimitiveModule[];
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(initialModuleId ?? modules[0]?.id ?? null);

  return (
    <section className={primitivesClassNames.section}>
      <SectionHeader title="Function modules" />
      <div className="grid gap-2">
        {modules.length === 0 ? (
          <div className="coarray-type-note rounded-[4px] border coarray-ws-border coarray-ws-surface px-5 py-5 coarray-ws-text-muted">
            No persisted primitive functions are available for this tenant. Apply the primitive function registry migration before configuring modules.
          </div>
        ) : modules.map((module) => (
          <ModuleAccordion
            expanded={expandedModuleId === module.id}
            key={module.id}
            module={module}
            onToggle={() => setExpandedModuleId(expandedModuleId === module.id ? null : module.id)}
            selectedTenant={selectedTenant}
            tenantOptions={tenantOptions}
          />
        ))}
      </div>
    </section>
  );
}

export function resolveInitialModuleId(modules: readonly SuperAdminPrimitiveModule[], hint?: string | null) {
  if (!hint) return modules[0]?.id ?? null;
  const normalizedHint = hint.toLowerCase();
  return modules.find((module) => {
    const searchable = [
      module.id,
      module.label,
      module.description,
      module.group,
      ...module.primitiveIds,
    ].join(" ").toLowerCase();
    return searchable.includes(normalizedHint);
  })?.id ?? modules[0]?.id ?? null;
}

function ModuleAccordion({
  expanded,
  module,
  onToggle,
  selectedTenant,
  tenantOptions,
}: {
  expanded: boolean;
  module: SuperAdminPrimitiveModule;
  onToggle: () => void;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  return (
    <div className={expanded ? primitivesClassNames.moduleCardExpanded : primitivesClassNames.moduleCard}>
      <button
        aria-expanded={expanded}
        className={primitivesClassNames.moduleButton}
        onClick={onToggle}
        type="button"
      >
        <div className="min-w-0">
          <div className={primitivesClassNames.moduleSummary}>
            <ChevronRight className={expanded ? "shrink-0 rotate-90 coarray-ws-text-muted transition" : "shrink-0 coarray-ws-text-muted transition"} size={15} />
            <Database className="shrink-0 coarray-ws-text-muted" size={14} />
            <span className="coarray-type-control truncate font-medium coarray-ws-text-ink">{module.label}</span>
            <StatusPill status={module.status} />
          </div>
          <p className={primitivesClassNames.moduleDescription}>{module.description}</p>
        </div>
        <div className="text-left md:text-right">
          <div className="coarray-type-mono coarray-ws-text-ink">{module.executionMode}</div>
          <div className="coarray-type-caption mt-1 coarray-ws-text-faint">{module.runCount} runs</div>
        </div>
      </button>
      <div className={expanded ? "grid grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-out" : "grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out"}>
        <div className="overflow-hidden">
          <ModuleAccordionDetails
            module={module}
            selectedTenant={selectedTenant}
            tenantOptions={tenantOptions}
          />
        </div>
      </div>
    </div>
  );
}

function ModuleAccordionDetails({
  module,
  selectedTenant,
  tenantOptions,
}: {
  module: SuperAdminPrimitiveModule;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}) {
  return (
    <div>
      <div className={primitivesClassNames.detailGrid}>
        <div className="min-w-0">
          <FunctionTokenList ids={module.primitiveIds} />
          <div className={primitivesClassNames.moduleMeta}>
            <span>{module.group.replaceAll("_", " ")}</span>
            <span>{module.runtimeAdapter}</span>
            <span>{module.runCount} runs</span>
            <AcceleratorWorkspaceStatusPill tone={primitiveBindingTone(module.bindingStatus)}>{module.bindingStatus.replaceAll("_", " ")}</AcceleratorWorkspaceStatusPill>
          </div>
          <FunctionSchemaSummary module={module} />
          {module.lastInvocation ? (
            <div className="coarray-type-note mt-4 grid gap-1 coarray-ws-text-muted">
              <div className="font-medium coarray-ws-text-ink">Last execution</div>
              <PrimitiveRunTargetLink run={module.lastInvocation} />
            </div>
          ) : null}
          <div className="coarray-type-caption mt-4 flex flex-wrap gap-x-3 gap-y-1 coarray-ws-text-faint">
            {module.capabilities.map((capability) => (
              <span key={capability}>{capability}</span>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <PrimitiveRuntimeConnections
            module={module}
            selectedTenant={selectedTenant}
            tenantOptions={tenantOptions}
          />
        </div>
      </div>
    </div>
  );
}

function FunctionSchemaSummary({ module }: { module: SuperAdminPrimitiveModule }) {
  return (
    <div className={primitivesClassNames.schemaGrid}>
      <SchemaColumn label="Inputs" schema={module.inputSchema} />
      <SchemaColumn label="Outputs" schema={module.outputSchema} />
    </div>
  );
}

function SchemaColumn({ label, schema }: { label: string; schema: Record<string, unknown> }) {
  const fields = readSchemaFields(schema).slice(0, 5);
  return (
    <div className={primitivesClassNames.schemaColumn}>
      <div className="coarray-type-caption mb-1 coarray-ws-text-faint">{label}</div>
      <div className="grid gap-1">
        {fields.length === 0 ? (
          <span className="coarray-type-caption coarray-ws-text-faint">No schema fields registered</span>
        ) : fields.map((field) => (
          <div className={primitivesClassNames.schemaField} key={field.name}>
            <span className="truncate font-mono coarray-ws-text-ink">{field.name}</span>
            <span className="font-mono coarray-ws-text-faint">{field.type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FunctionTokenList({ ids }: { ids: readonly string[] }) {
  const values = ids.length > 0 ? ids : ["no registered functions"];
  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      {values.map((value) => (
        <span className={primitivesClassNames.token} key={value}>
          <span className="truncate">{value}</span>
        </span>
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: SuperAdminPrimitiveModule["status"] }) {
  return (
    <AcceleratorWorkspaceStatusPill tone={primitiveStatusTone(status)}>
      {status}
    </AcceleratorWorkspaceStatusPill>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <h2 className="coarray-type-caption coarray-ws-text-faint">{title}</h2>;
}

function readSchemaFields(schema: Record<string, unknown>) {
  const required = Array.isArray(schema.required)
    ? new Set(schema.required.filter((value): value is string => typeof value === "string"))
    : new Set<string>();
  const properties = schema.properties && typeof schema.properties === "object" && !Array.isArray(schema.properties)
    ? schema.properties as Record<string, unknown>
    : {};
  return Object.entries(properties).map(([name, value]) => {
    const record = value && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};
    return {
      name,
      required: required.has(name),
      type: typeof record.type === "string" ? record.type : "unknown",
    };
  });
}
