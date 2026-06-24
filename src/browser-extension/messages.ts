import type {
  IrccPageSnapshot,
  IrccResolvedFieldSuggestion,
} from "@/lib/immigration/browser-extension/types";

export type IrccFieldFillResult = {
  fieldKey: string;
  status: "filled" | "skipped_populated" | "missing_target" | "unsupported_value" | "failed";
  message: string | null;
};

export type IrccPageFillResult = {
  supported: boolean;
  pageUrl: string;
  pageSignature: string | null;
  attemptedCount: number;
  filledCount: number;
  skippedCount: number;
  failedCount: number;
  results: readonly IrccFieldFillResult[];
};

export type BrowserExtensionRuntimeMessage =
  | { type: "ircc.inspect-page" }
  | { type: "ircc.fill-page"; suggestions: readonly IrccResolvedFieldSuggestion[] };

export type IrccPageInspectionResult = IrccPageSnapshot;
