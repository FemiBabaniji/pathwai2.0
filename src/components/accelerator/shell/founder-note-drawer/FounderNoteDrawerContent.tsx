"use client";

import {
  InlineDocumentSurface,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { FounderNoteSurface } from "./FounderNoteSurface";

export function FounderNoteDrawerContent({
  developmentGoalsFallback,
  founderLocationFallback,
  founderNoteFallback,
  founderNameFallback,
  founderRoleFallback,
  lookingForFallback,
  strengthsFallback,
  websiteFallback = null,
}: {
  developmentGoalsFallback: readonly string[];
  founderLocationFallback: string | null;
  founderNoteFallback: string | null;
  founderNameFallback: string | null;
  founderRoleFallback: string | null;
  lookingForFallback: string | null;
  strengthsFallback: readonly string[];
  websiteFallback?: string | null;
}) {
  return (
    <InlineDocumentSurface>
      <FounderNoteSurface
        developmentGoalsFallback={developmentGoalsFallback}
        founderLocationFallback={founderLocationFallback}
        founderNameFallback={founderNameFallback}
        founderNoteFallback={founderNoteFallback}
        founderRoleFallback={founderRoleFallback}
        lookingForFallback={lookingForFallback}
        strengthsFallback={strengthsFallback}
        variant="sidebar"
        websiteFallback={websiteFallback}
      />
    </InlineDocumentSurface>
  );
}
