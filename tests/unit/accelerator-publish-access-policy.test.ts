import { describe, expect, it } from "vitest";
import { readClientPortalPublishAccessPolicy } from "@/lib/accelerator/solutions/client-portal/publish-access-policy";

describe("client portal publish access policy", () => {
  it("requires an explicit access mode", () => {
    expect(() => readClientPortalPublishAccessPolicy({})).toThrow("accessMode is required");
  });

  it("requires explicit confirmation for community self-serve access", () => {
    expect(() => readClientPortalPublishAccessPolicy({
      accessMode: "community_self_serve",
    })).toThrow("communitySelfServeConfirmed=true");
  });

  it("builds community self-serve access only after explicit confirmation", () => {
    expect(readClientPortalPublishAccessPolicy({
      accessMode: "community_self_serve",
      communitySelfServeConfirmed: true,
    })).toMatchObject({
      allowTenantAdmins: true,
      createdFrom: "template_default",
      loginSurface: "member_portal",
      mode: "tenant_members",
      requiredRelationship: { relation: "can_read", objectType: "portal_object" },
      selectedUserIds: [],
    });
  });

  it("fails closed when selected-users mode has no users", () => {
    expect(() => readClientPortalPublishAccessPolicy({
      accessMode: "selected_users",
      selectedUserIds: [],
    })).toThrow("selected_users accessMode requires");
  });

  it("fails when selected users are sent with community access", () => {
    expect(() => readClientPortalPublishAccessPolicy({
      accessMode: "community_self_serve",
      communitySelfServeConfirmed: true,
      selectedUserIds: ["member-a"],
    })).toThrow("cannot include selectedUserIds");
  });

  it("uses selected-user access only when actual user ids are supplied", () => {
    expect(readClientPortalPublishAccessPolicy({
      accessMode: "selected_users",
      selectedUserIds: [" member-a ", "", "member-a", "member-b"],
    })).toMatchObject({
      allowTenantAdmins: false,
      createdFrom: "operator_selection",
      mode: "selected_users",
      selectedUserIds: ["member-a", "member-b"],
    });
  });
});
