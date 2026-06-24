import { describe, expect, it } from "vitest";
import { loadBillingSnapshotByTenantId } from "@/lib/billing/snapshot";
import { loadWorkspaceSettingsByOwner } from "@/lib/billing/shared";
import { createSupabaseMock } from "../helpers/supabase";

describe("billing schema compatibility", () => {
  it("falls back to legacy workspace_settings columns when billing_provider is missing", async () => {
    let workspaceSettingsReads = 0;
    const db = createSupabaseMock((state) => {
      if (state.table === "workspace_settings" && state.action === "select") {
        workspaceSettingsReads += 1;
        if (workspaceSettingsReads === 1) {
          return {
            data: null,
            error: { message: "column workspace_settings.billing_provider does not exist" },
          };
        }
        return {
          data: {
            tenant_id: "tenant-1",
            full_name: "Santiago",
            company: "The Hospitality Brand",
            billing_email: "ops@thehospitalitybrand.com",
            billing_status: "inactive",
            billing_plan: "starter",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const row = await loadWorkspaceSettingsByOwner(db as never, "owner-1");

    expect(workspaceSettingsReads).toBe(2);
    expect(row).toMatchObject({
      tenant_id: "tenant-1",
      company: "The Hospitality Brand",
      billing_email: "ops@thehospitalitybrand.com",
      billing_status: "inactive",
      billing_plan: "starter",
    });
  });

  it("builds a billing snapshot on legacy schemas without billing_subscriptions", async () => {
    let workspaceSettingsReads = 0;
    let tenantReads = 0;
    const db = createSupabaseMock((state) => {
      if (state.table === "billing_subscriptions" && state.action === "select") {
        return {
          data: null,
          error: { message: 'relation "billing_subscriptions" does not exist' },
        };
      }

      if (state.table === "workspace_settings" && state.action === "select") {
        workspaceSettingsReads += 1;
        if (workspaceSettingsReads === 1) {
          return {
            data: null,
            error: { message: "column workspace_settings.billing_provider does not exist" },
          };
        }
        return {
          data: {
            tenant_id: "tenant-1",
            company: "The Hospitality Brand",
            billing_email: "ops@thehospitalitybrand.com",
            billing_status: "inactive",
            billing_plan: "starter",
          },
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        tenantReads += 1;
        if (tenantReads === 1) {
          return {
            data: null,
            error: { message: "column tenants.billing_provider does not exist" },
          };
        }
        return {
          data: {
            id: "tenant-1",
            owner_user_id: "owner-1",
            name: "The Hospitality Brand",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const snapshot = await loadBillingSnapshotByTenantId(db as never, "tenant-1");

    expect(workspaceSettingsReads).toBe(2);
    expect(tenantReads).toBe(2);
    expect(snapshot).toMatchObject({
      tenantId: "tenant-1",
      ownerUserId: "owner-1",
      tenantName: "The Hospitality Brand",
      provider: "stripe",
      billingEmail: "ops@thehospitalitybrand.com",
      status: "inactive",
      planCode: "starter",
    });
  });

  it("falls back to owner-based workspace settings when tenant_id is not populated on legacy rows", async () => {
    let ownerWorkspaceReads = 0;
    const db = createSupabaseMock((state) => {
      if (state.table === "billing_subscriptions" && state.action === "select") {
        return {
          data: null,
          error: { message: 'Could not find the table \'public.billing_subscriptions\' in the schema cache' },
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            owner_user_id: "owner-1",
            name: "The Hospitality Brand",
          },
          error: null,
        };
      }

      if (state.table === "workspace_settings" && state.action === "select") {
        const lookupByTenantId = state.filters.some((filter) => filter.op === "eq" && filter.column === "tenant_id");
        if (lookupByTenantId) {
          return {
            data: null,
            error: null,
          };
        }

        ownerWorkspaceReads += 1;
        if (ownerWorkspaceReads === 1) {
          return {
            data: null,
            error: { message: "column workspace_settings.billing_provider does not exist" },
          };
        }

        return {
          data: {
            tenant_id: null,
            company: "The Hospitality Brand",
            billing_status: "active",
            billing_plan: "starter",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const snapshot = await loadBillingSnapshotByTenantId(db as never, "tenant-1");

    expect(ownerWorkspaceReads).toBe(2);
    expect(snapshot.status).toBe("active");
    expect(snapshot.planCode).toBe("starter");
  });
});
