"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { AcceleratorDocumentContentOrigin } from "@/lib/accelerator/document-metadata";

export type WidgetLibraryDemoDocumentInput = {
  id: string;
  label: string;
  description: string;
  href: string;
  kind: "deck" | "document" | "link";
  contentType?: string | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
};

type WidgetLibraryDemoEditingContextValue = {
  enabled: boolean;
  dataPack: AcceleratorDataPack | null;
  savingWidgetId: "venture_website" | "documents" | "intro_video" | null;
  statusMessage: string | null;
  saveWebsite: (args: { href: string }) => Promise<void>;
  saveDocuments: (args: { items: WidgetLibraryDemoDocumentInput[] }) => Promise<void>;
  saveIntroVideo: (args: {
    href: string;
    label: string;
    description: string;
  }) => Promise<void>;
  uploadAsset: (file: File) => Promise<{
    url: string;
    fileName: string;
    contentType: string;
    size: number;
  }>;
};

const WidgetLibraryDemoEditingContext = createContext<WidgetLibraryDemoEditingContextValue | null>(null);

export function WidgetLibraryDemoEditingProvider({
  value,
  children,
}: {
  value: WidgetLibraryDemoEditingContextValue;
  children: ReactNode;
}) {
  return (
    <WidgetLibraryDemoEditingContext.Provider value={value}>
      {children}
    </WidgetLibraryDemoEditingContext.Provider>
  );
}

export function useWidgetLibraryDemoEditing() {
  const context = useContext(WidgetLibraryDemoEditingContext);
  if (!context) {
    return {
      enabled: false,
      dataPack: null,
      savingWidgetId: null,
      statusMessage: null,
      saveWebsite: async () => undefined,
      saveDocuments: async () => undefined,
      saveIntroVideo: async () => undefined,
      uploadAsset: async () => {
        throw new Error("Demo asset uploads are unavailable.");
      },
    } satisfies WidgetLibraryDemoEditingContextValue;
  }

  return context;
}
