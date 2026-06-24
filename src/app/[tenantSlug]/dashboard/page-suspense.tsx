import type { ReactNode } from "react";
import { Suspense } from "react";
import { AcceleratorWorkspacePaneLoading } from "@/components/dashboard/accelerator/loading/AcceleratorWorkspacePaneLoading";

export function TenantDashboardSuspenseBoundary({
  children,
  variant = "workspace",
}: {
  children: ReactNode;
  variant?: "directory" | "workspace";
}) {
  return (
    <Suspense fallback={<AcceleratorWorkspacePaneLoading variant={variant} />}>
      {children}
    </Suspense>
  );
}
