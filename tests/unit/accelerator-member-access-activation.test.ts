import { describe, expect, it, vi } from "vitest";
import {
  activateTenantPortalAppMemberAccess,
  buildTenantPortalAppEntrypoint,
  buildTenantPortalAppInvitationMetadata,
  ensureCommunitySelfServePortalAccess,
  finalizeTenantPortalAppInvitationAcceptance,
  GENERATED_PORTAL_APP_INVITATION_KIND,
  listTenantPublishedCommunityPortalAppOptions,
  loadCommunitySelfServePortalApp,
  loadPublishedTenantPortalApp,
  resolveTenantPortalAppSession,
  type TenantPortalAppInvitationMetadata,
} from "@/lib/accelerator/app-runtime";
import type {
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import type { TenantInvitationRow } from "@/lib/tenant/invitations";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

vi.mock("@/lib/email/client", () => ({
  sendManagedEmail: vi.fn().mockResolvedValue({ success: true }),
}));

const NOW = "2026-05-17T15:00:00.000Z";
const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const PORTAL_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";

describe("accelerator portal app member access activation", () => {
  it("refuses to build generated app entrypoints without an exact release id", () => {
    expect(() => buildTenantPortalAppEntrypoint({
      portalId: PORTAL_ID,
      releaseId: "",
    })).toThrow("releaseId is required");
  });

  it("turns durable access jobs into invitations, memberships, relationship tuples, and completed jobs", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return { data: { id: TENANT_ID, owner_user_id: "44444444-4444-4444-8444-444444444444" } };
      }
      if (state.table === "profiles" && state.action === "select") {
        const userId = state.filters.find((filter) => filter.column === "user_id")?.value;
        if (userId === USER_ID) return { data: { user_id: USER_ID, email: "member@example.com" } };
        return { data: null };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: [] };
      }
      if (state.table === "tenant_invitations" && state.action === "insert") {
        return {
          data: {
            id: "invite-1",
            tenant_id: TENANT_ID,
            email: "member@example.com",
            role: "viewer",
            status: "pending",
            expires_at: "2026-05-24T15:00:00.000Z",
            invited_by: null,
            accepted_at: null,
            accepted_by: null,
            revoked_at: null,
            revoked_by: null,
            metadata: (state.values as { metadata?: unknown }).metadata,
            created_at: NOW,
            updated_at: NOW,
          },
        };
      }
      return { data: null, error: null };
    });
    const recorded: AcceleratorPortalMemberAccessJobRecord[] = [];

    const result = await activateTenantPortalAppMemberAccess({
      db: db as never,
      portalApp: buildPortalApp(),
      jobs: buildJobs(),
      tenantName: "Example Tenant",
      acceptUrlBase: "https://example.test",
      now: () => NOW,
      recordJobResult: (job) => {
        recorded.push(job);
      },
    });

    expect(result.mode).toBe("activated");
    expect(result.productionReady).toBe(true);
    expect(result.invitationCount).toBe(1);
    expect(result.membershipCount).toBe(1);
    expect(result.relationshipTupleCount).toBe(1);
    expect(result.entrypointHref).toBe(`/app/portal/${PORTAL_ID}?releaseId=release-1`);
    expect(findQuery(db.queries, "tenant_invitations", "insert")).toBeTruthy();
    expect(findQuery(db.queries, "tenant_members", "upsert")).toMatchObject({
      values: expect.objectContaining({
        role: "viewer",
        tenant_id: TENANT_ID,
        user_id: USER_ID,
      }),
    });
    expect(findQuery(db.queries, "tenant_relationship_tuples", "upsert")).toMatchObject({
      values: expect.objectContaining({
        object_id: PORTAL_ID,
        object_type: "portal_object",
        relation: "can_read",
        user_id: USER_ID,
      }),
    });
    expect(recorded.map((job) => job.status)).toEqual(["completed", "completed", "completed"]);
    const invite = findQuery(db.queries, "tenant_invitations", "insert");
    expect((invite?.values as { metadata?: TenantPortalAppInvitationMetadata }).metadata).toMatchObject({
      invitationKind: GENERATED_PORTAL_APP_INVITATION_KIND,
      portalMemberRole: "member",
      tenantMemberRole: "viewer",
      redirectHref: `/app/portal/${PORTAL_ID}?releaseId=release-1`,
    });
  });

  it("finishes invitation acceptance by repairing the portal relationship and creating a session", async () => {
    const portalApp = buildPortalApp();
    const metadata = buildTenantPortalAppInvitationMetadata({
      portalApp,
      targetUserId: USER_ID,
      inviteJobId: "job-invite",
      membershipJobId: "job-membership",
      relationshipTupleJobId: "job-relationship",
    });
    const db = createSupabaseMock(() => ({ data: null, error: null }));

    const session = await finalizeTenantPortalAppInvitationAcceptance({
      db: db as never,
      invitation: buildInvitation(metadata),
      userId: USER_ID,
      userEmail: "member@example.com",
      now: () => NOW,
    });

    expect(session).toMatchObject({
      allowed: true,
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=release-1`,
    });
    expect(findQuery(db.queries, "tenant_relationship_tuples", "upsert")).toBeTruthy();
    expect(findQuery(db.queries, "tenant_member_sessions", "insert")).toMatchObject({
      values: expect.objectContaining({
        tenant_id: TENANT_ID,
        user_id: USER_ID,
        metadata_json: expect.objectContaining({
          appId: portalApp.appId,
          reason: "invitation_acceptance",
        }),
      }),
    });
    expect(db.queries.filter((query) => (
      query.table === "accelerator_portal_member_access_jobs"
      && query.action === "update"
    ))).toHaveLength(3);
  });

  it("loads selected-user published apps without treating them as community self-serve", async () => {
    const portalApp = buildPortalApp();
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: publishedPortalInstanceRow(portalApp) };
      }
      return { data: null, error: null };
    });

    await expect(loadPublishedTenantPortalApp({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
    })).resolves.toMatchObject({
      appId: portalApp.appId,
      login: { accessPolicy: { mode: "selected_users" } },
    });
    await expect(loadCommunitySelfServePortalApp({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
    })).resolves.toBeNull();
  });

  it("does not downgrade an existing community operator when they open the generated app", async () => {
    const portalApp = {
      ...buildPortalApp(),
      login: {
        ...buildPortalApp().login,
        accessPolicy: {
          ...buildPortalApp().login.accessPolicy,
          mode: "tenant_members" as const,
          allowTenantAdmins: true,
          selectedUserIds: [],
        },
        selectedUserCount: 0,
      },
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: publishedPortalInstanceRow(portalApp) };
      }
      return { data: state.values ?? null, error: null };
    });

    await expect(ensureCommunitySelfServePortalAccess({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({ ensured: true });

    expect(findRpcCall(db.rpcCalls, "activate_accelerator_community_self_serve_access")).toMatchObject({
      args: expect.objectContaining({
        p_actor_user_id: USER_ID,
        p_app_id: "app-1",
        p_joined_at: NOW,
        p_portal_id: PORTAL_ID,
        p_required_object_type: "portal_object",
        p_required_relation: "can_read",
        p_release_id: "release-1",
        p_tenant_id: TENANT_ID,
        p_user_id: USER_ID,
      }),
    });
    expect(findQuery(db.queries, "tenant_members", "insert")).toBeFalsy();
    expect(findQuery(db.queries, "tenant_relationship_tuples", "upsert")).toBeFalsy();
  });

  it("fails community self-serve activation before granting relationship access when audited membership activation fails", async () => {
    const portalApp = {
      ...buildPortalApp(),
      login: {
        ...buildPortalApp().login,
        accessPolicy: {
          ...buildPortalApp().login.accessPolicy,
          mode: "tenant_members" as const,
          allowTenantAdmins: true,
          selectedUserIds: [],
        },
        selectedUserCount: 0,
      },
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: publishedPortalInstanceRow(portalApp) };
      }
      return { data: state.values ?? null, error: null };
    }, (state) => {
      if (state.fn === "activate_accelerator_community_self_serve_access") {
        return { error: { message: "membership audit unavailable" } };
      }
      return { data: null, error: null };
    });

    await expect(ensureCommunitySelfServePortalAccess({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).rejects.toThrow("membership audit unavailable");

    expect(findRpcCall(db.rpcCalls, "activate_accelerator_community_self_serve_access")).toBeTruthy();
    expect(findQuery(db.queries, "tenant_relationship_tuples", "upsert")).toBeFalsy();
  });

  it("lists only published community apps as operator login destinations", async () => {
    const communityApp = {
      ...buildPortalApp(),
      login: {
        ...buildPortalApp().login,
        accessPolicy: {
          ...buildPortalApp().login.accessPolicy,
          mode: "tenant_members" as const,
          selectedUserIds: [],
        },
        selectedUserCount: 0,
      },
    };
    const selectedUserApp = buildPortalApp();
    const noOperatorLoginApp = {
      ...communityApp,
      login: {
        ...communityApp.login,
        accessPolicy: {
          ...communityApp.login.accessPolicy,
          allowTenantAdmins: false,
        },
      },
      security: {
        ...communityApp.security,
        allowTenantAdmins: false,
      },
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return {
          data: [
            { app_runtime_json: communityApp, tenant_id: TENANT_ID, portal_id: PORTAL_ID, blueprint_release_id: "release-1", updated_at: NOW },
            { app_runtime_json: selectedUserApp, tenant_id: TENANT_ID, portal_id: "selected", blueprint_release_id: "release-1", updated_at: NOW },
            { app_runtime_json: noOperatorLoginApp, tenant_id: TENANT_ID, portal_id: "strict", blueprint_release_id: "release-1", updated_at: NOW },
          ],
        };
      }
      return { data: null, error: null };
    });

    await expect(listTenantPublishedCommunityPortalAppOptions({
      db: db as never,
      tenantId: TENANT_ID,
    })).resolves.toEqual([{
      accessMode: "tenant_members",
      appId: "app-1",
      entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=release-1`,
      label: "Example Portal",
      portalId: PORTAL_ID,
      releaseId: "release-1",
      solutionSlug: "example-portal",
      updatedAt: NOW,
    }]);
  });

  it("resolves generated app sessions only for the exact release id", async () => {
    const portalApp = buildPortalApp();
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        const releaseFilter = state.filters.find((filter) => filter.column === "blueprint_release_id")?.value;
        return releaseFilter === "release-1"
          ? { data: publishedPortalInstanceRow(portalApp) }
          : { data: null };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: { role: "viewer" } };
      }
      if (state.table === "tenant_relationship_tuples" && state.action === "select") {
        return { data: { id: "tuple-1" } };
      }
      if (state.table === "tenant_member_sessions" && state.action === "insert") {
        return { data: state.values, error: null };
      }
      return { data: null, error: null };
    });

    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: true,
      releaseId: "release-1",
      entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=release-1`,
    });
    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-2",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: false,
      deniedReason: "portal_app_not_found",
      releaseId: "release-2",
      entrypointHref: `/app/portal/${PORTAL_ID}?releaseId=release-2`,
    });
  });

  it("denies generated app sessions when the portal relationship tuple is expired", async () => {
    const portalApp = buildPortalApp();
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: publishedPortalInstanceRow(portalApp) };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: { role: "viewer" } };
      }
      if (state.table === "tenant_relationship_tuples" && state.action === "select") {
        return { data: [{ id: "tuple-1", relation: "can_read", expires_at: "2026-05-17T14:59:59.000Z" }] };
      }
      return { data: null, error: null };
    });

    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: false,
      deniedReason: "relationship_required",
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: "release-1",
    });
    expect(findQuery(db.queries, "tenant_relationship_tuples", "select")).toMatchObject({
      filters: expect.arrayContaining([
        { op: "eq", column: "portal_id", value: PORTAL_ID },
        { op: "eq", column: "object_id", value: PORTAL_ID },
      ]),
    });
    expect(findQuery(db.queries, "tenant_member_sessions", "insert")).toBeFalsy();
  });

  it("denies selected-user generated app sessions when only an older portal relationship tuple exists", async () => {
    const portalApp = {
      ...buildPortalApp(),
      login: {
        ...buildPortalApp().login,
        accessPolicy: {
          ...buildPortalApp().login.accessPolicy,
          selectedUserIds: ["44444444-4444-4444-8444-444444444444"],
        },
        selectedUserCount: 1,
      },
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: publishedPortalInstanceRow(portalApp) };
      }
      if (state.table === "tenant_members" && state.action === "select") {
        return { data: { role: "viewer" } };
      }
      if (state.table === "tenant_relationship_tuples" && state.action === "select") {
        return { data: [{ id: "old-release-tuple", relation: "can_read", expires_at: null }] };
      }
      return { data: null, error: null };
    });

    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: false,
      deniedReason: "selected_user_required",
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: "release-1",
    });
    expect(findQuery(db.queries, "tenant_relationship_tuples", "select")).toBeFalsy();
    expect(findQuery(db.queries, "tenant_member_sessions", "insert")).toBeFalsy();
  });

  it("denies generated app sessions when app runtime JSON does not match the published portal row", async () => {
    const portalApp = {
      ...buildPortalApp(),
      hierarchy: {
        ...buildPortalApp().hierarchy,
        portalId: "44444444-4444-4444-8444-444444444444",
      },
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return {
          data: {
            tenant_id: TENANT_ID,
            portal_id: PORTAL_ID,
            blueprint_release_id: "release-1",
            app_runtime_json: portalApp,
          },
        };
      }
      return { data: null, error: null };
    });

    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: false,
      deniedReason: "portal_app_runtime_missing",
      portalId: PORTAL_ID,
      releaseId: "release-1",
    });
    expect(findQuery(db.queries, "tenant_members", "select")).toBeFalsy();
  });

  it("denies generated app sessions when app runtime identity fields are empty", async () => {
    const portalApp = {
      ...buildPortalApp(),
      appId: "",
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return {
          data: {
            tenant_id: TENANT_ID,
            portal_id: PORTAL_ID,
            blueprint_release_id: "release-1",
            app_runtime_json: portalApp,
          },
        };
      }
      return { data: null, error: null };
    });

    await expect(resolveTenantPortalAppSession({
      db: db as never,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      userId: USER_ID,
      now: () => NOW,
    })).resolves.toMatchObject({
      allowed: false,
      deniedReason: "portal_app_runtime_missing",
      portalId: PORTAL_ID,
      releaseId: "release-1",
    });
    expect(findQuery(db.queries, "tenant_members", "select")).toBeFalsy();
  });
});

function buildPortalApp(): AcceleratorTenantPortalAppRuntime {
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    version: 1,
    appId: "app-1",
    tenantId: TENANT_ID,
    solutionId: "solution-1",
    solutionSlug: "example-portal",
    blueprintId: "blueprint-1",
    blueprintReleaseId: "release-1",
    contractLanguage: {
      manifestHash: "hash",
      blockLanguageCount: 1,
      requiredSurfaces: ["compact", "sidebar", "workspace"],
    },
    hierarchy: {
      schema: "accelerator.tenant_portal_app_hierarchy",
      version: 1,
      appId: "app-1",
      tenantId: TENANT_ID,
      portalId: PORTAL_ID,
      releaseId: "release-1",
      pages: [],
      blockCount: 0,
      subblockCount: 0,
      sharedWidgetInstanceIds: [],
    },
    login: {
      surface: "member_portal",
      accessPolicy: {
        schema: "accelerator.portal_instance_access_policy",
        version: 1,
        mode: "selected_users",
        loginSurface: "member_portal",
        allowTenantAdmins: true,
        selectedUserIds: [USER_ID],
        requiredRelationship: {
          relation: "can_read",
          objectType: "portal_object",
        },
        createdFrom: "operator_selection",
      },
      selectedUserCount: 1,
    },
    memberSetup: {
      steps: ["login", "profile_form", "source_ingestion", "portal_setup", "widget_actions"],
      formPrimitive: "accelerator.request.create",
      ingestionPrimitive: "accelerator.source.capture",
      portalSetupPrimitive: "accelerator.portal.instantiate_solution",
      sourceIntake: null,
    },
    provisioning: {
      supportsManyPortalInstances: true,
      idempotencyScope: "tenant:portal:release",
      maxSelectedUsersPerBatch: 500,
      releaseScoped: true,
    },
    security: {
      draftReadsAllowed: false,
      requiresRelationshipCheck: true,
      allowTenantAdmins: true,
    },
    sharedWidgets: {
      schema: "accelerator.tenant_shared_widget_sync_policy",
      version: 1,
      strategy: "shared_content_to_portal_projection",
      releaseScoped: true,
      widgets: [],
      routes: ["content.publish", "audience.filter", "projection.materialize", "read_receipt.record"],
    },
  };
}

function buildJobs(): AcceleratorPortalMemberAccessJobRecord[] {
  return [
    buildJob("job-invite", "invite"),
    buildJob("job-membership", "membership"),
    buildJob("job-relationship", "relationship_tuple"),
  ];
}

function buildJob(
  accessJobId: string,
  jobKind: AcceleratorPortalMemberAccessJobRecord["jobKind"],
): AcceleratorPortalMemberAccessJobRecord {
  return {
    schema: "accelerator.portal_member_access_job_record",
    version: 1,
    accessJobId,
    tenantId: TENANT_ID,
    portalId: PORTAL_ID,
    releaseId: "release-1",
    appId: "app-1",
    jobKind,
    targetUserId: USER_ID,
    email: jobKind === "invite" ? "member@example.com" : null,
    idempotencyKey: accessJobId,
    status: "pending",
    payload: {},
    createdAt: NOW,
    completedAt: null,
  };
}

function buildInvitation(metadata: TenantPortalAppInvitationMetadata): TenantInvitationRow {
  return {
    id: "invite-1",
    tenantId: TENANT_ID,
    email: "member@example.com",
    role: "viewer",
    status: "accepted",
    expiresAt: "2026-05-24T15:00:00.000Z",
    invitedBy: null,
    acceptedAt: NOW,
    acceptedBy: USER_ID,
    revokedAt: null,
    revokedBy: null,
    metadata,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function publishedPortalInstanceRow(portalApp: AcceleratorTenantPortalAppRuntime) {
  return {
    tenant_id: portalApp.tenantId,
    portal_id: portalApp.hierarchy.portalId,
    blueprint_release_id: portalApp.blueprintReleaseId,
    app_runtime_json: portalApp,
  };
}
