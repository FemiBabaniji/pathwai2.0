"use client";

import { PortalStackOption } from "@/components/ui/portal-stack-dropdown";
import type { ResultsExportProvider, ResultsExportRuntimeConfig } from "@/lib/documents/provider-runtime-types";
import { ResultsExportProviderLogo } from "./ResultsExportProviderLogo";
import { readResultsExportProviderLabel } from "./results-export-ui";

const PROVIDER_ORDER: ResultsExportProvider[] = ["claude", "manus"];

export function ResultsExportProviderStep({
  activeProvider,
  onProviderSelect,
  push,
  runtimeConfig,
}: {
  activeProvider: ResultsExportProvider | null;
  onProviderSelect: (provider: ResultsExportProvider) => void;
  push: (id: "document") => void;
  runtimeConfig: ResultsExportRuntimeConfig;
}) {
  return (
    <>
      {PROVIDER_ORDER.map((candidate) => {
        const available = runtimeConfig.availableProviders[candidate];
        const label = readResultsExportProviderLabel(candidate);
        return (
          <PortalStackOption
            key={candidate}
            description={available
              ? `Generate the combined founder packet with ${label}.`
              : `${label} is not configured in this environment.`}
            disabled={!available}
            icon={<ResultsExportProviderLogo className="h-7 w-7" provider={candidate} />}
            label={label}
            onClick={() => {
              onProviderSelect(candidate);
              push("document");
            }}
            selected={activeProvider === candidate}
            trailing={available
              ? activeProvider === candidate ? "Selected" : undefined
              : "Unavailable"}
          />
        );
      })}
    </>
  );
}
