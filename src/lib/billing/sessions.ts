import { getBillingProvider } from "./provider";
import { getAppUrl } from "./stripe";
import type { BillingInterval } from "./types";
import { resolveWorkspaceBillingContext } from "./context";
import { syncBillingMirror } from "./mirror";
import { loadBillingSnapshotByTenantId } from "./snapshot";
import { DEFAULT_PROVIDER, type BillingDb } from "./shared";

export function getBillingManagementUrl() {
  return `${getAppUrl()}/dashboard/billing`;
}

export async function createCheckoutSessionForWorkspace(args: {
  db: BillingDb;
  workspaceOwnerId: string;
  userEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
  planCode?: string | null;
  interval?: BillingInterval;
}) {
  const context = await resolveWorkspaceBillingContext(args.db, args.workspaceOwnerId);
  const provider = getBillingProvider(DEFAULT_PROVIDER);
  const snapshot = await loadBillingSnapshotByTenantId(args.db, context.tenantId);

  let customerId = snapshot.customerId;
  const customerEmail = snapshot.billingEmail ?? context.workspaceSettings?.billing_email ?? args.userEmail ?? null;

  if (!customerId) {
    const customer = await provider.createCustomer({
      email: customerEmail,
      name: context.workspaceSettings?.full_name ?? null,
      workspaceOwnerId: args.workspaceOwnerId,
      tenantId: context.tenantId,
      company: context.workspaceSettings?.company ?? context.tenantName ?? null,
    });

    customerId = customer.id;
    await syncBillingMirror(args.db, {
      tenantId: context.tenantId,
      ownerUserId: context.ownerUserId,
      provider: DEFAULT_PROVIDER,
      billingEmail: customer.email ?? customerEmail,
      customerId: customer.id,
      trialStartedAt: snapshot.trialStartedAt ?? new Date().toISOString(),
    });
  }

  if (!customerId) {
    throw new Error("Failed to resolve a billing customer");
  }

  return provider.createCheckoutSession({
    customerId,
    customerEmail,
    workspaceOwnerId: args.workspaceOwnerId,
    tenantId: context.tenantId,
    successUrl: args.successUrl,
    cancelUrl: args.cancelUrl,
    planCode: args.planCode ?? snapshot.planCode,
    interval: args.interval ?? snapshot.interval,
  });
}

export async function createBillingPortalSessionForWorkspace(args: {
  db: BillingDb;
  workspaceOwnerId: string;
  returnUrl: string;
}) {
  const context = await resolveWorkspaceBillingContext(args.db, args.workspaceOwnerId);
  const snapshot = await loadBillingSnapshotByTenantId(args.db, context.tenantId);

  if (!snapshot.customerId) {
    throw new Error("No billing customer exists for this workspace");
  }

  const provider = getBillingProvider(snapshot.provider);
  return provider.createBillingPortalSession({
    customerId: snapshot.customerId,
    returnUrl: args.returnUrl,
  });
}
