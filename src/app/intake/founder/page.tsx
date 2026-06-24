"use client";

import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_ACCELERATOR_FOUNDER_INTAKE_BRAND_NAME,
  DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG,
} from "@/lib/accelerator/defaults";
import {
  APPAREL_SIZE_OPTIONS,
  FOUNDER_INTAKE_REQUIRED_KEYS,
  FOUNDER_SUPPORT_AREA_OPTIONS,
  REVENUE_STATUS_OPTIONS,
  STARTUP_STAGE_OPTIONS,
  type FounderIntakeRequiredKey,
} from "@/lib/accelerator/intake/mapping";
import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
} from "@/lib/accelerator/productization/terminology-profiles";
import type {
  AcceleratorIntakePageCopy,
  AcceleratorTerminologyProfileKey,
} from "@/lib/accelerator/productization/schema";
import {
  isLowSignalFounderIntakeText,
  isLowSignalFounderIntakeValue,
  isMeaningfulFounderIntakeValue,
} from "@/lib/accelerator/intake/quality";
import { resolveFounderIntakeSuccessHref } from "@/lib/accelerator/intake/navigation";
import { FOUNDER_OPEN_TO_OPTIONS } from "@/lib/accelerator/open-to";

type FormState = Record<string, unknown>;
type FounderPortalReadyPayload = {
  headline?: string | null;
  message?: string | null;
  note?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
};
type FounderIntakeResponse = {
  error?: string;
  code?: string;
  missing?: string[];
  lowSignal?: string[];
  portalSlug?: string;
  portalToken?: string | null;
  portalUrl?: string;
  portalReady?: FounderPortalReadyPayload | null;
};

type StepId = "founder" | "startup" | "goals" | "support" | "peer" | "logistics";

const STEPS: Array<{ id: StepId; label: string; heading: string; blurb: string }> = [
  {
    id: "founder",
    label: "Founder",
    heading: "Founder and personal context",
    blurb: "The basics your program needs for communications, cohort context, and your founder snapshot.",
  },
  {
    id: "startup",
    label: "Startup",
    heading: "Startup and venture profile",
    blurb: "The company story, positioning, and operating context that should shape the portfolio.",
  },
  {
    id: "goals",
    label: "Goals",
    heading: "Program goals and milestones",
    blurb: "What success looks like by October and what progress should look like along the way.",
  },
  {
    id: "support",
    label: "Support",
    heading: "Support needs and roadblocks",
    blurb: "Where the program should focus mentorship, resources, and hands-on support right now.",
  },
  {
    id: "peer",
    label: "Peer fit",
    heading: "Peer support and founder growth",
    blurb: "What you can offer to the network, what kind of collaborators you need, and how you like to work.",
  },
  {
    id: "logistics",
    label: "Logistics",
    heading: "Expectations and logistics",
    blurb: "Program expectations, availability, accessibility, and the remaining operating details.",
  },
];

const REQUIRED_BY_STEP: Record<StepId, FounderIntakeRequiredKey[]> = {
  founder: [
    "firstName",
    "lastName",
    "email",
    "contactPhoneNumber",
    "mailingAddress",
    "cohortAcceptedInto",
    "uoftStudentNumberAndAffiliation",
    "founderBio",
    "founderStrengths",
    "founderGrowthAreas",
  ],
  startup: [
    "startupName",
    "industryAffiliation",
    "incorporated",
    "startupMailingAddress",
    "companyVisionMission",
    "companyBioElevatorPitch",
    "businessModel",
    "externalFunding",
    "startupStage",
    "revenueStatus",
  ],
  goals: [
    "topGoals",
    "milestones",
    "challenges",
  ],
  support: [
    "supportRanking",
    "biggestHurdle",
    "supportQuestions",
    "technicalSupportNeeded",
    "mentorExpertiseNeeded",
    "learningPreference",
    "resourceGaps",
    "legalCounselStatus",
    "legalSupportType",
  ],
  peer: [
    "expertiseAreas",
    "peerAdviceTopics",
    "giveHelpStyle",
    "openToSelections",
    "founderQualitiesSought",
    "founderQualitiesDetails",
    "workingStyle",
    "personalDevelopmentGoals",
    "wellbeingSupport",
    "feedbackApproach",
  ],
  logistics: [
    "successfulProgramExperience",
    "programExpectations",
    "priorAcceleratorPrograms",
    "hoursPerWeek",
    "absences",
    "virtualDays",
    "virtualTimes",
    "virtualAccessibility",
    "inPersonDays",
    "inPersonTimes",
    "inPersonAccessibility",
    "currentTools",
    "shirtSize",
    "crewneckSize",
    "dietaryRestrictions",
  ],
};

const YES_NO_MAYBE_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "maybe", label: "Maybe / unsure" },
  { value: "no", label: "No" },
];

const YES_NO_PROGRESS_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "in_progress", label: "In progress" },
  { value: "no", label: "No" },
];

const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const BFN_INTAKE_THEME = {
  background: "#FBFBFA",
  surface: "#FFFFFF",
  surfaceAlt: "#F6F5F2",
  surfaceHover: "#F1F0EC",
  ink: "#1B1B18",
  text: "#1B1B18",
  textMuted: "#46443E",
  textSoft: "#87857C",
  line: "rgba(27, 27, 24, 0.08)",
  lineStrong: "rgba(27, 27, 24, 0.14)",
  accent: "#2F5DD7",
  accentSoft: "#ECF0FB",
  accentDark: "#1F2533",
  accentDarkSoft: "#EFF2F7",
  ok: "#1F7A4D",
  okSoft: "#E5F1EA",
  warn: "#B07300",
  warnSoft: "#FBF3DF",
  magic: "#5B3FCC",
  magicSoft: "#F0EDFB",
} as const;

const BFN_INTAKE_SANS = "\"Inter\", -apple-system, system-ui, sans-serif";
const BFN_INTAKE_SERIF = "\"Source Serif 4\", Georgia, serif";
const BFN_INTAKE_MONO_FAMILY = "\"JetBrains Mono\", monospace";

const BFN_INTAKE_FONT: CSSProperties = {
  fontFamily: BFN_INTAKE_SANS,
  fontFeatureSettings: "\"cv11\", \"ss01\", \"ss03\"",
};

const BFN_INTAKE_MONO: CSSProperties = {
  fontFamily: BFN_INTAKE_MONO_FAMILY,
};

const BFN_INTAKE_SERIF_STYLE: CSSProperties = {
  fontFamily: BFN_INTAKE_SERIF,
};

const IntakeTerminologyContext = createContext<(value: string) => string>((value) => value);

function buildSurfaceCardStyle(padding: CSSProperties["padding"] = 24): CSSProperties {
  return {
    borderRadius: 10,
    border: `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
    background: BFN_INTAKE_THEME.surface,
    padding,
    boxShadow: "0 1px 2px rgba(27,27,24,0.02), 0 8px 32px rgba(27,27,24,0.04)",
  };
}

function buildPrimaryButtonStyle(disabled = false): CSSProperties {
  return {
    ...BFN_INTAKE_FONT,
    height: 40,
    borderRadius: 6,
    border: `0.5px solid ${BFN_INTAKE_THEME.ink}`,
    background: BFN_INTAKE_THEME.ink,
    color: "#FFFFFF",
    padding: "0 16px",
    fontSize: 13.5,
    fontWeight: 500,
    cursor: disabled ? "progress" : "pointer",
    opacity: disabled ? 0.75 : 1,
  };
}

function buildSecondaryButtonStyle(): CSSProperties {
  return {
    ...BFN_INTAKE_FONT,
    height: 40,
    borderRadius: 6,
    border: `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
    background: BFN_INTAKE_THEME.surface,
    color: BFN_INTAKE_THEME.textMuted,
    padding: "0 16px",
    fontSize: 13.5,
    fontWeight: 450,
    cursor: "pointer",
  };
}

export const DEFAULT_FOUNDER_INTAKE_TENANT_SLUG = DEFAULT_ACCELERATOR_FOUNDER_INTAKE_TENANT_SLUG;

type FounderIntakePageContentProps = {
  tenantSlug?: string;
  brandName?: string;
  productLabel?: string | null;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
  intakePageCopy?: AcceleratorIntakePageCopy | null;
  requiredFieldKeys?: readonly FounderIntakeRequiredKey[] | null;
};

function hasMeaningfulValue(value: unknown) {
  return isMeaningfulFounderIntakeValue(value);
}

function humanizeFieldKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\w/, (character) => character.toUpperCase());
}

function listFounderFieldIssues(keys: FounderIntakeRequiredKey[], form: FormState) {
  return keys.reduce<{ lowSignal: FounderIntakeRequiredKey[]; missing: FounderIntakeRequiredKey[] }>((accumulator, key) => {
    if (hasMeaningfulValue(form[key])) {
      return accumulator;
    }

    if (isLowSignalFounderIntakeValue(form[key])) {
      accumulator.lowSignal.push(key);
    } else {
      accumulator.missing.push(key);
    }

    return accumulator;
  }, { lowSignal: [], missing: [] });
}

function buildFounderFieldIssueMessage(args: {
  lowSignal: FounderIntakeRequiredKey[];
  missing: FounderIntakeRequiredKey[];
}) {
  if (args.lowSignal.length > 0 && args.missing.length > 0) {
    return `Please replace placeholder answers in ${args.lowSignal.map(humanizeFieldKey).join(", ")} and complete ${args.missing.map(humanizeFieldKey).join(", ")} before continuing.`;
  }

  if (args.lowSignal.length > 0) {
    return `Please add more real detail in ${args.lowSignal.map(humanizeFieldKey).join(", ")}. Placeholder answers like "idk" or "test" cannot be used to create a founder profile.`;
  }

  if (args.missing.length > 0) {
    return `Please complete the required fields: ${args.missing.map(humanizeFieldKey).join(", ")}.`;
  }

  return null;
}

function FieldShell({
  label,
  required = false,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  tone?: "profile" | "internal";
  children: ReactNode;
}) {
  const copyTransform = useContext(IntakeTerminologyContext);

  return (
    <label style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gap: 4 }}>
        <div style={{ ...BFN_INTAKE_FONT, fontSize: 14.5, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
          {copyTransform(label)}
          {required ? <span style={{ color: BFN_INTAKE_THEME.warn, marginLeft: 2 }}>*</span> : null}
        </div>
        {hint ? <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, lineHeight: 1.55, color: BFN_INTAKE_THEME.textSoft }}>{copyTransform(hint)}</div> : null}
      </div>
      {children}
      {error ? <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, lineHeight: 1.55, color: BFN_INTAKE_THEME.warn }}>{copyTransform(error)}</div> : null}
    </label>
  );
}

function textInputStyle(invalid = false) {
  return {
    ...BFN_INTAKE_FONT,
    width: "100%",
    minHeight: 36,
    borderRadius: 6,
    border: invalid ? `0.5px solid ${BFN_INTAKE_THEME.warn}` : `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
    background: BFN_INTAKE_THEME.background,
    padding: "0 12px",
    fontSize: 14,
    lineHeight: 1.6,
    color: BFN_INTAKE_THEME.text,
    outline: "none",
    boxShadow: invalid ? `0 0 0 3px rgba(176,115,0,0.10)` : "none",
  } as const;
}

function TextInput(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  type?: string;
  tone?: "profile" | "internal";
}) {
  const lowSignal = props.value.trim().length > 0 && isLowSignalFounderIntakeText(props.value);
  const error = lowSignal
    ? "Please replace placeholder text with a real answer. A specific sentence or short list is enough."
    : null;

  return (
    <FieldShell label={props.label} required={props.required} hint={props.hint} error={error} tone={props.tone}>
      <input
        type={props.type ?? "text"}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder={props.placeholder}
        style={textInputStyle(Boolean(error))}
        aria-invalid={Boolean(error)}
      />
    </FieldShell>
  );
}

function TextAreaInput(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  rows?: number;
  tone?: "profile" | "internal";
}) {
  const lowSignal = props.value.trim().length > 0 && isLowSignalFounderIntakeText(props.value);
  const error = lowSignal
    ? "Please replace placeholder text with a real answer. A specific sentence or short list is enough."
    : null;

  return (
    <FieldShell label={props.label} required={props.required} hint={props.hint} error={error} tone={props.tone}>
      <textarea
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder={props.placeholder}
        rows={props.rows ?? 5}
        style={{
          ...textInputStyle(Boolean(error)),
          resize: "vertical",
          minHeight: 80,
          padding: "10px 12px",
        }}
        aria-invalid={Boolean(error)}
      />
    </FieldShell>
  );
}

function SelectInput(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  options: Array<{ value: string; label: string }>;
  tone?: "profile" | "internal";
}) {
  return (
    <FieldShell label={props.label} required={props.required} hint={props.hint} tone={props.tone}>
      <select
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        style={textInputStyle()}
      >
        <option value="">Select one</option>
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

function RankedSupportPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <FieldShell
      label="Rank the top 5 areas where you need the most support right now"
      required
      hint="Click to add in priority order. Click again to remove. The first selected item is your highest priority."
      tone="profile"
    >
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {FOUNDER_SUPPORT_AREA_OPTIONS.map((option) => {
            const currentIndex = value.indexOf(option);
            const selected = currentIndex >= 0;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  if (selected) {
                    onChange(value.filter((entry) => entry !== option));
                    return;
                  }
                  if (value.length >= 5) return;
                  onChange([...value, option]);
                }}
                style={{
                  ...BFN_INTAKE_FONT,
                  borderRadius: 999,
                  border: selected ? `0.5px solid ${BFN_INTAKE_THEME.text}` : `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
                  background: selected ? BFN_INTAKE_THEME.text : BFN_INTAKE_THEME.surfaceAlt,
                  color: selected ? "#FFFFFF" : BFN_INTAKE_THEME.textMuted,
                  padding: "10px 14px",
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {selected ? `${currentIndex + 1}. ${option}` : option}
              </button>
            );
          })}
        </div>
        <div style={{ ...BFN_INTAKE_FONT, fontSize: 13, color: BFN_INTAKE_THEME.textSoft }}>
          Selected: {value.length}/5
        </div>
      </div>
    </FieldShell>
  );
}

function MultiSelectPillPicker({
  label,
  hint,
  value,
  onChange,
  options,
  required = false,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: readonly string[];
  required?: boolean;
}) {
  return (
    <FieldShell
      label={label}
      required={required}
      hint={hint}
      tone="profile"
    >
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {options.map((option) => {
            const selected = value.includes(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  if (selected) {
                    onChange(value.filter((entry) => entry !== option));
                    return;
                  }
                  onChange([...value, option]);
                }}
                style={{
                  ...BFN_INTAKE_FONT,
                  borderRadius: 999,
                  border: selected ? `0.5px solid ${BFN_INTAKE_THEME.text}` : `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
                  background: selected ? BFN_INTAKE_THEME.text : BFN_INTAKE_THEME.surfaceAlt,
                  color: selected ? "#FFFFFF" : BFN_INTAKE_THEME.textMuted,
                  padding: "10px 14px",
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {option}
              </button>
            );
          })}
        </div>
        <div style={{ ...BFN_INTAKE_FONT, fontSize: 13, color: BFN_INTAKE_THEME.textSoft }}>
          Selected: {value.length}
        </div>
      </div>
    </FieldShell>
  );
}

function StepPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const copyTransform = useContext(IntakeTerminologyContext);
  return (
    <section
      style={{
        display: "grid",
        gap: 14,
      }}
    >
      <div
        style={{
          ...BFN_INTAKE_SERIF_STYLE,
          fontSize: 17,
          fontWeight: 500,
          marginTop: 8,
          paddingBottom: 8,
          borderBottom: `0.5px solid ${BFN_INTAKE_THEME.line}`,
          color: BFN_INTAKE_THEME.text,
        }}
      >
        {copyTransform(title)}
      </div>
      {children}
    </section>
  );
}

function asString(form: FormState, key: string) {
  return typeof form[key] === "string" ? form[key] as string : "";
}

export default function FounderIntakePage() {
  return (
    <FounderIntakePageContent />
  );
}

export function FounderIntakePageContent({
  tenantSlug = DEFAULT_FOUNDER_INTAKE_TENANT_SLUG,
  brandName = DEFAULT_ACCELERATOR_FOUNDER_INTAKE_BRAND_NAME,
  productLabel = null,
  terminologyProfileKey = null,
  intakePageCopy = null,
  requiredFieldKeys = null,
}: FounderIntakePageContentProps) {
  const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
  const terminologyProfile = useMemo(
    () => getAcceleratorTerminologyProfile(terminologyProfileKey) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!,
    [terminologyProfileKey],
  );
  const copyTransform = useMemo(() => (
    (value: string) => applyAcceleratorTerminologyText({
      profile: terminologyProfile,
      text: value,
    })
  ), [terminologyProfile]);
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<FormState>(() => ({
    supportRanking: [],
    openToSelections: [],
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [portalReadyState, setPortalReadyState] = useState<{
    destination: string;
    payload: FounderPortalReadyPayload | null;
  } | null>(null);

  const requiredFieldSet = useMemo(
    () => new Set(requiredFieldKeys ?? FOUNDER_INTAKE_REQUIRED_KEYS),
    [requiredFieldKeys],
  );
  const steps = useMemo(
    () => STEPS.map((step) => ({
      ...step,
      label: copyTransform(step.label),
      heading: copyTransform(step.heading),
      blurb: intakePageCopy?.stepBlurbs[step.id] ?? copyTransform(step.blurb),
    })),
    [copyTransform, intakePageCopy],
  );
  const requiredByStep = useMemo(() => (
    Object.fromEntries(
      Object.entries(REQUIRED_BY_STEP).map(([stepId, keys]) => [
        stepId,
        keys.filter((key) => requiredFieldSet.has(key)),
      ]),
    ) as Record<StepId, FounderIntakeRequiredKey[]>
  ), [requiredFieldSet]);
  const currentStep = steps[stepIndex];
  const currentRequiredKeys = requiredByStep[currentStep.id];
  const stepValid = useMemo(
    () => currentRequiredKeys.every((key) => hasMeaningfulValue(form[key])),
    [currentRequiredKeys, form],
  );
  const allRequiredKeys = useMemo(() => (
    Object.values(requiredByStep)
      .flat()
      .filter((key, index, values) => values.indexOf(key) === index)
  ), [requiredByStep]);
  const completedRequiredCount = useMemo(
    () => allRequiredKeys.filter((key) => hasMeaningfulValue(form[key])).length,
    [allRequiredKeys, form],
  );
  const completedStepCount = useMemo(
    () => steps.filter((step) => requiredByStep[step.id].every((key) => hasMeaningfulValue(form[key]))).length,
    [form, requiredByStep, steps],
  );
  const currentStepCompletedCount = useMemo(
    () => currentRequiredKeys.filter((key) => hasMeaningfulValue(form[key])).length,
    [currentRequiredKeys, form],
  );
  const progressPercent = allRequiredKeys.length > 0
    ? Math.round((completedRequiredCount / allRequiredKeys.length) * 100)
    : 0;

  const setField = (key: string, value: unknown) => {
    if (error) {
      setError(null);
    }
    setForm((current) => ({ ...current, [key]: value }));
  };

  const rankedSupport = Array.isArray(form.supportRanking) ? form.supportRanking as string[] : [];
  const openToSelections = Array.isArray(form.openToSelections) ? form.openToSelections as string[] : [];
  const introLine = intakePageCopy?.introLine
    ?? copyTransform("This intake will turn into your founder networking portal, so the strongest answers are the ones you would be comfortable sharing with mentors, operators, and peers.");
  const questionnaireTitle = productLabel?.trim() || copyTransform("Founder intake");
  const networkLabel = brandName;

  useEffect(() => {
    if (!portalReadyState) return undefined;
    const timeoutId = window.setTimeout(() => {
      window.location.assign(portalReadyState.destination);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [portalReadyState]);

  const onSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/intake/founder", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          tenantSlug: normalizedTenantSlug,
          founderName: [asString(form, "firstName"), asString(form, "lastName")].filter(Boolean).join(" "),
          founderEmail: asString(form, "email"),
          companyWebsite: asString(form, "companyWebsite"),
        }),
      });

      const data = await response.json() as FounderIntakeResponse;
      if (!response.ok) {
        if (data.code === "low_signal_fields" && data.lowSignal?.length) {
          setError(
            copyTransform(`These answers need more real detail before a profile can be created: ${data.lowSignal.map(humanizeFieldKey).join(", ")}. Replace placeholders like "idk", "test", or profanity with a specific answer.`),
          );
          return;
        }
        setError(
          copyTransform(data.error
            ?? (data.missing?.length
              ? `Missing required fields: ${data.missing.map(humanizeFieldKey).join(", ")}`
              : "Unable to submit intake")),
        );
        return;
      }

      if (data.portalUrl) {
        const destination = resolveFounderIntakeSuccessHref({
          portalUrl: data.portalUrl,
          portalSlug: data.portalSlug ?? null,
          portalToken: data.portalToken ?? null,
          currentOrigin: window.location.origin,
        });
        if (destination) {
          setPortalReadyState({
            destination,
            payload: data.portalReady ?? null,
          });
          return;
        }
      }

      if (data.portalSlug) {
        const fallbackDestination = resolveFounderIntakeSuccessHref({
          portalSlug: data.portalSlug,
          portalToken: data.portalToken ?? null,
          currentOrigin: window.location.origin,
        });
        if (fallbackDestination) {
          setPortalReadyState({
            destination: fallbackDestination,
            payload: data.portalReady ?? null,
          });
          return;
        }
        return;
      }

      setError(copyTransform("Founder intake was received, but no portfolio link was returned."));
    } catch (submissionError) {
      console.error("[founder-intake] submit failed", submissionError);
      setError(copyTransform("Unable to submit right now. Please try again in a moment."));
    } finally {
      setSubmitting(false);
    }
  };

  if (portalReadyState) {
    const ctaHref = portalReadyState.destination;
    const ctaLabel = portalReadyState.payload?.ctaLabel ?? copyTransform("Open networking portal");
    const headline = portalReadyState.payload?.headline ?? copyTransform("Your founder networking portal is ready");
    const message = portalReadyState.payload?.message
      ?? copyTransform("Redirecting now. If this page does not move in a moment, use the link below to open the new portal directly.");

    return (
      <IntakeTerminologyContext.Provider value={copyTransform}>
        <main
          style={{
            ...BFN_INTAKE_FONT,
            minHeight: "100vh",
            background: BFN_INTAKE_THEME.background,
            color: BFN_INTAKE_THEME.text,
          }}
        >
        <div className="mx-auto w-full max-w-[620px] px-4 py-8 sm:px-6 lg:py-12">
          <section style={buildSurfaceCardStyle(0)}>
            <div className="px-5 py-8 sm:px-8">
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", fontWeight: 500, color: BFN_INTAKE_THEME.textSoft }}>
                {brandName}
              </div>
              <h1
                style={{
                  ...BFN_INTAKE_SERIF_STYLE,
                  margin: "10px 0 8px",
                  fontSize: 28,
                  lineHeight: 1.25,
                  fontWeight: 500,
                  letterSpacing: "-0.012em",
                  color: BFN_INTAKE_THEME.text,
                }}
              >
                {headline}
              </h1>
              <p style={{ ...BFN_INTAKE_FONT, margin: 0, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                {message}
              </p>
              {portalReadyState.payload?.note ? (
                <p style={{ ...BFN_INTAKE_FONT, margin: "14px 0 0", fontSize: 13, lineHeight: 1.55, color: BFN_INTAKE_THEME.textSoft }}>
                  {portalReadyState.payload.note}
                </p>
              ) : null}
              <div
                style={{
                  marginTop: 28,
                  paddingTop: 18,
                  borderTop: `0.5px solid ${BFN_INTAKE_THEME.line}`,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span style={{ ...BFN_INTAKE_FONT, fontSize: 11.5, color: BFN_INTAKE_THEME.textSoft }}>
                  Opening {networkLabel}
                </span>
                <a
                  href={ctaHref}
                  style={{
                    ...buildPrimaryButtonStyle(false),
                    display: "inline-flex",
                    width: "fit-content",
                    textDecoration: "none",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {ctaLabel}
                </a>
              </div>
            </div>
          </section>
        </div>
        </main>
      </IntakeTerminologyContext.Provider>
    );
  }

  return (
    <IntakeTerminologyContext.Provider value={copyTransform}>
      <main
        style={{
          ...BFN_INTAKE_FONT,
          minHeight: "100vh",
          background: BFN_INTAKE_THEME.background,
          color: BFN_INTAKE_THEME.text,
        }}
      >
      <div className="mx-auto w-full max-w-[760px] px-4 py-8 sm:px-6 lg:py-10">
        <section style={buildSurfaceCardStyle(0)}>
          <div className="px-5 py-8 sm:px-8">
            <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", fontWeight: 500, color: BFN_INTAKE_THEME.textSoft }}>
              {brandName}
            </div>
            <h1
              style={{
                ...BFN_INTAKE_SERIF_STYLE,
                margin: "10px 0 8px",
                fontSize: 28,
                lineHeight: 1.25,
                fontWeight: 500,
                letterSpacing: "-0.012em",
                color: BFN_INTAKE_THEME.text,
              }}
            >
              {questionnaireTitle}
            </h1>
            <p style={{ ...BFN_INTAKE_FONT, margin: 0, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
              {introLine}
            </p>
            <div
              style={{
                ...BFN_INTAKE_FONT,
                marginTop: 18,
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                alignItems: "center",
                fontSize: 12,
                color: BFN_INTAKE_THEME.textSoft,
              }}
            >
              <span><strong style={{ color: BFN_INTAKE_THEME.text, fontWeight: 500 }}>{steps.length}</strong> sections</span>
              <span aria-hidden="true">·</span>
              <span><strong style={{ color: BFN_INTAKE_THEME.text, fontWeight: 500 }}>{completedRequiredCount}</strong> of {allRequiredKeys.length} required fields ready</span>
              <span aria-hidden="true">·</span>
              <span>{completedStepCount} sections completed</span>
            </div>
            <div
              style={{
                height: 3,
                borderRadius: 999,
                background: BFN_INTAKE_THEME.surfaceAlt,
                overflow: "hidden",
                marginTop: 24,
              }}
            >
              <div
                style={{
                  width: `${progressPercent}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: BFN_INTAKE_THEME.ok,
                }}
              />
            </div>
            <div style={{ display: "grid", gap: 8, marginTop: 28, marginBottom: 24 }}>
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", fontWeight: 500, color: BFN_INTAKE_THEME.textSoft }}>
                Step {stepIndex + 1} of {steps.length}
              </div>
              <div
                style={{
                  ...BFN_INTAKE_SERIF_STYLE,
                  fontSize: 24,
                  lineHeight: 1.3,
                  fontWeight: 500,
                  letterSpacing: "-0.012em",
                  color: BFN_INTAKE_THEME.text,
                }}
              >
                {currentStep.heading}
              </div>
              <p style={{ ...BFN_INTAKE_FONT, margin: 0, fontSize: 13.5, lineHeight: 1.6, color: BFN_INTAKE_THEME.textSoft }}>
                {currentStep.blurb}
              </p>
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 12, color: BFN_INTAKE_THEME.textSoft }}>
                {currentStepCompletedCount} of {currentRequiredKeys.length} required fields ready in this section.
              </div>
            </div>
            <div style={{ display: "grid", gap: 20 }}>

            {currentStep.id === "founder" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="Founder basics">
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextInput label="First name" value={asString(form, "firstName")} onChange={(value) => setField("firstName", value)} required />
                    <TextInput label="Last name" value={asString(form, "lastName")} onChange={(value) => setField("lastName", value)} required />
                    <TextInput label="Email" type="email" value={asString(form, "email")} onChange={(value) => setField("email", value)} required hint="Best email for program communications and member-profile contact." />
                    <TextInput label="Contact phone number" value={asString(form, "contactPhoneNumber")} onChange={(value) => setField("contactPhoneNumber", value)} required hint="Used for cohort logistics and optional profile contact." />
                  </div>
                  <TextAreaInput label="Mailing address" value={asString(form, "mailingAddress")} onChange={(value) => setField("mailingAddress", value)} required tone="internal" hint="Street, city, province, postal code." rows={3} />
                  <TextAreaInput label="Personal social media handles" value={asString(form, "personalSocialMediaHandles")} onChange={(value) => setField("personalSocialMediaHandles", value)} hint="Optional. Add one per line if you want them available for the member profile." rows={3} />
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextInput label="What cohort were you accepted into?" value={asString(form, "cohortAcceptedInto")} onChange={(value) => setField("cohortAcceptedInto", value)} required />
                    <TextInput label="Program student number and affiliation" value={asString(form, "uoftStudentNumberAndAffiliation")} onChange={(value) => setField("uoftStudentNumberAndAffiliation", value)} required tone="internal" hint="Only required for cohorts that track institution-linked founder affiliation. This stays internal." />
                  </div>
                </StepPanel>

                <StepPanel title="Founder snapshot">
                  <TextAreaInput
                    label="Founder bio"
                    value={asString(form, "founderBio")}
                    onChange={(value) => setField("founderBio", value)}
                    required
                    rows={5}
                    hint="What are your passions, the key experiences that led you here, and what do you enjoy outside the startup?"
                  />
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextAreaInput
                      label="Founder strengths"
                      value={asString(form, "founderStrengths")}
                      onChange={(value) => setField("founderStrengths", value)}
                      required
                      rows={5}
                      hint="One per line works best. These show up on the founder snapshot card."
                    />
                    <TextAreaInput
                      label="Growth areas"
                      value={asString(form, "founderGrowthAreas")}
                      onChange={(value) => setField("founderGrowthAreas", value)}
                      required
                      rows={5}
                      hint="One per line works best. Examples: cold outreach, term sheets, technical recruiting."
                    />
                  </div>
                </StepPanel>
              </div>
            ) : null}

            {currentStep.id === "startup" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="Company profile">
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextInput label="Startup name" value={asString(form, "startupName")} onChange={(value) => setField("startupName", value)} required />
                    <TextInput label="Company name (if different)" value={asString(form, "companyName")} onChange={(value) => setField("companyName", value)} />
                  </div>
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <SelectInput
                      label="Current startup stage"
                      value={asString(form, "startupStage")}
                      onChange={(value) => setField("startupStage", value)}
                      required
                      options={STARTUP_STAGE_OPTIONS.map((option) => ({ value: option, label: option }))}
                      hint="This maps directly to the Stage metric on the founder portfolio."
                    />
                    <SelectInput
                      label="Current revenue status"
                      value={asString(form, "revenueStatus")}
                      onChange={(value) => setField("revenueStatus", value)}
                      required
                      options={REVENUE_STATUS_OPTIONS.map((option) => ({ value: option, label: option }))}
                      hint="This maps directly to the Revenue metric on the founder portfolio."
                    />
                  </div>
                  <TextAreaInput label="Industry affiliation (select 1-4)" value={asString(form, "industryAffiliation")} onChange={(value) => setField("industryAffiliation", value)} required hint="List one per line." rows={4} />
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextInput label="Company website" value={asString(form, "companyWebsite")} onChange={(value) => setField("companyWebsite", value)} />
                    <TextAreaInput label="Company social media handles" value={asString(form, "companySocialMediaHandles")} onChange={(value) => setField("companySocialMediaHandles", value)} rows={3} hint="Optional. Add one per line." />
                  </div>
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <SelectInput label="Are you incorporated?" value={asString(form, "incorporated")} onChange={(value) => setField("incorporated", value)} required options={YES_NO_PROGRESS_OPTIONS} />
                    <TextAreaInput label="Startup mailing address" value={asString(form, "startupMailingAddress")} onChange={(value) => setField("startupMailingAddress", value)} required tone="internal" rows={3} hint="Include unit number, city, and postal code." />
                  </div>
                </StepPanel>

                <StepPanel title="Venture story">
                  <TextAreaInput label="Company vision and mission" value={asString(form, "companyVisionMission")} onChange={(value) => setField("companyVisionMission", value)} required rows={5} hint="Long-term vision and mission of the company." />
                  <TextAreaInput label="Company bio / elevator pitch" value={asString(form, "companyBioElevatorPitch")} onChange={(value) => setField("companyBioElevatorPitch", value)} required rows={5} hint="Concise description of the company and what it does." />
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextAreaInput label="Business model" value={asString(form, "businessModel")} onChange={(value) => setField("businessModel", value)} required rows={4} hint="How do you make money?" />
                    <TextAreaInput label="External funding raised" value={asString(form, "externalFunding")} onChange={(value) => setField("externalFunding", value)} required rows={4} hint="Grants, angel, VC, or other external funding context." />
                  </div>
                </StepPanel>
              </div>
            ) : null}

            {currentStep.id === "goals" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="Program outcomes">
                  <TextAreaInput label="Top 3 critical goals for May-October" value={asString(form, "topGoals")} onChange={(value) => setField("topGoals", value)} required rows={5} hint="Add one goal per line." />
                  <TextAreaInput label="Milestones that show progress toward those goals" value={asString(form, "milestones")} onChange={(value) => setField("milestones", value)} required rows={5} hint="Examples: By June: X; By August: Y; By October: Z." />
                  <TextAreaInput label="Biggest current challenges or roadblocks" value={asString(form, "challenges")} onChange={(value) => setField("challenges", value)} required rows={5} hint="What is currently preventing progress toward those goals?" />
                </StepPanel>
              </div>
            ) : null}

            {currentStep.id === "support" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="Support map">
                  <RankedSupportPicker value={rankedSupport} onChange={(value) => setField("supportRanking", value)} />
                  <TextAreaInput label="Single biggest obstacle or area of uncertainty" value={asString(form, "biggestHurdle")} onChange={(value) => setField("biggestHurdle", value)} required rows={5} />
                  <TextAreaInput label="Specific support questions" value={asString(form, "supportQuestions")} onChange={(value) => setField("supportQuestions", value)} required rows={5} hint="List 1-2 questions for your top 2-3 ranked areas. One per line works well." />
                </StepPanel>

                <StepPanel title="Support preferences">
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <SelectInput label="Do you require technical development support?" value={asString(form, "technicalSupportNeeded")} onChange={(value) => setField("technicalSupportNeeded", value)} required options={YES_NO_MAYBE_OPTIONS} tone="internal" />
                    <SelectInput label="Do you currently have legal counsel?" value={asString(form, "legalCounselStatus")} onChange={(value) => setField("legalCounselStatus", value)} required options={YES_NO_OPTIONS} tone="internal" />
                  </div>
                  <TextAreaInput label="Specific mentor or advisor expertise that would be particularly helpful" value={asString(form, "mentorExpertiseNeeded")} onChange={(value) => setField("mentorExpertiseNeeded", value)} required rows={4} />
                  <TextAreaInput label="How do you prefer to learn or receive support?" value={asString(form, "learningPreference")} onChange={(value) => setField("learningPreference", value)} required rows={4} />
                  <TextAreaInput label="Resource gaps" value={asString(form, "resourceGaps")} onChange={(value) => setField("resourceGaps", value)} required rows={4} hint="Tools, templates, introductions, or workshop formats that would directly help." />
                  <TextAreaInput label="What type of legal support does your company need?" value={asString(form, "legalSupportType")} onChange={(value) => setField("legalSupportType", value)} required rows={4} tone="internal" />
                </StepPanel>
              </div>
            ) : null}

            {currentStep.id === "peer" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="What you can offer the network">
                  <TextAreaInput label="Business areas or skills where you feel knowledgeable" value={asString(form, "expertiseAreas")} onChange={(value) => setField("expertiseAreas", value)} required rows={5} hint="One per line works best." />
                  <TextAreaInput label="Topics or problems other founders could approach you about" value={asString(form, "peerAdviceTopics")} onChange={(value) => setField("peerAdviceTopics", value)} required rows={5} hint="Examples: hiring first employees, analytics setup, landing pages, CRMs." />
                  <TextAreaInput label="Learning style preference for giving help" value={asString(form, "giveHelpStyle")} onChange={(value) => setField("giveHelpStyle", value)} required rows={4} />
                </StepPanel>

                <StepPanel title="What you want from peers">
                  <MultiSelectPillPicker
                    label="Open to on your member profile"
                    hint="These map directly to the Open To widget on your founder networking portfolio."
                    value={openToSelections}
                    onChange={(value) => setField("openToSelections", value)}
                    options={FOUNDER_OPEN_TO_OPTIONS}
                    required
                  />
                  <TextAreaInput label="Qualities in other founders that would be most beneficial" value={asString(form, "founderQualitiesSought")} onChange={(value) => setField("founderQualitiesSought", value)} required rows={4} hint="Consider stage, industry, personality type, or shared challenges. One per line is great." />
                  <TextAreaInput label="Please specify the qualities in other founders" value={asString(form, "founderQualitiesDetails")} onChange={(value) => setField("founderQualitiesDetails", value)} required rows={4} />
                  <TextAreaInput label="From a personality perspective, what kind of working style do you have?" value={asString(form, "workingStyle")} onChange={(value) => setField("workingStyle", value)} required rows={4} />
                  <TextAreaInput label="Personal development goals as a founder during this program" value={asString(form, "personalDevelopmentGoals")} onChange={(value) => setField("personalDevelopmentGoals", value)} required rows={4} hint="List 1-4 goals." />
                  <TextAreaInput label="How can the program best support your well-being?" value={asString(form, "wellbeingSupport")} onChange={(value) => setField("wellbeingSupport", value)} required rows={4} tone="internal" />
                  <TextAreaInput label="How do you prefer to give and receive feedback?" value={asString(form, "feedbackApproach")} onChange={(value) => setField("feedbackApproach", value)} required rows={4} />
                </StepPanel>
              </div>
            ) : null}

            {currentStep.id === "logistics" ? (
              <div style={{ display: "grid", gap: 18 }}>
                <StepPanel title="Expectation setting">
                  <TextAreaInput label="What does a successful program experience look like by the end of October?" value={asString(form, "successfulProgramExperience")} onChange={(value) => setField("successfulProgramExperience", value)} required rows={5} />
                  <TextAreaInput label="Key expectations from participating in this program and community" value={asString(form, "programExpectations")} onChange={(value) => setField("programExpectations", value)} required rows={5} />
                  <SelectInput label="Have you participated in other accelerator or incubator programs?" value={asString(form, "priorAcceleratorPrograms")} onChange={(value) => setField("priorAcceleratorPrograms", value)} required options={YES_NO_OPTIONS} tone="internal" />
                </StepPanel>

                <StepPanel title="Availability and logistics">
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextAreaInput label="Hours per week you can commit" value={asString(form, "hoursPerWeek")} onChange={(value) => setField("hoursPerWeek", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="Significant absences or limited availability" value={asString(form, "absences")} onChange={(value) => setField("absences", value)} required rows={3} tone="internal" />
                  </div>
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
                    <TextAreaInput label="Virtual session day preferences" value={asString(form, "virtualDays")} onChange={(value) => setField("virtualDays", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="Virtual session time preferences" value={asString(form, "virtualTimes")} onChange={(value) => setField("virtualTimes", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="Accessibility requirements for virtual workshops" value={asString(form, "virtualAccessibility")} onChange={(value) => setField("virtualAccessibility", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="In-person session day preferences" value={asString(form, "inPersonDays")} onChange={(value) => setField("inPersonDays", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="In-person session time preferences" value={asString(form, "inPersonTimes")} onChange={(value) => setField("inPersonTimes", value)} required rows={3} tone="internal" />
                    <TextAreaInput label="Accessibility requirements for in-person workshops" value={asString(form, "inPersonAccessibility")} onChange={(value) => setField("inPersonAccessibility", value)} required rows={3} tone="internal" />
                  </div>
                  <TextAreaInput label="Current tools your company relies on" value={asString(form, "currentTools")} onChange={(value) => setField("currentTools", value)} required rows={4} hint="CRM, project management, communication, finance, tech stack, etc. One per line works well." />
                  <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                    <SelectInput label="Program shirt size" value={asString(form, "shirtSize")} onChange={(value) => setField("shirtSize", value)} required options={APPAREL_SIZE_OPTIONS.map((option) => ({ value: option, label: option }))} tone="internal" />
                    <SelectInput label="Preferred crewneck size" value={asString(form, "crewneckSize")} onChange={(value) => setField("crewneckSize", value)} required options={APPAREL_SIZE_OPTIONS.map((option) => ({ value: option, label: option }))} tone="internal" />
                    <TextInput label="Dietary restrictions" value={asString(form, "dietaryRestrictions")} onChange={(value) => setField("dietaryRestrictions", value)} required tone="internal" />
                  </div>
                </StepPanel>
              </div>
            ) : null}

            {error ? (
              <div
                style={{
                  borderRadius: 16,
                  border: `1px solid ${BFN_INTAKE_THEME.warn}`,
                  background: BFN_INTAKE_THEME.warnSoft,
                  color: BFN_INTAKE_THEME.warn,
                  padding: "14px 16px",
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            ) : null}

            <div
              style={{
                marginTop: 8,
                paddingTop: 18,
                borderTop: `0.5px solid ${BFN_INTAKE_THEME.line}`,
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 11.5, color: BFN_INTAKE_THEME.textSoft }}>
                {stepIndex + 1} of {steps.length} sections
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {stepIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
                    style={buildSecondaryButtonStyle()}
                  >
                    Back
                  </button>
                ) : null}

                {stepIndex < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!stepValid) {
                        setError(copyTransform(buildFounderFieldIssueMessage(listFounderFieldIssues(currentRequiredKeys, form)) ?? ""));
                        return;
                      }
                      setError(null);
                      setStepIndex((index) => Math.min(steps.length - 1, index + 1));
                    }}
                    style={buildPrimaryButtonStyle(false)}
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const allRequired = Object.values(requiredByStep)
                        .flat()
                        .filter((key, index, values) => values.indexOf(key) === index);
                      const issues = listFounderFieldIssues(allRequired, form);
                      if (issues.missing.length > 0 || issues.lowSignal.length > 0) {
                        setError(copyTransform(buildFounderFieldIssueMessage(issues) ?? ""));
                        return;
                      }
                      void onSubmit();
                    }}
                    disabled={submitting}
                    style={buildPrimaryButtonStyle(submitting)}
                  >
                    {submitting ? "Submitting..." : copyTransform("Create founder profile")}
                  </button>
                )}
              </div>
            </div>
            </div>
          </div>
        </section>
        </div>
      </main>
    </IntakeTerminologyContext.Provider>
  );
}
