"use client";

import {
  CustomerPortalAccessGate,
  type PortalAccessViewData,
} from "@/components/portal/CustomerPortalAccessGate";

type PortalAccessGateProps = {
  context: PortalAccessViewData;
  accessDenied?: boolean;
};

export function PortalAccessGate({
  context,
  accessDenied = false,
}: PortalAccessGateProps) {
  return (
    <CustomerPortalAccessGate
      context={{
        ...context,
        experience: context.experience ?? "customer",
      }}
      accessDenied={accessDenied}
    />
  );
}

export type { PortalAccessViewData };
