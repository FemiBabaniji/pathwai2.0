import type {
  AcceleratorTerminologyProfileKey,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";

export type AcceleratorTerminologyRoleKey =
  | "founder"
  | "founders"
  | "startup"
  | "startups"
  | "mentor"
  | "mentors";

export type AcceleratorTerminologyPhraseKey =
  | "directory_title"
  | "founder_profile"
  | "founder_profiles"
  | "founder_networking_portal"
  | "founder_update"
  | "mentor_matching"
  | "portfolio"
  | "operator_support"
  | "founder_ops";

export type AcceleratorTerminologyProfile = {
  key: AcceleratorTerminologyProfileKey;
  name: string;
  roles: Readonly<Record<AcceleratorTerminologyRoleKey, string>>;
};

type AcceleratorTerminologyProfileDefinition = {
  key: AcceleratorTerminologyProfileKey;
  name: string;
  extends?: AcceleratorTerminologyProfileKey;
  roles?: Partial<Record<AcceleratorTerminologyRoleKey, string>>;
};

const ACCELERATOR_TERMINOLOGY_ROLE_KEYS = [
  "founder",
  "founders",
  "startup",
  "startups",
  "mentor",
  "mentors",
] as const satisfies readonly AcceleratorTerminologyRoleKey[];

const DEFAULT_TERMINOLOGY_ROLES = {
  founder: "Founder",
  founders: "Founders",
  startup: "Startup",
  startups: "Startups",
  mentor: "Mentor",
  mentors: "Mentors",
} as const satisfies AcceleratorTerminologyProfile["roles"];

const IMMIGRATION_WORKSPACE_BRACKETED_ROLE_OVERRIDES = {
  founder: "Founder [Client]",
  founders: "Founders [Clients]",
  startup: "Startup [Matter]",
  startups: "Startups [Matters]",
  mentor: "Mentor [Counsel]",
  mentors: "Mentors [Counsel]",
} as const satisfies Partial<AcceleratorTerminologyProfile["roles"]>;

export const ACCELERATOR_TERMINOLOGY_PROFILE_DEFINITIONS = {
  default_founder_networking_v1: {
    key: "default_founder_networking_v1",
    name: "Default Founder Networking Terminology",
    roles: DEFAULT_TERMINOLOGY_ROLES,
  },
  immigration_workspace_bracketed_v1: {
    key: "immigration_workspace_bracketed_v1",
    name: "Immigration Workspace Bracketed Terminology",
    extends: "default_founder_networking_v1",
    roles: IMMIGRATION_WORKSPACE_BRACKETED_ROLE_OVERRIDES,
  },
} as const satisfies Record<AcceleratorTerminologyProfileKey, AcceleratorTerminologyProfileDefinition>;

function hasCompleteRoleRecord(
  roles: Partial<Record<AcceleratorTerminologyRoleKey, string>>,
): roles is Record<AcceleratorTerminologyRoleKey, string> {
  return ACCELERATOR_TERMINOLOGY_ROLE_KEYS.every((role) => typeof roles[role] === "string");
}

function resolveAcceleratorTerminologyProfileDefinition(
  key: AcceleratorTerminologyProfileKey,
  lineage: readonly AcceleratorTerminologyProfileKey[] = [],
): AcceleratorTerminologyProfile {
  if (lineage.includes(key)) {
    throw new Error(`Accelerator terminology profile inheritance cycle detected: ${[...lineage, key].join(" -> ")}`);
  }

  const definition: AcceleratorTerminologyProfileDefinition = ACCELERATOR_TERMINOLOGY_PROFILE_DEFINITIONS[key];
  const baseProfile = definition.extends
    ? resolveAcceleratorTerminologyProfileDefinition(definition.extends, [...lineage, key])
    : null;
  const mergedRoles = {
    ...(baseProfile?.roles ?? {}),
    ...(definition.roles ?? {}),
  } as Partial<Record<AcceleratorTerminologyRoleKey, string>>;

  if (!hasCompleteRoleRecord(mergedRoles)) {
    throw new Error(`Accelerator terminology profile definition is incomplete: ${key}`);
  }

  return {
    key: definition.key,
    name: definition.name,
    roles: mergedRoles,
  } satisfies AcceleratorTerminologyProfile;
}

export const ACCELERATOR_TERMINOLOGY_PROFILES = Object.fromEntries(
  (Object.keys(ACCELERATOR_TERMINOLOGY_PROFILE_DEFINITIONS) as AcceleratorTerminologyProfileKey[]).map((key) => [
    key,
    resolveAcceleratorTerminologyProfileDefinition(key),
  ]),
) as Record<AcceleratorTerminologyProfileKey, AcceleratorTerminologyProfile>;

const DEFAULT_TERMINOLOGY_PROFILE = ACCELERATOR_TERMINOLOGY_PROFILES.default_founder_networking_v1;

function lowercaseRole(value: string) {
  return value.replace(/[A-Z]+[a-z]*/g, (word) => word.toLowerCase());
}

function caseAwareRole(value: string, role: string) {
  return /^[A-Z0-9\s[\]]+$/.test(value)
    ? role.toUpperCase()
    : /^[A-Z]/.test(value)
      ? role
      : lowercaseRole(role);
}

export function getAcceleratorTerminologyProfile(
  key: AcceleratorTerminologyProfileKey | string | null | undefined,
) {
  if (!key) return null;
  return ACCELERATOR_TERMINOLOGY_PROFILES[key as AcceleratorTerminologyProfileKey] ?? null;
}

export function resolveAcceleratorTerminologyProfileFromConfig(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "terminologyProfileKey"> | null | undefined,
) {
  if (!config) {
    return DEFAULT_TERMINOLOGY_PROFILE;
  }

  return getAcceleratorTerminologyProfile(config.terminologyProfileKey) ?? DEFAULT_TERMINOLOGY_PROFILE;
}

export function getAcceleratorTerminologyRole(args: {
  profile: AcceleratorTerminologyProfile;
  role: AcceleratorTerminologyRoleKey;
  lowercase?: boolean;
}) {
  const value = args.profile.roles[args.role];
  return args.lowercase ? lowercaseRole(value) : value;
}

export function getAcceleratorTerminologyPhrase(args: {
  profile: AcceleratorTerminologyProfile;
  phrase: AcceleratorTerminologyPhraseKey;
  lowercase?: boolean;
}) {
  const founder = getAcceleratorTerminologyRole({
    profile: args.profile,
    role: "founder",
    lowercase: args.lowercase,
  });
  const founders = getAcceleratorTerminologyRole({
    profile: args.profile,
    role: "founders",
    lowercase: args.lowercase,
  });
  const mentor = getAcceleratorTerminologyRole({
    profile: args.profile,
    role: "mentor",
    lowercase: args.lowercase,
  });

  const phrase = args.phrase === "directory_title"
    ? `${founder} Directory`
    : args.phrase === "founder_profile"
      ? `${founder} profile`
      : args.phrase === "founder_profiles"
        ? `${founders} profiles`
        : args.phrase === "founder_networking_portal"
          ? `${founder} networking portal`
          : args.phrase === "founder_update"
            ? `${founder} update`
            : args.phrase === "mentor_matching"
              ? `${mentor} matching`
              : args.phrase === "portfolio"
                ? `${founder} networking portfolio`
                : args.phrase === "operator_support"
                  ? "operator support"
                  : `${founder} ops`;

  return args.lowercase ? lowercaseRole(phrase) : phrase;
}

export function applyAcceleratorTerminologyText(args: {
  profile: AcceleratorTerminologyProfile;
  text: string;
}) {
  if (args.profile.key === "default_founder_networking_v1") {
    return args.text;
  }

  const replacements: ReadonlyArray<readonly [pattern: RegExp, role: AcceleratorTerminologyRoleKey]> = [
    [/\bfounders\b/gi, "founders"],
    [/\bstartups\b/gi, "startups"],
    [/\bmentors\b/gi, "mentors"],
    [/\bfounder\b/gi, "founder"],
    [/\bstartup\b/gi, "startup"],
    [/\bmentor\b/gi, "mentor"],
  ];

  return replacements.reduce((text, [pattern, role]) => (
    text.replace(pattern, (match) => caseAwareRole(match, args.profile.roles[role]))
  ), args.text);
}

export function applyAcceleratorTerminologyRecord<
  Key extends string,
>(args: {
  profile: AcceleratorTerminologyProfile;
  copy: Readonly<Record<Key, string>>;
}) {
  const entries = Object.keys(args.copy).map((key) => {
    const typedKey = key as Key;
    return [
      typedKey,
      applyAcceleratorTerminologyText({
        profile: args.profile,
        text: args.copy[typedKey],
      }),
    ] as const;
  });

  return Object.fromEntries(entries) as Readonly<Record<Key, string>>;
}
