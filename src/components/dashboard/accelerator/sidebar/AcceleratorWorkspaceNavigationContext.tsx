"use client";

import type { ReactNode } from "react";
import { createContext, useContext } from "react";

type AcceleratorWorkspaceNavigationContextValue = {
  onOpenNavigation: () => void;
  onCloseNavigation: () => void;
  showNavigationTrigger: boolean;
};

const AcceleratorWorkspaceNavigationContext = createContext<AcceleratorWorkspaceNavigationContextValue | null>(null);

export function AcceleratorWorkspaceNavigationProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: AcceleratorWorkspaceNavigationContextValue;
}) {
  return (
    <AcceleratorWorkspaceNavigationContext.Provider value={value}>
      {children}
    </AcceleratorWorkspaceNavigationContext.Provider>
  );
}

export function useAcceleratorWorkspaceNavigation() {
  return useContext(AcceleratorWorkspaceNavigationContext);
}
