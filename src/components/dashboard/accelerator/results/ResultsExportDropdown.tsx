"use client";

import { FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  PortalStackDropdown,
  PortalStackOption,
} from "@/components/ui/portal-stack-dropdown";
import type {
  ResultsExportProvider,
  ResultsExportRuntimeConfig,
} from "@/lib/documents/provider-runtime-types";
import {
  RESULTS_EXPORT_DOCUMENT_LABEL,
  RESULTS_EXPORT_DOCUMENT_TYPE,
  readResultsExportProviderLabel,
} from "./results-export-ui";
import { ResultsExportProviderStep } from "./ResultsExportProviderStep";
import { ResultsExportTrigger } from "./ResultsExportTrigger";

type ViewId = "document" | "provider";

const PROVIDER_ORDER: ResultsExportProvider[] = ["claude", "manus"];

export function ResultsExportDropdown({
  runtimeConfig,
  onSelectDocument,
  side = "bottom",
  sideOffset = 6,
}: {
  runtimeConfig: ResultsExportRuntimeConfig;
  onSelectDocument: (selection: {
    documentLabel: string;
    provider: ResultsExportProvider;
    providerLabel: string;
  }) => void;
  side?: "bottom" | "left" | "right" | "top";
  sideOffset?: number;
}) {
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<ResultsExportProvider | null>(() => (
    pickDefaultProvider(runtimeConfig)
  ));
  const activeProvider = provider && runtimeConfig.availableProviders[provider]
    ? provider
    : pickDefaultProvider(runtimeConfig);

  const activeProviderLabel = useMemo(() => (
    activeProvider ? readResultsExportProviderLabel(activeProvider) : "Select a provider"
  ), [activeProvider]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "g") {
        event.preventDefault();
        setOpen(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <PortalStackDropdown<ViewId>
      align="end"
      className="w-[24rem]"
      initial="provider"
      onOpenChange={setOpen}
      open={open}
      side={side}
      sideOffset={sideOffset}
      trigger={<ResultsExportTrigger open={open} />}
      views={{
        provider: {
          id: "provider",
          title: "Choose provider",
          subtext: "Pick the document engine for this export. Unconfigured providers stay visible but disabled.",
          render: ({ push }) => (
            <ResultsExportProviderStep
              activeProvider={activeProvider}
              onProviderSelect={setProvider}
              push={push}
              runtimeConfig={runtimeConfig}
            />
          ),
        },
        document: {
          id: "document",
          title: "Choose document type",
          subtext: `${activeProviderLabel} will generate one BFN flyer in the current founder order.`,
          render: ({ close }) => (
            <PortalStackOption
              description="One-page BFN flyer that lists selected founders and describes each startup."
              disabled={!activeProvider}
              icon={<FileText className="h-4 w-4" strokeWidth={1.8} />}
              label={RESULTS_EXPORT_DOCUMENT_LABEL}
              onClick={() => {
                if (!activeProvider) return;
                close();
                onSelectDocument({
                  documentLabel: RESULTS_EXPORT_DOCUMENT_LABEL,
                  provider: activeProvider,
                  providerLabel: readResultsExportProviderLabel(activeProvider),
                });
              }}
              trailing="PDF"
            />
          ),
          },
      }}
    />
  );
}

export { RESULTS_EXPORT_DOCUMENT_TYPE };

function pickDefaultProvider(config: ResultsExportRuntimeConfig) {
  if (config.defaultProvider && config.availableProviders[config.defaultProvider]) {
    return config.defaultProvider;
  }
  return PROVIDER_ORDER.find((candidate) => config.availableProviders[candidate]) ?? null;
}
