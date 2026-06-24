import { describe, expect, it } from "vitest";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";
import {
  ACCELERATOR_TERMINOLOGY_PROFILE_DEFINITIONS,
  BFN_PRODUCTIZATION_INVENTORY,
  allowsUnauthenticatedHostStyleAcceleratorAccess,
  applyAcceleratorTerminologyText,
  getAcceleratorNotificationPreset,
  getAcceleratorSourceMappingProfile,
  getAcceleratorTenantPreset,
  getAcceleratorTerminologyPhrase,
  getAcceleratorTerminologyProfile,
  getAcceleratorWidgetSet,
  resolveAcceleratorIntakeMappingProfileFromConfig,
  resolveAcceleratorNotificationPresetFromConfig,
  resolveAcceleratorSourceMappingProfileFromConfig,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorWorkspaceStructureFromConfig,
  resolveAcceleratorWidgetSetFromConfig,
} from "@/lib/accelerator/productization";

describe("accelerator productization inventory", () => {
  it("captures the main BFN decomposition seams", () => {
    expect(BFN_PRODUCTIZATION_INVENTORY.map((item) => item.category)).toEqual([
      "tenant_preset",
      "widget_set_choice",
      "intake_mapping_profile",
      "notification_preset",
      "shared_core_logic",
    ]);
  });
});

describe("accelerator tenant product config resolution", () => {
  it("resolves the BFN tenant to the explicit networking preset", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      metadata: {
        accelerator: {
          product: {
            presetKey: "bfn_networking",
            overrides: {
              shellPresetKey: "bfn_networking_shell",
              publicRouteStyle: "default_host",
              directoryAccessPolicy: "member_or_portal_holder",
              brandName: "BFN Incubator UofT",
            },
          },
        },
      },
      settings: null,
    });

    expect(config.presetKey).toBe("bfn_networking");
    expect(config.shellPresetKey).toBe("accelerator_editorial_shell");
    expect(config.workspaceStructureKey).toBe("founder_portfolio_editorial_v1");
    expect(config.publicRouteStyle).toBe("default_host");
    expect(config.directoryAccessPolicy).toBe("member_or_portal_holder");
    expect(config.documentsFilterCapabilityPresetKey).toBe("founder_portfolio_default_v1");
    expect(config.sourceMappingProfileKey).toBe("bfn_airtable_founder_intake_v1");
    expect(config.brandLogoSrc).toBe("/brand/bfn-logo-colour.png");
    expect(config.brandLogoAlt).toBe("Black Founders Network");
    expect(config.defaultAiHighlightColor).toBe("#2F5DD7");
    expect(config.paths.directory).toBe("/directory");
    expect(config.paths.dashboard).toBe("/bfn-uoft/dashboard");
    expect(config.paths.campaigns).toBe("/bfn-uoft/dashboard/campaigns");
    expect(config.brandName).toBe("BFN Incubator UofT");
    expect(config.rbac?.fieldScopesByTenantRole).toEqual({
      owner: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
      admin: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
      editor: [...OPERATOR_PORTFOLIO_FIELD_SCOPES],
      viewer: [],
    });
  });

  it("resolves the Global Bridge tenant to the reusable immigration workspace preset", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-global-bridge",
      slug: "global-bridge",
      name: "Global Bridge",
      metadata: {
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
            overrides: {
              shellPresetKey: "bfn_networking_shell",
              themePresetKey: "bfn_editorial",
              workspaceStructureKey: "immigration_reference_stack_v1",
              widgetSetKey: "immigration_workspace_matter_v2",
              intakeMappingProfileKey: "bfn_founder_intake_v1",
              sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
              notificationPresetKey: "bfn_founder_notifications_v1",
              publicRouteStyle: "default_host",
              directoryAccessPolicy: "member_or_portal_holder",
              brandName: "Global Bridge",
            },
          },
        },
      },
      settings: null,
    });

    expect(config.presetKey).toBe("immigration_workspace_accelerator_v1");
    expect(config.shellPresetKey).toBe("accelerator_editorial_shell");
    expect(config.themePresetKey).toBe("accelerator_editorial");
    expect(config.workspaceStructureKey).toBe("immigration_reference_stack_v1");
    expect(config.widgetSetKey).toBe("immigration_workspace_matter_v2");
    expect(config.terminologyProfileKey).toBe("immigration_workspace_bracketed_v1");
    expect(config.intakeMappingProfileKey).toBe("bfn_founder_intake_v1");
    expect(config.sourceMappingProfileKey).toBe("bfn_airtable_founder_intake_v1");
    expect(config.notificationPresetKey).toBe("bfn_founder_notifications_v1");
    expect(config.publicRouteStyle).toBe("default_host");
    expect(config.directoryAccessPolicy).toBe("member_or_portal_holder");
    expect(config.documentsFilterCapabilityPresetKey).toBe("immigration_workspace_default_v1");
    expect(config.enabledPages).toContain("smartIntakes");
    expect(config.enabledPages).not.toContain("campaigns");
    expect(config.enabledPages).not.toContain("records");
    expect(config.paths.directory).toBe("/directory");
    expect(config.paths.dashboard).toBe("/global-bridge/dashboard");
    expect(config.brandName).toBe("Global Bridge");
  });

  it("does not infer the BFN preset from slug alone", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-bfn",
      slug: "bfn-uoft",
      name: "BFN Incubator UofT",
      metadata: {
        vertical: "accelerator",
      },
      settings: null,
    });

    expect(config.presetKey).toBe("generic_accelerator");
    expect(config.publicRouteStyle).toBe("tenant_slug");
    expect(config.directoryAccessPolicy).toBe("tenant_members_only");
    expect(config.documentsFilterCapabilityPresetKey).toBe("founder_portfolio_default_v1");
    expect(config.brandLogoSrc).toBeNull();
    expect(config.defaultAiHighlightColor).toBeNull();
  });

  it("resolves a generic accelerator tenant to the shared preset", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-generic",
      slug: "new-harbour-accelerator",
      name: "New Harbour Accelerator",
      metadata: {
        vertical: "accelerator",
      },
      settings: null,
    });

    expect(config.presetKey).toBe("generic_accelerator");
    expect(config.paths.directory).toBe("/new-harbour-accelerator/directory");
    expect(config.paths.dashboard).toBe("/new-harbour-accelerator/dashboard");
    expect(config.paths.campaigns).toBe("/new-harbour-accelerator/dashboard/campaigns");
    expect(config.widgetSetKey).toBe("accelerator_portfolio_v1");
    expect(config.workspaceStructureKey).toBe("generic_founder_portfolio_v1");
    expect(config.sourceMappingProfileKey).toBe("generic_airtable_founder_intake_v1");
    expect(config.notificationPresetKey).toBe("generic_founder_notifications_v1");
    expect(config.documentsFilterCapabilityPresetKey).toBe("founder_portfolio_default_v1");
    expect(config.rbac?.fieldScopesByTenantRole).toEqual({
      owner: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
      admin: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
      editor: [...OPERATOR_PORTFOLIO_FIELD_SCOPES],
      viewer: [],
    });
  });

  it("honors explicit metadata overrides without forking shared registries", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-override",
      slug: "custom-program",
      name: "Custom Program",
      metadata: {
        vertical: "accelerator",
        accelerator: {
          product: {
            presetKey: "generic_accelerator",
            overrides: {
              widgetSetKey: "bfn_founder_portfolio_v2",
              sourceMappingProfileKey: "generic_airtable_founder_intake_v1",
              publicRouteStyle: "default_host",
              directoryAccessPolicy: "member_or_portal_holder",
              brandName: "Custom Program Network",
              brandLogoSrc: "https://cdn.example.com/custom-program-mark.svg",
              brandLogoAlt: "Custom Program mark",
              defaultAiHighlightColor: "#0F8A5F",
            },
          },
        },
      },
      settings: null,
    });

    expect(config.widgetSetKey).toBe("accelerator_portfolio_editorial_v1");
    expect(config.workspaceStructureKey).toBe("generic_founder_portfolio_v1");
    expect(config.sourceMappingProfileKey).toBe("generic_airtable_founder_intake_v1");
    expect(config.publicRouteStyle).toBe("default_host");
    expect(config.directoryAccessPolicy).toBe("member_or_portal_holder");
    expect(config.documentsFilterCapabilityPresetKey).toBe("founder_portfolio_default_v1");
    expect(config.brandName).toBe("Custom Program Network");
    expect(config.brandLogoSrc).toBe("https://cdn.example.com/custom-program-mark.svg");
    expect(config.brandLogoAlt).toBe("Custom Program mark");
    expect(config.defaultAiHighlightColor).toBe("#0F8A5F");
    expect(config.paths.dashboard).toBe("/custom-program/dashboard");
    expect(config.paths.campaigns).toBe("/custom-program/dashboard/campaigns");
    expect(resolveAcceleratorWidgetSetFromConfig(config).layoutId).toBe("accelerator_portfolio_editorial_v1");
  });

  it("supports tenant-level page and notification diffs over a shared preset", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-diff",
      slug: "bfn-diff",
      name: "BFN Diff",
      metadata: {
        accelerator: {
          product: {
            presetKey: "bfn_networking",
            overrides: {
              pageVisibilityOverrides: {
                rollout: false,
              },
              notificationPurposeOverrides: {
                update_request: {
                  subjectTemplate: "Send your monthly founder update",
                  bodyTemplate: "Share your latest founder networking update and any operator asks.",
                },
              },
            },
          },
        },
      },
      settings: null,
    });

    const notificationPreset = resolveAcceleratorNotificationPresetFromConfig(config);

    expect(config.enabledPages).toContain("campaigns");
    expect(config.enabledPages).not.toContain("rollout");
    expect(notificationPreset.key).toBe("bfn_founder_notifications_v1");
    expect(notificationPreset.subjectTemplates.update_request).toBe("Send your monthly founder update");
    expect(notificationPreset.bodyTemplates.update_request).toContain("latest founder networking update");
    expect(notificationPreset.subjectTemplates.portal_ready).toBe("Your founder networking portal is ready");
  });

  it("lets settings overrides win over metadata defaults", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-settings",
      slug: "settings-first",
      name: "Settings First",
      metadata: {
        accelerator: {
          product: {
            presetKey: "generic_accelerator",
            overrides: {
              publicRouteStyle: "tenant_slug",
              directoryAccessPolicy: "tenant_members_only",
            },
          },
        },
      },
      settings: {
        accelerator: {
          product: {
            overrides: {
              publicRouteStyle: "default_host",
              directoryAccessPolicy: "member_or_portal_holder",
            },
          },
        },
      },
    });

    expect(config.publicRouteStyle).toBe("default_host");
    expect(config.directoryAccessPolicy).toBe("member_or_portal_holder");
  });

  it("merges metadata and settings diffs without replacing the whole preset surface", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-merged-diff",
      slug: "merged-diff",
      name: "Merged Diff",
      metadata: {
        accelerator: {
          product: {
            presetKey: "bfn_networking",
            overrides: {
              pageVisibilityOverrides: {
                rollout: false,
              },
              notificationPurposeOverrides: {
                update_request: {
                  subjectTemplate: "Metadata subject",
                },
              },
            },
          },
        },
      },
      settings: {
        accelerator: {
          product: {
            overrides: {
              notificationPurposeOverrides: {
                update_request: {
                  bodyTemplate: "Settings body copy",
                },
              },
            },
          },
        },
      },
    });

    const notificationPreset = resolveAcceleratorNotificationPresetFromConfig(config);

    expect(config.enabledPages).not.toContain("rollout");
    expect(notificationPreset.subjectTemplates.update_request).toBe("Metadata subject");
    expect(notificationPreset.bodyTemplates.update_request).toBe("Settings body copy");
  });

  it("keeps BFN host-style routes authenticated while allowing other host-style products to opt into anonymous shell access", () => {
    expect(allowsUnauthenticatedHostStyleAcceleratorAccess({
      presetKey: "bfn_networking",
      publicRouteStyle: "default_host",
    })).toBe(false);

    expect(allowsUnauthenticatedHostStyleAcceleratorAccess({
      presetKey: "immigration_workspace_accelerator_v1",
      publicRouteStyle: "default_host",
    })).toBe(true);

    expect(allowsUnauthenticatedHostStyleAcceleratorAccess({
      presetKey: "generic_accelerator",
      publicRouteStyle: "tenant_slug",
    })).toBe(false);
  });

  it("preserves custom document filter systems from tenant config overrides", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-custom-filters",
      slug: "custom-filters",
      name: "Custom Filters",
      metadata: {
        accelerator: {
          product: {
            presetKey: "generic_accelerator",
            overrides: {
              documentsFilterSystem: {
                filters: [
                  {
                    id: "all",
                    label: "All",
                  },
                  {
                    id: "identity",
                    label: "Identity",
                    description: "Identity documents only.",
                    documentClassifications: ["passport", "id_document"],
                    indexTerms: ["passport", "identity"],
                  },
                ],
              },
            },
          },
        },
      },
      settings: null,
    });

    expect(config.documentsFilterCapabilityPresetKey).toBe("founder_portfolio_default_v1");
    expect(config.documentsFilterSystem?.filters.map((filter) => filter.id)).toEqual(["all", "identity"]);
    expect(config.documentsFilterSystem?.filters[1]).toMatchObject({
      id: "identity",
      label: "Identity",
      description: "Identity documents only.",
      documentClassifications: ["passport", "id_document"],
      indexTerms: ["passport", "identity"],
    });
  });
});

describe("accelerator preset registries", () => {
  it("links presets to real widget, intake, and notification registries", () => {
    const preset = getAcceleratorTenantPreset("bfn_networking");
    expect(preset).not.toBeNull();

    const widgetSet = getAcceleratorWidgetSet(preset?.widgetSetKey);
    const sourceMappingProfile = getAcceleratorSourceMappingProfile(preset?.sourceMappingProfileKey);
    const notificationPreset = getAcceleratorNotificationPreset(preset?.notificationPresetKey);

    expect(widgetSet?.widgets.map((widget) => widget.widgetId)).toContain("founder_identity");
    expect(sourceMappingProfile?.fieldMappings.map((mapping) => mapping.canonicalField)).toContain("startupName");
    expect(notificationPreset?.enabledPurposes).toContain("portal_ready");
  });

  it("registers the reusable immigration workspace preset with a dedicated structure and widget set", () => {
    const preset = getAcceleratorTenantPreset("immigration_workspace_accelerator_v1");
    const immigrationWorkspaceWidgetSet = getAcceleratorWidgetSet("immigration_workspace_matter_v2");

    expect(preset).toMatchObject({
      key: "immigration_workspace_accelerator_v1",
      shellPresetKey: "accelerator_editorial_shell",
      themePresetKey: "accelerator_editorial",
      workspaceStructureKey: "immigration_reference_stack_v1",
      widgetSetKey: "immigration_workspace_matter_v2",
      documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
      terminologyProfileKey: "immigration_workspace_bracketed_v1",
      intakeMappingProfileKey: "bfn_founder_intake_v1",
      sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
      notificationPresetKey: "bfn_founder_notifications_v1",
      directoryAccessPolicy: "member_or_portal_holder",
    });
    expect(preset?.enabledPages).toEqual([
      "directory",
      "solutions",
      "fleet",
      "requests",
      "results",
      "questionnaires",
      "smartIntakes",
      "ask",
      "rollout",
      "settings",
    ]);
    expect(immigrationWorkspaceWidgetSet?.layoutId).toBe("immigration_workspace_matter_v2");
    expect(immigrationWorkspaceWidgetSet?.widgets.map((widget) => widget.widgetId)).toEqual([
      "consultant_note",
      "case_summary",
      "action_items",
      "stage_overview",
      "document_list",
      "glance_metrics",
      "appointment_scheduler",
      "family_checklist",
      "activity_feed",
      "journey_timeline",
    ]);
  });

  it("resolves the workspace structure preset from tenant config", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-global-bridge",
      slug: "global-bridge",
      name: "Global Bridge",
      metadata: {
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
          },
        },
      },
      settings: null,
    });

    expect(resolveAcceleratorWorkspaceStructureFromConfig(config)).toBe("immigration_reference_stack_v1");
  });

  it("resolves active intake, source mapping, and notification presets from resolved tenant config", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-generic",
      slug: "generic-tenant",
      name: "Generic Tenant",
      metadata: {
        vertical: "accelerator",
      },
      settings: null,
    });

    const intakeProfile = resolveAcceleratorIntakeMappingProfileFromConfig(config);
    const sourceMappingProfile = resolveAcceleratorSourceMappingProfileFromConfig(config);
    const notificationPreset = resolveAcceleratorNotificationPresetFromConfig(config);

    expect(intakeProfile.key).toBe("generic_founder_networking_v1");
    expect(sourceMappingProfile.key).toBe("generic_airtable_founder_intake_v1");
    expect(notificationPreset.key).toBe("generic_founder_notifications_v1");
  });

  it("applies immigration workspace bracketed terminology to visible intake and notification copy without changing the underlying profile keys", () => {
    const config = resolveAcceleratorTenantProductConfig({
      id: "tenant-global-bridge",
      slug: "global-bridge",
      name: "Global Bridge",
      metadata: {
        accelerator: {
          product: {
            presetKey: "immigration_workspace_accelerator_v1",
          },
        },
      },
      settings: null,
    });

    const intakeProfile = resolveAcceleratorIntakeMappingProfileFromConfig(config);
    const notificationPreset = resolveAcceleratorNotificationPresetFromConfig(config);

    expect(intakeProfile.key).toBe("bfn_founder_intake_v1");
    expect(intakeProfile.terminologyProfileKey).toBe("immigration_workspace_bracketed_v1");
    expect(intakeProfile.intakePageCopy.introLine).toContain("founder [client] networking portal");
    expect(intakeProfile.intakePageCopy.stepBlurbs.founder).toContain("founder [client] snapshot");
    expect(notificationPreset.key).toBe("bfn_founder_notifications_v1");
    expect(notificationPreset.terminologyProfileKey).toBe("immigration_workspace_bracketed_v1");
    expect(notificationPreset.subjectTemplates.portal_ready).toBe("Your founder [client] networking portal is ready");
    expect(notificationPreset.bodyTemplates.update_request).toContain("founder [client] networking profile");
    expect(notificationPreset.bodyTemplates.update_request).toContain("operator support");
  });
});

describe("accelerator terminology helpers", () => {
  it("lets derived terminology profiles extend the shared default role map", () => {
    const defaultProfile = getAcceleratorTerminologyProfile("default_founder_networking_v1");
    const profile = getAcceleratorTerminologyProfile("immigration_workspace_bracketed_v1");

    expect(ACCELERATOR_TERMINOLOGY_PROFILE_DEFINITIONS.immigration_workspace_bracketed_v1).toMatchObject({
      extends: "default_founder_networking_v1",
      roles: {
        founder: "Founder [Client]",
        mentors: "Mentors [Counsel]",
      },
    });
    expect(defaultProfile?.roles.founder).toBe("Founder");
    expect(profile?.roles.founder).toBe("Founder [Client]");
    expect(profile?.roles.startups).toBe("Startups [Matters]");
  });

  it("returns bracketed immigration workspace role labels and common phrases", () => {
    const profile = getAcceleratorTerminologyProfile("immigration_workspace_bracketed_v1");

    expect(profile?.roles.founder).toBe("Founder [Client]");
    expect(profile?.roles.startups).toBe("Startups [Matters]");
    expect(getAcceleratorTerminologyPhrase({
      profile: profile!,
      phrase: "directory_title",
    })).toBe("Founder [Client] Directory");
    expect(applyAcceleratorTerminologyText({
      profile: profile!,
      text: "Search founders, startups, and mentors",
    })).toBe("Search founders [clients], startups [matters], and mentors [counsel]");
  });
});
