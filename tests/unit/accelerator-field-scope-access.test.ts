import { describe, expect, it } from "vitest";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
  PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";
import {
  resolveAcceleratorUserFieldScopes,
  resolveDefaultPortfolioFieldScopesForTenantRole,
} from "@/lib/accelerator/field-scope-access";
import { createSupabaseMock } from "../helpers/supabase";

describe("accelerator field-scope access", () => {
  it("maps tenant roles onto the configured default field scopes", () => {
    const productConfig = {
      rbac: {
        fieldScopesByTenantRole: {
          owner: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
          admin: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
          editor: [...OPERATOR_PORTFOLIO_FIELD_SCOPES],
          viewer: [],
        },
      },
    } as const;

    expect(resolveDefaultPortfolioFieldScopesForTenantRole({
      tenantRole: "owner",
      productConfig,
    })).toEqual([...ADMIN_PORTFOLIO_FIELD_SCOPES]);
    expect(resolveDefaultPortfolioFieldScopesForTenantRole({
      tenantRole: "editor",
      productConfig,
    })).toEqual([...OPERATOR_PORTFOLIO_FIELD_SCOPES]);
    expect(resolveDefaultPortfolioFieldScopesForTenantRole({
      tenantRole: "viewer",
      productConfig,
    })).toEqual([]);
  });

  it("combines role defaults with per-user grants and drops unknown scopes", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_user_field_scope_grants" && state.action === "select") {
        return {
          data: [
            { scope: "admin:medical_disclosure" },
            { scope: "operator:risk_signals" },
            { scope: "admin:typo_scope" },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const scopes = await resolveAcceleratorUserFieldScopes({
      db: db as never,
      tenantId: "tenant-1",
      userId: "user-1",
      tenantRole: "editor",
      productConfig: {
        rbac: {
          fieldScopesByTenantRole: {
            editor: ["operator:internal_notes", "bad:scope" as never],
          },
        },
      },
    });

    expect(scopes).toEqual([
      "admin:medical_disclosure",
      "operator:internal_notes",
      "operator:risk_signals",
    ]);
  });

  it("returns the full closed scope set for elevated viewers", async () => {
    const scopes = await resolveAcceleratorUserFieldScopes({
      db: createSupabaseMock(() => ({ data: null, error: null })) as never,
      tenantId: "tenant-1",
      userId: "user-1",
      tenantRole: null,
      productConfig: null,
      includeAllScopes: true,
    });

    expect(scopes).toEqual([...PORTFOLIO_FIELD_SCOPES]);
  });
});
