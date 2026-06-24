import "server-only";

import type {
  DocumentEngine,
  DocumentEngineBrief,
  DocumentGenerationProvider,
} from "./types";
import type {
  ResultsExportProvider,
  ResultsExportProviderAvailability,
  ResultsExportRuntimeConfig,
} from "./provider-runtime-types";
import { createPuppeteerEngine } from "./providers/puppeteer";
import { createStaticPdfEngine } from "./providers/static-pdf";
import {
  createClaudeDocumentEngine,
  hasClaudeDocumentEngineConfig,
} from "./providers/claude";
import {
  createManusDocumentEngine,
  hasManusDocumentEngineConfig,
} from "./providers/manus";

const RESULTS_EXPORT_PROVIDERS: ResultsExportProvider[] = ["claude", "manus"];

export function createServerDocumentEngines(): Partial<Record<DocumentGenerationProvider, DocumentEngine>> {
  const engines: Partial<Record<DocumentGenerationProvider, DocumentEngine>> = {
    puppeteer: process.env.NODE_ENV === "test"
      ? createStaticPdfEngine()
      : createPuppeteerEngine({
          format: "Letter",
          timeout: 60_000,
        }),
  };

  if (hasClaudeDocumentEngineConfig()) {
    engines.claude = createClaudeDocumentEngine();
  }
  if (hasManusDocumentEngineConfig()) {
    engines.manus = createManusDocumentEngine();
  }

  return engines;
}

export function readDocumentEngineBriefs(): Record<DocumentGenerationProvider, DocumentEngineBrief> {
  return {
    puppeteer: { provider: "puppeteer", label: "Puppeteer" },
    claude: { provider: "claude", label: "Claude" },
    manus: { provider: "manus", label: "Manus" },
  };
}

export function readResultsExportRuntimeConfig(): ResultsExportRuntimeConfig {
  const availableProviders: ResultsExportProviderAvailability = {
    claude: hasClaudeDocumentEngineConfig(),
    manus: hasManusDocumentEngineConfig(),
  };
  const configuredDefault = readConfiguredDocumentDefaultProvider();
  const defaultProvider = configuredDefault
    && isResultsExportProvider(configuredDefault)
    && availableProviders[configuredDefault]
    ? configuredDefault
    : null;

  return {
    availableProviders,
    defaultProvider,
  };
}

export function isResultsExportProvider(value: string): value is ResultsExportProvider {
  return RESULTS_EXPORT_PROVIDERS.includes(value as ResultsExportProvider);
}

function readConfiguredDocumentDefaultProvider(): DocumentGenerationProvider | null {
  const value = process.env.DOCUMENT_GENERATION_PROVIDER?.trim().toLowerCase();
  if (value === "puppeteer" || value === "claude" || value === "manus") {
    return value;
  }
  return null;
}
