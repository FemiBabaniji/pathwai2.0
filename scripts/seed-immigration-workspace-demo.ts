import crypto from "node:crypto";
import { config as loadEnv } from "dotenv";
import {
  buildImmigrationWorkspaceAcceleratorTenantMetadataOverride,
  buildImmigrationWorkspaceAcceleratorTenantSettingsOverride,
} from "../src/lib/accelerator/productization/immigration-workspace-tenant-config";
import { STARTUP_PORTFOLIO_TEMPLATE } from "../src/lib/accelerator/templates";
import {
  buildFounderPortalStateInsertColumns,
  buildFounderPortalStateUpdateColumns,
} from "../src/lib/founder/published-runtime-repository";
import { saveImmigrationConsultantCanonicalAnswers } from "../src/lib/immigration/smart-intakes/canonical-answer-service";
import { loadImmigrationWorkspacePublicSnapshot } from "../src/lib/immigration/workspace/service";
import { buildImmigrationWorkspacePublishedDescriptor } from "../src/lib/immigration/workspace/published-snapshot";
import { asAdminDb, getDemoAdminClient } from "../src/lib/supabase/admin";
import { provisionTenant } from "../src/lib/tenant/provision";

loadEnv({ path: ".env.local" });
loadEnv();

const TENANT_NAME = "Immigration Workspace Demo";
const TENANT_SLUG = "immigration-workspace-demo";
const TENANT_HOSTNAME = "immigration-workspace-demo.coarray.com";
const CLIENT_NAME = "Chinedu Okafor";
const SPOUSE_NAME = "Amara Okafor";
const CHILD_NAME = "Adaora Okafor";
const DEPENDENT_NAME = "Kamsi Okafor";
const CLIENT_SLUG = "chinedu-okafor";
const ENGAGEMENT_NAME = "Chinedu Okafor Immigration Workspace";
const ENGAGEMENT_SLUG = "chinedu-okafor-immigration-workspace";
const DEMO_PRINCIPAL_DATE_OF_BIRTH = "1989-11-08";
const DEMO_SPOUSE_DATE_OF_BIRTH = "1991-04-16";
const DEMO_CHILD_DATE_OF_BIRTH = "2017-06-21";
const DEMO_DEPENDENT_DATE_OF_BIRTH = "2013-02-03";
const DEMO_CANONICAL_SEED = {
  principal: {
    uci: "1234-5678",
    sex: "Male",
    countryOfBirth: "Nigeria",
    cityOfBirth: "Lagos",
    countryOfCitizenship: "Nigeria",
    maritalStatus: "Married",
    preferredCorrespondenceLanguage: "English",
    phonePrimary: "+234 803 555 0148",
    passportNumber: "A1234567",
    passportExpiry: "2031-08-22",
    currentOccupation: "Operations Manager",
    familySize: "4",
    accountBalanceCad: "24500",
    proofOfFundsAmountCad: "24500",
    currentAddress: {
      unit: "18",
      street_number: "18",
      street_name: "Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      province_state: "Lagos",
      postal_code: "106104",
      country: "Nigeria",
    },
    currentResidenceStatusHistory: {
      current_country: "Nigeria",
      current_status: "Citizen",
      status_from_date: "1989-11-08",
      status_to_date: "",
      status_history: [],
    },
    nationalIdentityDocumentDetails: {
      has_document: "yes",
      document_number: "NIN-OKAFOR-4402",
      country_of_issue: "Nigeria",
      issue_date: "2020-01-15",
      expiry_date: "2030-01-15",
    },
    travelHistory10y: [
      {
        country: "United Kingdom",
        from_date: "2024-09-14",
        to_date: "2024-09-22",
        reason: "business",
        details: "Client meetings in London and Manchester",
      },
      {
        country: "United Arab Emirates",
        from_date: "2023-08-05",
        to_date: "2023-08-13",
        reason: "vacation",
      },
      {
        country: "Kenya",
        from_date: "2022-03-02",
        to_date: "2022-03-08",
        reason: "conference",
      },
    ],
    applicationFeePaid: {
      fee_type: "Permanent residence application",
      amount: 1540,
      receipt_number: "IRCC-DEMO-8841",
      paid_date: "2026-05-01",
    },
  },
  spouse: {
    sex: "Female",
    countryOfBirth: "Nigeria",
    cityOfBirth: "Enugu",
    countryOfCitizenship: "Nigeria",
    maritalStatus: "Married",
    passportNumber: "S7654321",
    passportExpiry: "2030-11-12",
    currentOccupation: "Teacher",
    currentAddress: {
      unit: "18",
      street_number: "18",
      street_name: "Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      province_state: "Lagos",
      postal_code: "106104",
      country: "Nigeria",
    },
    travelHistory10y: [
      {
        country: "Ghana",
        from_date: "2024-02-09",
        to_date: "2024-02-14",
        reason: "Vacation",
        details: "Family holiday in Accra and Cape Coast",
      },
    ],
  },
  child: {
    sex: "Female",
    countryOfBirth: "Nigeria",
    cityOfBirth: "Lagos",
    maritalStatus: "Single",
    currentOccupation: "Student",
    currentAddress: {
      unit: "18",
      street_number: "18",
      street_name: "Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      province_state: "Lagos",
      postal_code: "106104",
      country: "Nigeria",
    },
  },
  dependent: {
    sex: "Male",
    countryOfBirth: "Nigeria",
    cityOfBirth: "Abuja",
    maritalStatus: "Single",
    currentOccupation: "Student",
    currentAddress: {
      unit: "18",
      street_number: "18",
      street_name: "Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      province_state: "Lagos",
      postal_code: "106104",
      country: "Nigeria",
    },
  },
} as const;

const PRINCIPAL_FAMILY_NAME = "Okafor";
const PRINCIPAL_GIVEN_NAMES = "Chinedu";
const SPOUSE_FAMILY_NAME = "Okafor";
const SPOUSE_GIVEN_NAMES = "Amara";
const CHILD_FAMILY_NAME = "Okafor";
const CHILD_GIVEN_NAMES = "Adaora";
const DEPENDENT_FAMILY_NAME = "Okafor";
const DEPENDENT_GIVEN_NAMES = "Kamsi";

type TenantRow = {
  id: string;
  slug: string;
  name: string;
  owner_user_id?: string | null;
  created_by?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringFlag(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  return readString(process.argv[index + 1]);
}

function resolveSeedUserIdOverride() {
  return readStringFlag("--owner-user-id")
    ?? readString(process.env.IMMIGRATION_DEMO_OWNER_USER_ID)
    ?? readString(process.env.DEMO_OWNER_USER_ID);
}

async function resolveSeedUserId(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  overrideUserId?: string | null;
}) {
  if (readString(args.overrideUserId)) {
    return String(args.overrideUserId);
  }

  const [{ data: tenant, error: tenantError }, { data: engagement, error: engagementError }, { data: profile, error: profileError }] = await Promise.all([
    args.db
      .from("tenants")
      .select("owner_user_id, created_by")
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
    args.db
      .from("engagements")
      .select("owner_id")
      .limit(1)
      .maybeSingle(),
    args.db
      .from("profiles")
      .select("id")
      .limit(1)
      .maybeSingle(),
  ]);

  if (tenantError) {
    throw new Error(tenantError.message || "Failed to inspect existing tenants while resolving the immigration demo owner.");
  }

  if (engagementError) {
    throw new Error(engagementError.message || "Failed to inspect existing engagements while resolving the immigration demo owner.");
  }

  const profileLookupUnavailable = profileError?.message?.includes("public.profiles");
  if (profileError && !profileLookupUnavailable) {
    throw new Error(profileError.message || "Failed to inspect profiles while resolving the immigration demo owner.");
  }

  return readString(tenant?.owner_user_id)
    ?? readString(tenant?.created_by)
    ?? readString(engagement?.owner_id)
    ?? (profileLookupUnavailable ? null : readString(profile?.id))
    ?? null;
}

async function ensureTenant(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  ownerUserId: string;
}) {
  const existing = await args.db
    .from("tenants")
    .select("id, slug, name, owner_user_id, created_by")
    .eq("slug", TENANT_SLUG)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message || "Failed to look up the immigration demo tenant");
  }

  if (existing.data) {
    return existing.data as TenantRow;
  }

  const created = await provisionTenant({
    name: TENANT_NAME,
    slug: TENANT_SLUG,
    primaryHostname: TENANT_HOSTNAME,
    provisioningType: "immigration_workspace",
    verticalPreset: "immigration",
    ownerUserId: args.ownerUserId,
    createdBy: args.ownerUserId,
    settingsOverrides: buildImmigrationWorkspaceAcceleratorTenantSettingsOverride({
      brandName: TENANT_NAME,
    }),
    metadataOverrides: buildImmigrationWorkspaceAcceleratorTenantMetadataOverride({
      brandName: TENANT_NAME,
    }),
    notes: "Seeded by scripts/seed-immigration-workspace-demo.ts",
  });

  return created.tenant as TenantRow;
}

async function ensureClient(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
  ownerUserId: string;
}) {
  const existing = await args.db
    .from("clients")
    .select("id")
    .eq("tenant_id", args.tenantId)
    .eq("slug", CLIENT_SLUG)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message || "Failed to look up the immigration demo client");
  }

  if (existing.data?.id) {
    return String(existing.data.id);
  }

  const inserted = await args.db
    .from("clients")
    .insert({
      owner_id: args.ownerUserId,
      tenant_id: args.tenantId,
      type: "individual",
      name: CLIENT_NAME,
      slug: CLIENT_SLUG,
      tags: ["immigration", "demo", "workspace-v2"],
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data?.id) {
    throw new Error(inserted.error?.message || "Failed to create the immigration demo client");
  }

  return String(inserted.data.id);
}

function buildPortalDescriptor(args: {
  tenantId: string;
}) {
  return buildImmigrationWorkspacePublishedDescriptor({
    publishedAt: new Date().toISOString(),
    claimEmail: "chinedu.okafor@example.com",
    portalName: ENGAGEMENT_NAME,
    clientName: CLIENT_NAME,
    ownerName: "Immigration Workspace Demo Team",
    template: {
      tenantId: args.tenantId,
      templateId: null,
      versionId: null,
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Immigration Workspace",
      summary: "Matter-native immigration portal demo",
      version: 1,
      draft: STARTUP_PORTFOLIO_TEMPLATE,
      productConfig: null,
    },
  });
}

async function ensureEngagement(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
  ownerUserId: string;
  clientId: string;
}) {
  const descriptor = buildPortalDescriptor({
    tenantId: args.tenantId,
  });
  const shareToken = crypto.randomUUID();
  const existing = await args.db
    .from("engagements")
    .select("id, slug, share_token")
    .eq("tenant_id", args.tenantId)
    .eq("slug", ENGAGEMENT_SLUG)
    .maybeSingle();

  if (existing.error) {
    throw new Error(existing.error.message || "Failed to look up the immigration demo engagement");
  }

  if (existing.data?.id) {
    const update = await args.db
      .from("engagements")
      .update({
        owner_id: args.ownerUserId,
        client_id: args.clientId,
        name: ENGAGEMENT_NAME,
        phase: "intake",
        currency: "CAD",
        theme: "light",
        room_schema: [],
        source: "immigration_workspace_demo_seed",
        share_token: readString(existing.data.share_token) ?? shareToken,
        portal_template_id: null,
        portal_template_version_id: null,
        ...buildFounderPortalStateUpdateColumns({
          portalState: descriptor,
          portalName: ENGAGEMENT_NAME,
        }),
      })
      .eq("id", existing.data.id)
      .select("id, slug, share_token")
      .single();

    if (update.error || !update.data?.id) {
      throw new Error(update.error?.message || "Failed to update the immigration demo engagement");
    }

    return {
      id: String(update.data.id),
      slug: String(update.data.slug),
      shareToken: String(update.data.share_token),
    };
  }

  const insert = await args.db
    .from("engagements")
    .insert({
      owner_id: args.ownerUserId,
      client_id: args.clientId,
      tenant_id: args.tenantId,
      slug: ENGAGEMENT_SLUG,
      name: ENGAGEMENT_NAME,
      phase: "intake",
      currency: "CAD",
      theme: "light",
      room_schema: [],
      share_token: shareToken,
      version: 1,
      source: "immigration_workspace_demo_seed",
      portal_template_id: null,
      portal_template_version_id: null,
      ...buildFounderPortalStateInsertColumns(descriptor),
    })
    .select("id, slug, share_token")
    .single();

  if (insert.error || !insert.data?.id) {
    throw new Error(insert.error?.message || "Failed to create the immigration demo engagement");
  }

  return {
    id: String(insert.data.id),
    slug: String(insert.data.slug),
    shareToken: String(insert.data.share_token),
  };
}

async function resetDemoMatter(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  portalId: string;
}) {
  const { error } = await args.db
    .from("immigration_matters")
    .delete()
    .eq("portal_id", args.portalId);

  if (error) {
    throw new Error(error.message || "Failed to reset the immigration demo matter");
  }
}

async function repairDemoPeople(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
  matterId: string;
}) {
  const peopleResult = await args.db
    .from("immigration_people")
    .select("id, role_key, display_name, relationship_label, is_primary_contact, metadata, citizenship, residence_country, date_of_birth, email, accompanying")
    .eq("matter_id", args.matterId)
    .order("is_primary_contact", { ascending: false })
    .order("display_name", { ascending: true });

  if (peopleResult.error) {
    throw new Error(peopleResult.error.message || "Failed to inspect immigration demo people");
  }

  const people = (peopleResult.data ?? []) as Array<{
    id: string;
    role_key?: string | null;
    display_name?: string | null;
    relationship_label?: string | null;
    is_primary_contact?: boolean | null;
    metadata?: Record<string, unknown> | null;
    citizenship?: string | null;
    residence_country?: string | null;
    date_of_birth?: string | null;
    email?: string | null;
    accompanying?: boolean | null;
  }>;

  const principal = people.find((person) => person.role_key === "principal_applicant" || person.is_primary_contact) ?? null;
  const spouse = people.find((person) => person.role_key === "spouse") ?? null;
  const child = people.find((person) => person.role_key === "child") ?? null;
  const dependent = people.find((person) => person.role_key === "dependent") ?? null;

  if (principal?.id) {
    const update = await args.db
      .from("immigration_people")
      .update({
        display_name: CLIENT_NAME,
        relationship_label: principal.relationship_label ?? "Principal applicant",
        citizenship: "Nigeria",
        residence_country: "Nigeria",
        date_of_birth: DEMO_PRINCIPAL_DATE_OF_BIRTH,
        email: "chinedu.okafor@example.com",
        metadata: {
          ...(principal.metadata ?? {}),
          canonicalSeed: {
            ...(((principal.metadata as Record<string, unknown> | null)?.canonicalSeed as Record<string, unknown> | null) ?? {}),
            ...DEMO_CANONICAL_SEED.principal,
          },
        },
      })
      .eq("id", principal.id);

    if (update.error) {
      throw new Error(update.error.message || "Failed to repair the immigration demo principal applicant");
    }
  }

  if (spouse?.id) {
    const update = await args.db
      .from("immigration_people")
      .update({
        display_name: SPOUSE_NAME,
        relationship_label: spouse.relationship_label ?? "Spouse or partner",
        citizenship: "Nigeria",
        residence_country: "Nigeria",
        date_of_birth: DEMO_SPOUSE_DATE_OF_BIRTH,
        metadata: {
          ...(spouse.metadata ?? {}),
          canonicalSeed: {
            ...(((spouse.metadata as Record<string, unknown> | null)?.canonicalSeed as Record<string, unknown> | null) ?? {}),
            ...DEMO_CANONICAL_SEED.spouse,
          },
        },
      })
      .eq("id", spouse.id);

    if (update.error) {
      throw new Error(update.error.message || "Failed to repair the immigration demo spouse");
    }
  }

  const ensureFamilyMember = async (input: {
    existingId?: string | null;
    roleKey: "child" | "dependent";
    displayName: string;
    relationshipLabel: string;
    dateOfBirth: string;
    accompanying: boolean;
    metadataSeed: Record<string, unknown>;
  }) => {
    if (input.existingId) {
      const existingPerson = people.find((person) => person.id === input.existingId) ?? null;
      const update = await args.db
        .from("immigration_people")
        .update({
          display_name: input.displayName,
          relationship_label: existingPerson?.relationship_label ?? input.relationshipLabel,
          citizenship: "Nigeria",
          residence_country: "Nigeria",
          date_of_birth: input.dateOfBirth,
          accompanying: input.accompanying,
          metadata: {
            ...(existingPerson?.metadata ?? {}),
            canonicalSeed: {
              ...(((existingPerson?.metadata as Record<string, unknown> | null)?.canonicalSeed as Record<string, unknown> | null) ?? {}),
              ...input.metadataSeed,
            },
          },
        })
        .eq("id", input.existingId);

      if (update.error) {
        throw new Error(update.error.message || `Failed to repair demo ${input.roleKey}`);
      }

      return input.existingId;
    }

    const insert = await args.db
      .from("immigration_people")
      .insert({
        tenant_id: args.tenantId,
        matter_id: args.matterId,
        role_key: input.roleKey,
        display_name: input.displayName,
        relationship_label: input.relationshipLabel,
        citizenship: "Nigeria",
        residence_country: "Nigeria",
        date_of_birth: input.dateOfBirth,
        accompanying: input.accompanying,
        is_primary_contact: false,
        metadata: {
          canonicalSeed: input.metadataSeed,
        },
      })
      .select("id")
      .single();

    if (insert.error || !insert.data?.id) {
      throw new Error(insert.error?.message || `Failed to create demo ${input.roleKey}`);
    }

    const membershipInsert = await args.db
      .from("immigration_family_memberships")
      .insert({
        tenant_id: args.tenantId,
        matter_id: args.matterId,
        person_id: insert.data.id,
        case_role_key: input.roleKey,
      });

    if (membershipInsert.error) {
      throw new Error(membershipInsert.error.message || `Failed to link demo ${input.roleKey} to the matter`);
    }

    return String(insert.data.id);
  };

  const childId = await ensureFamilyMember({
    existingId: child?.id,
    roleKey: "child",
    displayName: CHILD_NAME,
    relationshipLabel: child?.relationship_label ?? "Dependent child",
    dateOfBirth: DEMO_CHILD_DATE_OF_BIRTH,
    accompanying: true,
    metadataSeed: DEMO_CANONICAL_SEED.child,
  });

  const dependentId = await ensureFamilyMember({
    existingId: dependent?.id,
    roleKey: "dependent",
    displayName: DEPENDENT_NAME,
    relationshipLabel: dependent?.relationship_label ?? "Dependent",
    dateOfBirth: DEMO_DEPENDENT_DATE_OF_BIRTH,
    accompanying: true,
    metadataSeed: DEMO_CANONICAL_SEED.dependent,
  });

  const { data: matterRow, error: matterError } = await args.db
    .from("immigration_matters")
    .select("metadata")
    .eq("id", args.matterId)
    .maybeSingle();

  if (matterError) {
    throw new Error(matterError.message || "Failed to inspect the immigration demo matter metadata");
  }

  const matterUpdate = await args.db
    .from("immigration_matters")
    .update({
      metadata: {
        ...(((matterRow?.metadata as Record<string, unknown> | null) ?? {})),
        canonicalSeed: {
          ...((((matterRow?.metadata as Record<string, unknown> | null)?.canonicalSeed as Record<string, unknown> | null) ?? {})),
          applicationFeePaid: DEMO_CANONICAL_SEED.principal.applicationFeePaid,
        },
      },
    })
    .eq("id", args.matterId);

  if (matterUpdate.error) {
    throw new Error(matterUpdate.error.message || "Failed to repair the immigration demo matter metadata");
  }

  if (!principal?.id || !spouse?.id) {
    throw new Error("The demo matter must include principal and spouse records before canonical answers can be repaired.");
  }

  await saveImmigrationConsultantCanonicalAnswers({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: principal.id,
    actorLabel: "Immigration Workspace Demo Seed",
    writes: [
      { canonicalPath: "client.full_name", value: CLIENT_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.family_name", value: PRINCIPAL_FAMILY_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.given_names", value: PRINCIPAL_GIVEN_NAMES, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.dob", value: DEMO_PRINCIPAL_DATE_OF_BIRTH, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.uci", value: DEMO_CANONICAL_SEED.principal.uci, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.sex", value: DEMO_CANONICAL_SEED.principal.sex.toLowerCase(), sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.country_of_birth", value: "Nigeria", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.city_of_birth", value: DEMO_CANONICAL_SEED.principal.cityOfBirth, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.country_of_citizenship", value: DEMO_CANONICAL_SEED.principal.countryOfCitizenship, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.passport_number", value: DEMO_CANONICAL_SEED.principal.passportNumber, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.passport_expiry", value: DEMO_CANONICAL_SEED.principal.passportExpiry, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.phone_primary", value: DEMO_CANONICAL_SEED.principal.phonePrimary, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.current_address", value: DEMO_CANONICAL_SEED.principal.currentAddress, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.marital_status", value: DEMO_CANONICAL_SEED.principal.maritalStatus.toLowerCase(), sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.email", value: "chinedu.okafor@example.com", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.preferred_correspondence_language", value: DEMO_CANONICAL_SEED.principal.preferredCorrespondenceLanguage.toLowerCase(), sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.current_occupation", value: DEMO_CANONICAL_SEED.principal.currentOccupation, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.family_size", value: DEMO_CANONICAL_SEED.principal.familySize, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.children_count", value: "2", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.account_balance_cad", value: DEMO_CANONICAL_SEED.principal.accountBalanceCad, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.proof_of_funds_amount_cad", value: DEMO_CANONICAL_SEED.principal.proofOfFundsAmountCad, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.current_residence_status_history", value: DEMO_CANONICAL_SEED.principal.currentResidenceStatusHistory, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.national_identity_document_details", value: DEMO_CANONICAL_SEED.principal.nationalIdentityDocumentDetails, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.travel_history_10y", value: DEMO_CANONICAL_SEED.principal.travelHistory10y, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "client.application_fee_paid", value: DEMO_CANONICAL_SEED.principal.applicationFeePaid, sourceLabel: "Immigration Workspace demo seed" },
      {
        canonicalPath: "client.children",
        value: [
          {
            accompanying: "yes",
            relationship: "Child",
            family_name: CHILD_FAMILY_NAME,
            given_names: CHILD_GIVEN_NAMES,
            dob: DEMO_CHILD_DATE_OF_BIRTH,
            country_of_birth: DEMO_CANONICAL_SEED.child.countryOfBirth,
            current_address: DEMO_CANONICAL_SEED.child.currentAddress,
            marital_status: DEMO_CANONICAL_SEED.child.maritalStatus.toLowerCase(),
            current_occupation: DEMO_CANONICAL_SEED.child.currentOccupation,
          },
          {
            accompanying: "yes",
            relationship: "Dependent",
            family_name: DEPENDENT_FAMILY_NAME,
            given_names: DEPENDENT_GIVEN_NAMES,
            dob: DEMO_DEPENDENT_DATE_OF_BIRTH,
            country_of_birth: DEMO_CANONICAL_SEED.dependent.countryOfBirth,
            current_address: DEMO_CANONICAL_SEED.dependent.currentAddress,
            marital_status: DEMO_CANONICAL_SEED.dependent.maritalStatus.toLowerCase(),
            current_occupation: DEMO_CANONICAL_SEED.dependent.currentOccupation,
          },
        ],
        sourceLabel: "Immigration Workspace demo seed",
      },
    ],
  });

  await saveImmigrationConsultantCanonicalAnswers({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: spouse.id,
    actorLabel: "Immigration Workspace Demo Seed",
    writes: [
      { canonicalPath: "spouse.full_name", value: SPOUSE_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.family_name", value: SPOUSE_FAMILY_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.given_names", value: SPOUSE_GIVEN_NAMES, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.dob", value: DEMO_SPOUSE_DATE_OF_BIRTH, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.country_of_birth", value: "Nigeria", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.country_of_citizenship", value: DEMO_CANONICAL_SEED.spouse.countryOfCitizenship, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.passport_number", value: DEMO_CANONICAL_SEED.spouse.passportNumber, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.current_address", value: DEMO_CANONICAL_SEED.spouse.currentAddress, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.marital_status", value: DEMO_CANONICAL_SEED.spouse.maritalStatus.toLowerCase(), sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.current_occupation", value: DEMO_CANONICAL_SEED.spouse.currentOccupation, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.travel_history_10y", value: DEMO_CANONICAL_SEED.spouse.travelHistory10y, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "spouse.accompanying", value: "yes", sourceLabel: "Immigration Workspace demo seed" },
    ],
  });

  await saveImmigrationConsultantCanonicalAnswers({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: childId,
    actorLabel: "Immigration Workspace Demo Seed",
    writes: [
      { canonicalPath: "child.full_name", value: CHILD_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.family_name", value: CHILD_FAMILY_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.given_names", value: CHILD_GIVEN_NAMES, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.dob", value: DEMO_CHILD_DATE_OF_BIRTH, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.country_of_birth", value: "Nigeria", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.relationship", value: "Child", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.current_occupation", value: DEMO_CANONICAL_SEED.child.currentOccupation, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.accompanying", value: "yes", sourceLabel: "Immigration Workspace demo seed" },
    ],
  });

  await saveImmigrationConsultantCanonicalAnswers({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
    matterId: args.matterId,
    personId: dependentId,
    actorLabel: "Immigration Workspace Demo Seed",
    writes: [
      { canonicalPath: "child.full_name", value: DEPENDENT_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.family_name", value: DEPENDENT_FAMILY_NAME, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.given_names", value: DEPENDENT_GIVEN_NAMES, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.dob", value: DEMO_DEPENDENT_DATE_OF_BIRTH, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.country_of_birth", value: "Nigeria", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.relationship", value: "Dependent", sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.current_occupation", value: DEMO_CANONICAL_SEED.dependent.currentOccupation, sourceLabel: "Immigration Workspace demo seed" },
      { canonicalPath: "child.accompanying", value: "yes", sourceLabel: "Immigration Workspace demo seed" },
    ],
  });

  await saveImmigrationConsultantCanonicalAnswers({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
    matterId: args.matterId,
    actorLabel: "Immigration Workspace Demo Seed",
    writes: [
      { canonicalPath: "matter.ircc_extension_acknowledged", value: "yes", sourceLabel: "Immigration Workspace demo seed" },
    ],
  });
}

async function main() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured. Source .env.local before running this seed.");
  }

  const ownerUserId = await resolveSeedUserId({
    db,
    overrideUserId: resolveSeedUserIdOverride(),
  });
  if (!ownerUserId) {
    throw new Error("Could not determine an owner user id for the immigration demo seed. Pass --owner-user-id or set IMMIGRATION_DEMO_OWNER_USER_ID.");
  }

  const tenant = await ensureTenant({ db, ownerUserId });
  const clientId = await ensureClient({
    db,
    tenantId: tenant.id,
    ownerUserId,
  });
  const engagement = await ensureEngagement({
    db,
    tenantId: tenant.id,
    ownerUserId,
    clientId,
  });

  let snapshot = await loadImmigrationWorkspacePublicSnapshot({
    db,
    portalId: engagement.id,
  });

  const looksPartiallySeeded = snapshot
    && snapshot.workspace.people.length === 0
    && snapshot.workspace.requests.length === 0
    && snapshot.workspace.documents.length === 0;

  if (looksPartiallySeeded) {
    await resetDemoMatter({
      db,
      portalId: engagement.id,
    });
    snapshot = await loadImmigrationWorkspacePublicSnapshot({
      db,
      portalId: engagement.id,
    });
  }

  if (!snapshot) {
    throw new Error("The immigration workspace snapshot could not be generated after seeding");
  }

  await repairDemoPeople({
    db,
    tenantId: tenant.id,
    matterId: snapshot.workspace.matter.id,
  });

  snapshot = await loadImmigrationWorkspacePublicSnapshot({
    db,
    portalId: engagement.id,
  });

  if (!snapshot) {
    throw new Error("The immigration workspace snapshot could not be reloaded after repairing demo people");
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const publicUrl = `${baseUrl}/i/portal/${engagement.slug}?token=${engagement.shareToken}`;
  const previewUrl = `${baseUrl}/dashboard/portal-preview/${engagement.id}?mode=client`;
  const operatorUrl = `${baseUrl}/dashboard/portal-preview/${engagement.id}?mode=operator`;

  console.log(JSON.stringify({
    tenantId: tenant.id,
    engagementId: engagement.id,
    slug: engagement.slug,
    shareToken: engagement.shareToken,
    publicUrl,
    previewUrl,
    operatorUrl,
    matterId: snapshot.workspace.matter.id,
    currentStage: snapshot.workspace.matter.currentStage,
    people: snapshot.workspace.people.map((person) => person.displayName),
    openRequests: snapshot.workspace.requests.filter((request) => request.status !== "done").length,
    trackedDocuments: snapshot.workspace.documents.length,
  }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
