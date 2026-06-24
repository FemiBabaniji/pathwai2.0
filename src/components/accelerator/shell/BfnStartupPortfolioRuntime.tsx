"use client";

import type { ComponentProps } from "react";
import { AcceleratorPortfolioRuntime } from "./AcceleratorPortfolioRuntime";

export function BfnStartupPortfolioRuntime(
  props: ComponentProps<typeof AcceleratorPortfolioRuntime>,
) {
  return <AcceleratorPortfolioRuntime {...props} />;
}
