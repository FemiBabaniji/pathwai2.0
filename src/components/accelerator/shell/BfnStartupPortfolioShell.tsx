"use client";

import type { ComponentProps } from "react";
import { AcceleratorPortfolioShell } from "./AcceleratorPortfolioShell";

export function BfnStartupPortfolioShell(
  props: ComponentProps<typeof AcceleratorPortfolioShell>,
) {
  return <AcceleratorPortfolioShell {...props} />;
}
