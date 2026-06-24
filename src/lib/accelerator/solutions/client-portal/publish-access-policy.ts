import type { PortalInstanceAccessPolicy } from "@/lib/accelerator/state-engine";

export function readClientPortalPublishAccessPolicy(
  body: Record<string, unknown>,
): PortalInstanceAccessPolicy {
  const accessMode = readAccessMode(body.accessMode);
  const selectedUserIds = readStringList(body.selectedUserIds ?? body.memberUserIds);

  if (!accessMode) {
    throw new Error("accessMode is required before publishing a client portal solution.");
  }

  if (accessMode === "selected_users") {
    if (selectedUserIds.length === 0) {
      throw new Error("selected_users accessMode requires at least one selectedUserIds entry.");
    }
    return {
      schema: "accelerator.portal_instance_access_policy",
      version: 1,
      mode: "selected_users",
      loginSurface: "member_portal",
      allowTenantAdmins: false,
      selectedUserIds,
      requiredRelationship: { relation: "can_read", objectType: "portal_object" },
      createdFrom: "operator_selection",
    };
  }

  if (selectedUserIds.length > 0) {
    throw new Error("community_self_serve accessMode cannot include selectedUserIds; choose selected_users explicitly.");
  }
  if (body.communitySelfServeConfirmed !== true) {
    throw new Error("community_self_serve accessMode requires communitySelfServeConfirmed=true.");
  }

  return {
    schema: "accelerator.portal_instance_access_policy",
    version: 1,
    mode: "tenant_members",
    loginSurface: "member_portal",
    allowTenantAdmins: true,
    selectedUserIds: [],
    requiredRelationship: { relation: "can_read", objectType: "portal_object" },
    createdFrom: "template_default",
  };
}

function readAccessMode(value: unknown) {
  if (value === "selected_users") return "selected_users";
  if (value === "community_self_serve" || value === "tenant_members") return "community_self_serve";
  return null;
}

function readStringList(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()))]
    : [];
}
