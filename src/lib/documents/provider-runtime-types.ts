import type { DocumentGenerationProvider } from "./types";

export type ResultsExportProvider = Exclude<DocumentGenerationProvider, "puppeteer">;

export type ResultsExportProviderAvailability = Record<ResultsExportProvider, boolean>;

export type ResultsExportRuntimeConfig = {
  availableProviders: ResultsExportProviderAvailability;
  defaultProvider: ResultsExportProvider | null;
};
