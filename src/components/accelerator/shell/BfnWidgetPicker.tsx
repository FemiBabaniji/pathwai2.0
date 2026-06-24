"use client";

import type { ComponentProps } from "react";
import { AcceleratorEditorialWidgetPicker } from "./AcceleratorEditorialWidgetPicker";

export function BfnWidgetPicker(
  props: ComponentProps<typeof AcceleratorEditorialWidgetPicker>,
) {
  return <AcceleratorEditorialWidgetPicker {...props} />;
}
