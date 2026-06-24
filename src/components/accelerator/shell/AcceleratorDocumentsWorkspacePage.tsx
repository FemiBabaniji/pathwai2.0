"use client";

import type { ComponentProps } from "react";
import {
  AcceleratorEditorialDocumentsWorkspacePage,
  type DocumentsWorkspaceBranding,
} from "./AcceleratorEditorialDocumentsWorkspacePage";

export type { DocumentsWorkspaceBranding };

export function AcceleratorDocumentsWorkspacePage(
  props: ComponentProps<typeof AcceleratorEditorialDocumentsWorkspacePage>,
) {
  return <AcceleratorEditorialDocumentsWorkspacePage {...props} />;
}
