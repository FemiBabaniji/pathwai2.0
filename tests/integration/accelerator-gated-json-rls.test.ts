import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasLiveSupabase = Boolean(supabaseUrl && anonKey && serviceRoleKey);

type LiveClient = SupabaseClient<Record<string, never>>;

function createAdminClient() {
  return createClient<Record<string, never>>(supabaseUrl!, serviceRoleKey!);
}

function createMemberClient() {
  return createClient<Record<string, never>>(supabaseUrl!, anonKey!);
}

describe("accelerator gated_json column projection", () => {
  const testCase = hasLiveSupabase ? it : it.skip;

  testCase("returns empty objects for editor and viewer gated_json reads", async () => {
    const admin = createAdminClient();
    const tenantId = randomUUID();
    const ventureId = randomUUID();
    const members: Array<{
      client: LiveClient;
      email: string;
      password: string;
      role: "editor" | "viewer";
      userId: string;
    }> = [];

    const createMember = async (role: "editor" | "viewer") => {
      const email = `accelerator-gated-json-${role}-${Date.now()}-${randomUUID()}@example.com`;
      const password = `Pass-${randomUUID()}-123`;
      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      expect(created.error).toBeNull();
      expect(created.data.user?.id).toBeTruthy();
      const userId = created.data.user!.id;

      const membership = await admin
        .from("tenant_members")
        .insert({
          tenant_id: tenantId,
          user_id: userId,
          role,
          joined_at: new Date().toISOString(),
        });

      expect(membership.error).toBeNull();

      const client = createMemberClient();
      const signedIn = await client.auth.signInWithPassword({
        email,
        password,
      });

      expect(signedIn.error).toBeNull();

      members.push({
        client,
        email,
        password,
        role,
        userId,
      });
    };

    try {
      const tenantInsert = await admin
        .from("tenants")
        .insert({
          id: tenantId,
          slug: `gated-json-${Date.now()}-${randomUUID().slice(0, 8)}`,
          name: "Gated JSON Test Tenant",
          status: "active",
        });
      expect(tenantInsert.error).toBeNull();

      const ventureInsert = await admin
        .from("accelerator_ventures")
        .insert({
          id: ventureId,
          tenant_id: tenantId,
          display_name: "Sora Health",
          normalized_display_name: "sora health",
        });
      expect(ventureInsert.error).toBeNull();

      const currentInsert = await admin
        .from("accelerator_venture_profiles_current")
        .insert({
          venture_id: ventureId,
          tenant_id: tenantId,
          current_json: {
            venture: {
              startupName: "Sora Health",
            },
          },
          gated_json: {
            venture: {
              revenueStatus: "Paid pilots",
            },
          },
        });
      expect(currentInsert.error).toBeNull();

      const adminRead = await admin
        .from("accelerator_venture_profiles_current")
        .select("gated_json")
        .eq("venture_id", ventureId);
      expect(adminRead.error).toBeNull();
      expect(adminRead.data).toEqual([
        {
          gated_json: {
            venture: {
              revenueStatus: "Paid pilots",
            },
          },
        },
      ]);

      await createMember("editor");
      await createMember("viewer");

      for (const member of members) {
        const visibleRead = await member.client
          .from("accelerator_venture_profiles_current")
          .select("current_json")
          .eq("venture_id", ventureId);
        expect(visibleRead.error).toBeNull();
        expect(visibleRead.data).toEqual([
          {
            current_json: {
              venture: {
                startupName: "Sora Health",
              },
            },
          },
        ]);

        const gatedRead = await member.client
          .from("accelerator_venture_profiles_current")
          .select("gated_json")
          .eq("venture_id", ventureId);
        expect(gatedRead.error).toBeNull();
        expect(gatedRead.data, member.role).toEqual([{}]);
      }
    } finally {
      await admin.from("tenants").delete().eq("id", tenantId);
      for (const member of members) {
        await member.client.auth.signOut();
        await admin.auth.admin.deleteUser(member.userId);
      }
    }
  }, 30000);
});
