"use client";

import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import type {
  ImmigrationCaseBlueprintSummary,
  ImmigrationCaseResolvedContract,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceStageKey,
} from "@/lib/immigration/workspace/types";

type WorkspaceData = ImmigrationWorkspacePublicSnapshot["workspace"];

type StepId = "blueprint" | "client" | "case" | "family" | "starter";

type IntakePreview = {
  contract: ImmigrationCaseResolvedContract;
  summary: {
    declaredFacts: Array<{ label: string; value: string }>;
    obligationGroups: Array<{
      title: string;
      stageLabel: string;
      items: string[];
    }>;
    widgets: Array<{
      label: string;
      detail: string;
    }>;
  };
};

type FamilyMemberDraft = {
  id: string;
  roleKey: "spouse" | "child" | "dependent" | "sponsor";
  displayName: string;
  email: string;
  relationshipLabel: string;
  citizenship: string;
  residenceCountry: string;
  dateOfBirth: string;
  accompanying: boolean;
};

const STEPS: Array<{
  id: StepId;
  label: string;
  heading: string;
  blurb: string;
}> = [
  {
    id: "blueprint",
    label: "Blueprint",
    heading: "Case blueprint and constitutional shape",
    blurb: "Choose the case blueprint that will decide the opening stage machine, request grammar, widget envelope, and AI guardrails for this client.",
  },
  {
    id: "client",
    label: "Client",
    heading: "Client and principal applicant",
    blurb: "Set the client record, the portal claim email, and the principal applicant identity that will anchor the case.",
  },
  {
    id: "case",
    label: "Case",
    heading: "Case profile and stage",
    blurb: "Capture the pathway, stage, timeline, and operator summary that should shape the very first workspace snapshot.",
  },
  {
    id: "family",
    label: "Family",
    heading: "Family graph and scope",
    blurb: "Add spouses, dependants, children, or sponsors now so document requests and checklist scope start from the right case graph.",
  },
  {
    id: "starter",
    label: "Starter",
    heading: "Starter actions and launch behavior",
    blurb: "Choose the first requests, booking behavior, and consultant note so the workspace opens with the right next steps already in place.",
  },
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
  ok: "#1F7A4D",
  okSoft: "#E5F1EA",
  warn: "#B07300",
  warnSoft: "#FBF3DF",
} as const;

const BFN_INTAKE_SANS = "\"Inter\", -apple-system, system-ui, sans-serif";
const BFN_INTAKE_SERIF = "\"Source Serif 4\", Georgia, serif";
const BFN_INTAKE_MONO_FAMILY = "\"JetBrains Mono\", monospace";

const BFN_INTAKE_FONT: CSSProperties = {
  fontFamily: BFN_INTAKE_SANS,
  fontFeatureSettings: "\"cv11\", \"ss01\", \"ss03\"",
};

const BFN_INTAKE_SERIF_STYLE: CSSProperties = {
  fontFamily: BFN_INTAKE_SERIF,
};

const BFN_INTAKE_MONO: CSSProperties = {
  fontFamily: BFN_INTAKE_MONO_FAMILY,
};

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

function buildSecondaryButtonStyle(disabled = false): CSSProperties {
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
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.6 : 1,
  };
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

function buildFamilyMemberDraft(index = 0): FamilyMemberDraft {
  return {
    id: `family-member-${index + 1}`,
    roleKey: "spouse",
    displayName: "",
    email: "",
    relationshipLabel: "",
    citizenship: "",
    residenceCountry: "",
    dateOfBirth: "",
    accompanying: true,
  };
}

function buildFamilyRoleLabel(roleKey: FamilyMemberDraft["roleKey"]) {
  switch (roleKey) {
    case "spouse":
      return "Spouse or partner";
    case "child":
      return "Child";
    case "dependent":
      return "Dependent";
    case "sponsor":
      return "Sponsor";
    default:
      return "Family member";
  }
}

function formatStageLabel(stageCatalog: WorkspaceData["stageCatalog"], stageKey: ImmigrationWorkspaceStageKey) {
  return stageCatalog.find((stage) => stage.key === stageKey)?.label ?? stageKey.replace(/_/g, " ");
}

function FieldShell(args: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <label style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gap: 4 }}>
        <div style={{ ...BFN_INTAKE_FONT, fontSize: 14.5, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
          {args.label}
          {args.required ? <span style={{ color: BFN_INTAKE_THEME.warn, marginLeft: 2 }}>*</span> : null}
        </div>
        {args.hint ? (
          <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, lineHeight: 1.55, color: BFN_INTAKE_THEME.textSoft }}>
            {args.hint}
          </div>
        ) : null}
      </div>
      {args.children}
      {args.error ? (
        <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, lineHeight: 1.55, color: BFN_INTAKE_THEME.warn }}>
          {args.error}
        </div>
      ) : null}
    </label>
  );
}

function TextInput(args: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  type?: string;
  invalid?: boolean;
}) {
  return (
    <FieldShell label={args.label} required={args.required} hint={args.hint}>
      <input
        type={args.type ?? "text"}
        value={args.value}
        onChange={(event) => args.onChange(event.target.value)}
        placeholder={args.placeholder}
        style={textInputStyle(Boolean(args.invalid))}
        aria-invalid={Boolean(args.invalid)}
      />
    </FieldShell>
  );
}

function TextAreaInput(args: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  rows?: number;
  invalid?: boolean;
}) {
  return (
    <FieldShell label={args.label} required={args.required} hint={args.hint}>
      <textarea
        value={args.value}
        onChange={(event) => args.onChange(event.target.value)}
        placeholder={args.placeholder}
        rows={args.rows ?? 4}
        style={{
          ...textInputStyle(Boolean(args.invalid)),
          resize: "vertical",
          minHeight: 88,
          padding: "10px 12px",
        }}
        aria-invalid={Boolean(args.invalid)}
      />
    </FieldShell>
  );
}

function SelectInput(args: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  options: Array<{ value: string; label: string }>;
  invalid?: boolean;
}) {
  return (
    <FieldShell label={args.label} required={args.required} hint={args.hint}>
      <select
        value={args.value}
        onChange={(event) => args.onChange(event.target.value)}
        style={textInputStyle(Boolean(args.invalid))}
        aria-invalid={Boolean(args.invalid)}
      >
        {args.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

function ToggleCard(args: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  detail: string;
}) {
  return (
    <label
      style={{
        display: "grid",
        gap: 8,
        borderRadius: 10,
        border: `0.5px solid ${args.checked ? BFN_INTAKE_THEME.ink : BFN_INTAKE_THEME.lineStrong}`,
        background: args.checked ? BFN_INTAKE_THEME.surfaceAlt : BFN_INTAKE_THEME.surface,
        padding: 14,
        cursor: "pointer",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <input
          type="checkbox"
          checked={args.checked}
          onChange={(event) => args.onChange(event.currentTarget.checked)}
          style={{ marginTop: 3 }}
        />
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
            {args.label}
          </div>
          <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, lineHeight: 1.55, color: BFN_INTAKE_THEME.textSoft }}>
            {args.detail}
          </div>
        </div>
      </div>
    </label>
  );
}

function StepPanel(args: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section style={{ display: "grid", gap: 14 }}>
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
        {args.title}
      </div>
      {args.children}
    </section>
  );
}

type ImmigrationOperatorClientIntakeProps = {
  stageCatalog: WorkspaceData["stageCatalog"];
  availableBlueprints: readonly ImmigrationCaseBlueprintSummary[];
};

export function ImmigrationOperatorClientIntake(props: ImmigrationOperatorClientIntakeProps) {
  const activeStage = props.stageCatalog.find((stage) => stage.status === "active") ?? props.stageCatalog[0];
  const defaultBlueprint = props.availableBlueprints[0] ?? null;

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState(defaultBlueprint?.id ?? "");
  const [clientName, setClientName] = useState("");
  const [portalName, setPortalName] = useState("");
  const [matterType, setMatterType] = useState(defaultBlueprint?.defaults.matterType ?? "Permanent residence case");
  const [pathway, setPathway] = useState(defaultBlueprint?.defaults.pathway ?? "Express Entry");
  const [stream, setStream] = useState(defaultBlueprint?.defaults.stream ?? "Federal Skilled Worker");
  const [jurisdiction, setJurisdiction] = useState(defaultBlueprint?.defaults.jurisdiction ?? "Canada");
  const [currentStageKey, setCurrentStageKey] = useState<ImmigrationWorkspaceStageKey>(defaultBlueprint?.defaults.currentStageKey ?? activeStage?.key ?? "eligibility_assessment");
  const [riskStatus, setRiskStatus] = useState<"watching" | "needs_attention" | "blocked" | "healthy">(defaultBlueprint?.defaults.riskStatus ?? "watching");
  const [verificationStatus, setVerificationStatus] = useState<"pending" | "in_review" | "verified">(defaultBlueprint?.defaults.verificationStatus ?? "in_review");
  const [deadlineAt, setDeadlineAt] = useState("");
  const [summary, setSummary] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [principalEmail, setPrincipalEmail] = useState("");
  const [principalCitizenship, setPrincipalCitizenship] = useState("");
  const [principalResidenceCountry, setPrincipalResidenceCountry] = useState("");
  const [principalDateOfBirth, setPrincipalDateOfBirth] = useState("");
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberDraft[]>([]);
  const [requestGroupTitle, setRequestGroupTitle] = useState("Assessment and intake");
  const [requestGroupDescription, setRequestGroupDescription] = useState("");
  const [launchQuestionnaire, setLaunchQuestionnaire] = useState(true);
  const [requestPrincipalPassport, setRequestPrincipalPassport] = useState(true);
  const [requestFamilyPassports, setRequestFamilyPassports] = useState(true);
  const [requestProofOfFunds, setRequestProofOfFunds] = useState(false);
  const [sendIdentityConfirmation, setSendIdentityConfirmation] = useState(true);
  const [offerBookingCall, setOfferBookingCall] = useState(true);
  const [bookingProvider, setBookingProvider] = useState<"calendly" | "google_calendar" | "outlook_calendar" | "custom">("custom");
  const [bookingEmbedUrl, setBookingEmbedUrl] = useState("");
  const [bookingEventTypeId, setBookingEventTypeId] = useState("");
  const [bookingHostName, setBookingHostName] = useState("");
  const [bookingHelperText, setBookingHelperText] = useState("");
  const [bookingUrl, setBookingUrl] = useState("");
  const [initialConsultantNote, setInitialConsultantNote] = useState("");
  const [preview, setPreview] = useState<IntakePreview | null>(null);
  const [previewSignature, setPreviewSignature] = useState<string | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const currentStep = STEPS[stepIndex];
  const selectedBlueprint = props.availableBlueprints.find((blueprint) => blueprint.id === selectedBlueprintId) ?? defaultBlueprint;
  const previewPortalName = portalName.trim() || (clientName.trim().length > 0 ? `${clientName.trim()} Immigration Workspace` : "Immigration Workspace");
  const starterActionCount = selectedBlueprint?.starterPacks.filter((pack) => {
    if (pack.slug.includes("questionnaire")) return launchQuestionnaire;
    if (pack.slug.includes("principal-passport")) return requestPrincipalPassport;
    if (pack.slug.includes("family-passports")) return requestFamilyPassports;
    if (pack.slug.includes("proof-of-funds")) return requestProofOfFunds;
    if (pack.slug.includes("identity-confirmation")) return sendIdentityConfirmation;
    if (pack.slug.includes("booking-call")) return offerBookingCall;
    return true;
  }).length ?? 0;

  const stepIssue = (stepId: StepId) => {
    switch (stepId) {
      case "blueprint":
        return selectedBlueprintId ? null : "Choose a case blueprint before continuing.";
      case "client": {
        const missing: string[] = [];
        if (!clientName.trim()) missing.push("client name");
        if (!principalName.trim()) missing.push("principal applicant name");
        if (!principalEmail.trim()) missing.push("portal claim email");
        return missing.length > 0
          ? `Please complete ${missing.join(", ")} before continuing.`
          : null;
      }
      case "case": {
        const missing: string[] = [];
        if (!matterType.trim()) missing.push("matter type");
        if (!pathway.trim()) missing.push("pathway");
        if (!stream.trim()) missing.push("stream");
        if (!jurisdiction.trim()) missing.push("jurisdiction");
        return missing.length > 0
          ? `Please complete ${missing.join(", ")} before continuing.`
          : null;
      }
      case "family":
        return null;
      case "starter":
        if (offerBookingCall && !bookingEmbedUrl.trim() && !bookingUrl.trim() && !bookingEventTypeId.trim()) {
          return "Add a booking link or event type for the call, or turn off the booking action before creating the case.";
        }
        return null;
      default:
        return null;
    }
  };

  const completedStepCount = STEPS.filter((step, index) => (
    index < stepIndex || (index === stepIndex && stepIssue(step.id) === null)
  )).length;

  const progressPercent = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const goToStep = (nextIndex: number) => {
    if (nextIndex <= stepIndex) {
      setFeedback(null);
      setStepIndex(nextIndex);
      return;
    }

    const issue = stepIssue(currentStep.id);
    if (issue) {
      setFeedback(issue);
      return;
    }

    setFeedback(null);
    setStepIndex(nextIndex);
  };

  const handleBlueprintChange = (blueprintId: string) => {
    setSelectedBlueprintId(blueprintId);
    const blueprint = props.availableBlueprints.find((entry) => entry.id === blueprintId) ?? null;
    if (blueprint) {
      setMatterType(blueprint.defaults.matterType ?? "Permanent residence case");
      setPathway(blueprint.defaults.pathway ?? "");
      setStream(blueprint.defaults.stream ?? "");
      setJurisdiction(blueprint.defaults.jurisdiction ?? "Canada");
      setCurrentStageKey(blueprint.defaults.currentStageKey);
      setRiskStatus(blueprint.defaults.riskStatus);
      setVerificationStatus(blueprint.defaults.verificationStatus);
      if (!requestGroupTitle.trim()) {
        setRequestGroupTitle("Assessment and intake");
      }
    }
    setPreview(null);
    setFeedback(null);
  };

  const buildStarterPackAdjustments = () => (selectedBlueprint?.starterPacks ?? []).map((pack) => ({
    packSlug: pack.slug,
    enabled: pack.slug.includes("questionnaire")
      ? launchQuestionnaire
      : pack.slug.includes("principal-passport")
        ? requestPrincipalPassport
        : pack.slug.includes("family-passports")
          ? requestFamilyPassports
          : pack.slug.includes("proof-of-funds")
            ? requestProofOfFunds
            : pack.slug.includes("identity-confirmation")
              ? sendIdentityConfirmation
              : pack.slug.includes("booking-call")
                ? offerBookingCall
                : true,
  }));

  const buildPayload = () => ({
    blueprintId: selectedBlueprintId || null,
    clientName,
    portalName: portalName || null,
    matterType,
    pathway,
    stream,
    jurisdiction,
    currentStageKey,
    riskStatus,
    verificationStatus,
    deadlineAt: deadlineAt || null,
    summary: summary || null,
    contractOverrides: {
      matterType,
      pathway,
      stream,
      jurisdiction,
      currentStageKey,
      riskStatus,
      verificationStatus,
      deadlineAt: deadlineAt || null,
      summary: summary || null,
    },
    principalApplicant: {
      displayName: principalName,
      email: principalEmail || null,
      citizenship: principalCitizenship || null,
      residenceCountry: principalResidenceCountry || null,
      dateOfBirth: principalDateOfBirth || null,
    },
    familyMembers: familyMembers.map((member) => ({
      roleKey: member.roleKey,
      displayName: member.displayName,
      email: member.email || null,
      relationshipLabel: member.relationshipLabel || null,
      citizenship: member.citizenship || null,
      residenceCountry: member.residenceCountry || null,
      dateOfBirth: member.dateOfBirth || null,
      accompanying: member.accompanying,
    })),
    starterPackAdjustments: buildStarterPackAdjustments(),
    starterSetup: {
      requestGroupTitle: requestGroupTitle || null,
      requestGroupDescription: requestGroupDescription || null,
      launchQuestionnaire,
      requestPrincipalPassport,
      requestFamilyPassports,
      requestProofOfFunds,
      sendIdentityConfirmation,
      offerBookingCall,
      booking: {
        provider: bookingProvider,
        embedUrl: bookingEmbedUrl || null,
        eventTypeId: bookingEventTypeId || null,
        hostName: bookingHostName || null,
        helperText: bookingHelperText || null,
        bookingUrl: bookingUrl || null,
      },
      initialConsultantNote: initialConsultantNote || null,
    },
  });

  const currentPayloadSignature = JSON.stringify(buildPayload());
  const previewIsCurrent = preview !== null && previewSignature === currentPayloadSignature;

  const loadPreview = async () => {
    setPreviewPending(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/immigration/operator-workspace/intake/preview", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(buildPayload()),
      });

      const payload = await response.json().catch(() => ({})) as {
        error?: string;
        preview?: IntakePreview;
      };

      if (!response.ok || !payload.preview) {
        throw new Error(payload.error || "Failed to preview the immigration case constitution.");
      }

      setPreview(payload.preview);
      setPreviewSignature(currentPayloadSignature);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to preview the immigration case constitution.");
    } finally {
      setPreviewPending(false);
    }
  };

  const submitIntake = async () => {
    const firstInvalidStepIndex = STEPS.findIndex((step) => stepIssue(step.id));
    if (firstInvalidStepIndex >= 0) {
      setStepIndex(firstInvalidStepIndex);
      setFeedback(stepIssue(STEPS[firstInvalidStepIndex].id));
      return;
    }

    if (!preview || previewSignature !== currentPayloadSignature) {
      await loadPreview();
      return;
    }

    setPending(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/immigration/operator-workspace/intake", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(buildPayload()),
      });

      const payload = await response.json().catch(() => ({})) as {
        error?: string;
        operatorWorkspaceHref?: string;
      };

      if (!response.ok || !payload.operatorWorkspaceHref) {
        throw new Error(payload.error || "Failed to create immigration client intake.");
      }

      if (typeof window !== "undefined") {
        window.location.assign(payload.operatorWorkspaceHref);
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to create immigration client intake.");
      setPending(false);
    }
  };

  return (
    <section style={buildSurfaceCardStyle(0)}>
      <div className="px-5 py-8 sm:px-8">
        <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", fontWeight: 500, color: BFN_INTAKE_THEME.textSoft }}>
          Operator intake
        </div>
        <h2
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
          New client intake
        </h2>
        <p style={{ ...BFN_INTAKE_FONT, margin: 0, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted, maxWidth: 780 }}>
          Create the portal, seed the immigration workspace, and land directly in the new operator case file using the same step-by-step intake rhythm as BFN.
        </p>

        <div
          style={{
            marginTop: 18,
            padding: 16,
            borderRadius: 10,
            border: `0.5px solid ${BFN_INTAKE_THEME.lineStrong}`,
            background: BFN_INTAKE_THEME.surfaceAlt,
            display: "grid",
            gap: 12,
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Blueprint</div>
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, color: BFN_INTAKE_THEME.text }}>{selectedBlueprint?.title ?? "Choose blueprint"}</div>
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Client</div>
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, color: BFN_INTAKE_THEME.text }}>{clientName.trim() || "Not named yet"}</div>
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Portal</div>
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, color: BFN_INTAKE_THEME.text }}>{previewPortalName}</div>
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Stage</div>
              <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, color: BFN_INTAKE_THEME.text }}>{formatStageLabel(props.stageCatalog, currentStageKey)}</div>
            </div>
          </div>
          <div style={{ ...BFN_INTAKE_FONT, fontSize: 13.5, color: BFN_INTAKE_THEME.textMuted }}>
            {familyMembers.length} family member{familyMembers.length === 1 ? "" : "s"} declared · {starterActionCount} starter obligation{starterActionCount === 1 ? "" : "s"} active
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, color: BFN_INTAKE_THEME.textSoft }}>
                Step {stepIndex + 1} of {STEPS.length}
              </span>
              <span style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, color: BFN_INTAKE_THEME.textSoft }}>
                {completedStepCount}/{STEPS.length} steps ready
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: "#E9E7E1", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${progressPercent}%`,
                  background: BFN_INTAKE_THEME.accent,
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            display: "grid",
            gap: 10,
          }}
        >
          <div className="grid gap-2 sm:grid-cols-5">
            {STEPS.map((step, index) => {
              const current = index === stepIndex;
              const complete = index < stepIndex || (index === stepIndex && stepIssue(step.id) === null);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => goToStep(index)}
                  style={{
                    ...BFN_INTAKE_FONT,
                    textAlign: "left",
                    borderRadius: 10,
                    border: `0.5px solid ${current ? BFN_INTAKE_THEME.ink : BFN_INTAKE_THEME.lineStrong}`,
                    background: current
                      ? BFN_INTAKE_THEME.surface
                      : complete
                        ? BFN_INTAKE_THEME.okSoft
                        : BFN_INTAKE_THEME.surfaceAlt,
                    color: BFN_INTAKE_THEME.text,
                    padding: "12px 14px",
                    cursor: "pointer",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <span style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: complete ? BFN_INTAKE_THEME.ok : BFN_INTAKE_THEME.textSoft }}>
                    {complete && !current ? "Ready" : current ? "Current" : `Step ${index + 1}`}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{step.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ ...BFN_INTAKE_FONT, fontSize: 13.5, lineHeight: 1.65, color: BFN_INTAKE_THEME.textMuted }}>
            {currentStep.blurb}
          </div>
        </div>

        <div style={{ marginTop: 28, display: "grid", gap: 24 }}>
          {currentStep.id === "blueprint" ? (
            <>
              <StepPanel title="Choose the case constitution">
                <div className="grid gap-4 lg:grid-cols-2">
                  {props.availableBlueprints.map((blueprint) => {
                    const selected = blueprint.id === selectedBlueprintId;
                    return (
                      <button
                        key={blueprint.id}
                        type="button"
                        onClick={() => handleBlueprintChange(blueprint.id)}
                        style={{
                          textAlign: "left",
                          borderRadius: 12,
                          border: `0.5px solid ${selected ? BFN_INTAKE_THEME.ink : BFN_INTAKE_THEME.lineStrong}`,
                          background: selected ? BFN_INTAKE_THEME.surfaceAlt : BFN_INTAKE_THEME.surface,
                          padding: 16,
                          display: "grid",
                          gap: 10,
                          cursor: "pointer",
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div style={{ ...BFN_INTAKE_SERIF_STYLE, fontSize: 21, color: BFN_INTAKE_THEME.text }}>
                            {blueprint.title}
                          </div>
                          <span style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: selected ? BFN_INTAKE_THEME.ok : BFN_INTAKE_THEME.textSoft }}>
                            {selected ? "Selected" : `v${blueprint.version}`}
                          </span>
                        </div>
                        <div style={{ ...BFN_INTAKE_FONT, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                          {blueprint.summary ?? "No blueprint summary available."}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div style={{ ...buildSurfaceCardStyle(14), padding: 14 }}>
                            <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Defaults</div>
                            <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.55, color: BFN_INTAKE_THEME.textMuted }}>
                              {blueprint.defaults.pathway ?? "Pathway TBD"} · {blueprint.defaults.stream ?? "Stream TBD"}
                            </div>
                          </div>
                          <div style={{ ...buildSurfaceCardStyle(14), padding: 14 }}>
                            <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Machine shape</div>
                            <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.55, color: BFN_INTAKE_THEME.textMuted }}>
                              {blueprint.requestPackCount} starter packs · {blueprint.widgetCount} widgets
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </StepPanel>

              {selectedBlueprint ? (
                <StepPanel title="What this blueprint activates">
                  <div className="grid gap-4 lg:grid-cols-3">
                    <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                      <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Starter asks</div>
                      <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                        {selectedBlueprint.starterPacks.map((pack) => pack.title).join(", ")}
                      </div>
                    </div>
                    <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                      <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Widget envelope</div>
                      <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                        {selectedBlueprint.widgetPreview.slice(0, 5).map((widget) => widget.widgetKey.replace(/_/g, " ")).join(", ")}
                      </div>
                    </div>
                    <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                      <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Opening stage</div>
                      <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                        {formatStageLabel(props.stageCatalog, selectedBlueprint.defaults.currentStageKey)}
                      </div>
                    </div>
                  </div>
                </StepPanel>
              ) : null}
            </>
          ) : null}

          {currentStep.id === "client" ? (
            <>
              <StepPanel title="Client record and portal identity">
                <div className="grid gap-4 md:grid-cols-2">
                  <TextInput
                    label="Client name"
                    value={clientName}
                    onChange={setClientName}
                    required
                    placeholder="Priya Singh"
                    invalid={!clientName.trim() && feedback !== null}
                  />
                  <TextInput
                    label="Portal name"
                    value={portalName}
                    onChange={setPortalName}
                    hint="Leave blank to use [Client] Immigration Workspace."
                    placeholder="Priya Singh Immigration Workspace"
                  />
                  <TextInput
                    label="Principal applicant name"
                    value={principalName}
                    onChange={setPrincipalName}
                    required
                    placeholder="Priya Singh"
                    invalid={!principalName.trim() && feedback !== null}
                  />
                  <TextInput
                    label="Portal claim email"
                    value={principalEmail}
                    onChange={setPrincipalEmail}
                    required
                    placeholder="priya@example.com"
                    invalid={!principalEmail.trim() && feedback !== null}
                  />
                  <TextInput
                    label="Citizenship"
                    value={principalCitizenship}
                    onChange={setPrincipalCitizenship}
                    placeholder="India"
                  />
                  <TextInput
                    label="Country of residence"
                    value={principalResidenceCountry}
                    onChange={setPrincipalResidenceCountry}
                    placeholder="Canada"
                  />
                  <TextInput
                    label="Date of birth"
                    type="date"
                    value={principalDateOfBirth}
                    onChange={setPrincipalDateOfBirth}
                  />
                </div>
              </StepPanel>

              <StepPanel title="What gets created from this step">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Portal owner view</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      Operators land back in the new case preview immediately after creation.
                    </div>
                  </div>
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Client access</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      The principal applicant email becomes the client claim identity for the published immigration workspace.
                    </div>
                  </div>
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Case root</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      The principal applicant becomes the primary person in the matter graph from day one.
                    </div>
                  </div>
                </div>
              </StepPanel>
            </>
          ) : null}

          {currentStep.id === "case" ? (
            <>
              <StepPanel title="Case profile">
                <div className="grid gap-4 md:grid-cols-2">
                  <TextInput label="Matter type" value={matterType} onChange={setMatterType} required />
                  <TextInput label="Pathway" value={pathway} onChange={setPathway} required />
                  <TextInput label="Stream" value={stream} onChange={setStream} required />
                  <TextInput label="Jurisdiction" value={jurisdiction} onChange={setJurisdiction} required />
                  <SelectInput
                    label="Current stage"
                    value={currentStageKey}
                    onChange={(value) => setCurrentStageKey(value as ImmigrationWorkspaceStageKey)}
                    options={props.stageCatalog.map((stage) => ({ value: stage.key, label: stage.label }))}
                  />
                  <TextInput label="Deadline" type="date" value={deadlineAt} onChange={setDeadlineAt} />
                  <SelectInput
                    label="Risk status"
                    value={riskStatus}
                    onChange={(value) => setRiskStatus(value as typeof riskStatus)}
                    options={[
                      { value: "watching", label: "Watching" },
                      { value: "needs_attention", label: "Needs attention" },
                      { value: "blocked", label: "Blocked" },
                      { value: "healthy", label: "Healthy" },
                    ]}
                  />
                  <SelectInput
                    label="Verification status"
                    value={verificationStatus}
                    onChange={(value) => setVerificationStatus(value as typeof verificationStatus)}
                    options={[
                      { value: "in_review", label: "In review" },
                      { value: "pending", label: "Pending" },
                      { value: "verified", label: "Verified" },
                    ]}
                  />
                </div>
              </StepPanel>

              <StepPanel title="Operator summary">
                <TextAreaInput
                  label="Case summary"
                  value={summary}
                  onChange={setSummary}
                  rows={5}
                  placeholder="Capture the filing context, timeline, blockers, and what the client should understand from the first workspace load."
                />
              </StepPanel>
            </>
          ) : null}

          {currentStep.id === "family" ? (
            <>
              <StepPanel title="Family graph">
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ ...BFN_INTAKE_FONT, fontSize: 13.5, lineHeight: 1.65, color: BFN_INTAKE_THEME.textMuted }}>
                    Add any accompanying spouse, child, dependant, or sponsor now so the workspace, checklist, and request targeting start from the right case structure.
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => setFamilyMembers((current) => [...current, buildFamilyMemberDraft(current.length)])}
                      style={buildSecondaryButtonStyle(false)}
                    >
                      Add family member
                    </button>
                  </div>
                  {familyMembers.length > 0 ? familyMembers.map((member, index) => (
                    <div key={member.id} style={{ ...buildSurfaceCardStyle(18), display: "grid", gap: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                        <div style={{ display: "grid", gap: 4 }}>
                          <div style={{ ...BFN_INTAKE_FONT, fontSize: 14.5, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
                            Family member {index + 1}
                          </div>
                          <div style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, color: BFN_INTAKE_THEME.textSoft }}>
                            {buildFamilyRoleLabel(member.roleKey)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFamilyMembers((current) => current.filter((entry) => entry.id !== member.id))}
                          style={buildSecondaryButtonStyle(false)}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <SelectInput
                          label="Role"
                          value={member.roleKey}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, roleKey: value as FamilyMemberDraft["roleKey"] } : entry))}
                          options={[
                            { value: "spouse", label: "Spouse or partner" },
                            { value: "child", label: "Child" },
                            { value: "dependent", label: "Dependent" },
                            { value: "sponsor", label: "Sponsor" },
                          ]}
                        />
                        <TextInput
                          label="Display name"
                          value={member.displayName}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, displayName: value } : entry))}
                        />
                        <TextInput
                          label="Email"
                          value={member.email}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, email: value } : entry))}
                        />
                        <TextInput
                          label="Relationship label"
                          value={member.relationshipLabel}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, relationshipLabel: value } : entry))}
                          placeholder={buildFamilyRoleLabel(member.roleKey)}
                        />
                        <TextInput
                          label="Citizenship"
                          value={member.citizenship}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, citizenship: value } : entry))}
                        />
                        <TextInput
                          label="Country of residence"
                          value={member.residenceCountry}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, residenceCountry: value } : entry))}
                        />
                        <TextInput
                          label="Date of birth"
                          type="date"
                          value={member.dateOfBirth}
                          onChange={(value) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, dateOfBirth: value } : entry))}
                        />
                        <ToggleCard
                          checked={member.accompanying}
                          onChange={(checked) => setFamilyMembers((current) => current.map((entry) => entry.id === member.id ? { ...entry, accompanying: checked } : entry))}
                          label="Accompanying this matter"
                          detail="Keep this on if the person should receive checklist scope and starter document requests in the first workspace state."
                        />
                      </div>
                    </div>
                  )) : (
                    <div style={{ ...buildSurfaceCardStyle(18), padding: 18, color: BFN_INTAKE_THEME.textMuted, ...BFN_INTAKE_FONT, fontSize: 14, lineHeight: 1.65 }}>
                      No family members added yet. Leave this step as-is if the case is principal-only.
                    </div>
                  )}
                </div>
              </StepPanel>
            </>
          ) : null}

          {currentStep.id === "starter" ? (
            <>
              <StepPanel title="Starter actions">
                {selectedBlueprint ? (
                  <div style={{ ...BFN_INTAKE_FONT, fontSize: 13.5, lineHeight: 1.65, color: BFN_INTAKE_THEME.textMuted }}>
                    These switches are adjusting the blueprint-generated obligation pack for <strong>{selectedBlueprint.title}</strong>. Contract-backed cases will seed requests, not placeholder evidence rows.
                  </div>
                ) : null}
                <div className="grid gap-3 md:grid-cols-2">
                  <ToggleCard
                    checked={launchQuestionnaire}
                    onChange={setLaunchQuestionnaire}
                    label="Launch intake questionnaire"
                    detail="Seed the first form request so the client can answer core pathway and history questions immediately."
                  />
                  <ToggleCard
                    checked={requestPrincipalPassport}
                    onChange={setRequestPrincipalPassport}
                    label="Request principal passport"
                    detail="Add the main passport upload ask for the principal applicant without creating speculative document records."
                  />
                  <ToggleCard
                    checked={requestFamilyPassports}
                    onChange={setRequestFamilyPassports}
                    label="Request family passports"
                    detail="Issue passport requests for accompanying family members that should enter the case from day one."
                  />
                  <ToggleCard
                    checked={requestProofOfFunds}
                    onChange={setRequestProofOfFunds}
                    label="Request proof of funds"
                    detail="Open a proof-of-funds upload requirement if this intake should begin with financial review."
                  />
                  <ToggleCard
                    checked={sendIdentityConfirmation}
                    onChange={setSendIdentityConfirmation}
                    label="Send identity confirmation"
                    detail="Add a lightweight acknowledge-and-confirm request for names, scope, and core case details."
                  />
                  <ToggleCard
                    checked={offerBookingCall}
                    onChange={setOfferBookingCall}
                    label="Offer booking call"
                    detail="Create a booking action so the client can schedule a consultant review directly from the workspace."
                  />
                </div>
              </StepPanel>

              <StepPanel title="Request group and booking setup">
                <div className="grid gap-4 md:grid-cols-2">
                  <TextInput
                    label="Request group title"
                    value={requestGroupTitle}
                    onChange={setRequestGroupTitle}
                    placeholder="Assessment and intake"
                  />
                  <TextAreaInput
                    label="Request group description"
                    value={requestGroupDescription}
                    onChange={setRequestGroupDescription}
                    rows={4}
                    placeholder="Describe what this first case workstream should accomplish."
                  />
                </div>

                {offerBookingCall ? (
                  <div style={{ ...buildSurfaceCardStyle(18), display: "grid", gap: 16 }}>
                    <div style={{ ...BFN_INTAKE_FONT, fontSize: 14.5, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
                      Booking configuration
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <SelectInput
                        label="Provider"
                        value={bookingProvider}
                        onChange={(value) => setBookingProvider(value as typeof bookingProvider)}
                        options={[
                          { value: "custom", label: "Custom" },
                          { value: "calendly", label: "Calendly" },
                          { value: "google_calendar", label: "Google Calendar" },
                          { value: "outlook_calendar", label: "Outlook Calendar" },
                        ]}
                      />
                      <TextInput
                        label="Event type id"
                        value={bookingEventTypeId}
                        onChange={setBookingEventTypeId}
                        placeholder="consultant-review-call"
                      />
                      <TextInput
                        label="Embed URL"
                        value={bookingEmbedUrl}
                        onChange={setBookingEmbedUrl}
                        placeholder="https://calendly.com/..."
                      />
                      <TextInput
                        label="Fallback booking URL"
                        value={bookingUrl}
                        onChange={setBookingUrl}
                        placeholder="https://..."
                      />
                      <TextInput
                        label="Host name"
                        value={bookingHostName}
                        onChange={setBookingHostName}
                        placeholder="Lead consultant"
                      />
                      <TextAreaInput
                        label="Helper text"
                        value={bookingHelperText}
                        onChange={setBookingHelperText}
                        rows={3}
                        placeholder="Explain how the client should use this calendar surface."
                      />
                    </div>
                  </div>
                ) : null}
              </StepPanel>

              <StepPanel title="Initial consultant note">
                <TextAreaInput
                  label="Initial consultant note"
                  value={initialConsultantNote}
                  onChange={setInitialConsultantNote}
                  rows={4}
                  placeholder="Optional. Leave blank to use the default matter-opening note."
                />
              </StepPanel>

              <StepPanel title="Instantiation preview">
                <div className="grid gap-3 md:grid-cols-3">
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Declared truth</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      Principal applicant, declared family graph, pathway, stage, jurisdiction, and case posture become the contract kernel.
                    </div>
                  </div>
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Projected obligations</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      The system will materialize requests from the selected blueprint and your adjustments, not from legacy hardcoded seed assumptions.
                    </div>
                  </div>
                  <div style={{ ...buildSurfaceCardStyle(16), padding: 16 }}>
                    <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>Experience envelope</div>
                    <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.6, color: BFN_INTAKE_THEME.textMuted }}>
                      Widgets, booking, notes, and AI policy come from the resolved contract and remain public-safe in the portal.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ ...BFN_INTAKE_FONT, fontSize: 13.5, lineHeight: 1.65, color: BFN_INTAKE_THEME.textMuted }}>
                    Generate a live preview before creation to inspect declared facts, obligations, and activated widgets.
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadPreview()}
                    disabled={previewPending}
                    style={buildSecondaryButtonStyle(previewPending)}
                  >
                    {previewPending ? "Generating preview..." : "Generate preview"}
                  </button>
                </div>

                {preview ? (
                  <div style={{ display: "grid", gap: 18 }}>
                    <div className="grid gap-3 md:grid-cols-3">
                      {preview.summary.declaredFacts.map((fact) => (
                        <div key={fact.label} style={{ ...buildSurfaceCardStyle(14), padding: 14 }}>
                          <div style={{ ...BFN_INTAKE_MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: BFN_INTAKE_THEME.textSoft }}>
                            {fact.label}
                          </div>
                          <div style={{ ...BFN_INTAKE_FONT, marginTop: 6, fontSize: 14, lineHeight: 1.55, color: BFN_INTAKE_THEME.text }}>
                            {fact.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                      <div style={{ ...buildSurfaceCardStyle(16), padding: 16, display: "grid", gap: 12 }}>
                        <div style={{ ...BFN_INTAKE_SERIF_STYLE, fontSize: 20, color: BFN_INTAKE_THEME.text }}>
                          Projected obligations
                        </div>
                        <div className="grid gap-3">
                          {preview.summary.obligationGroups.map((group) => (
                            <div key={`${group.stageLabel}-${group.title}`} style={{ ...buildSurfaceCardStyle(14), padding: 14 }}>
                              <div style={{ ...BFN_INTAKE_FONT, fontSize: 14.5, fontWeight: 500, color: BFN_INTAKE_THEME.text }}>
                                {group.title}
                              </div>
                              <div style={{ ...BFN_INTAKE_FONT, marginTop: 4, fontSize: 13, color: BFN_INTAKE_THEME.textSoft }}>
                                {group.stageLabel}
                              </div>
                              <div style={{ ...BFN_INTAKE_FONT, marginTop: 8, fontSize: 14, lineHeight: 1.65, color: BFN_INTAKE_THEME.textMuted }}>
                                {group.items.join(" · ")}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ ...buildSurfaceCardStyle(16), padding: 16, display: "grid", gap: 12 }}>
                        <div style={{ ...BFN_INTAKE_SERIF_STYLE, fontSize: 20, color: BFN_INTAKE_THEME.text }}>
                          Activated widgets
                        </div>
                        <div className="grid gap-2">
                          {preview.summary.widgets.map((widget) => (
                            <div key={`${widget.label}-${widget.detail}`} style={{ ...BFN_INTAKE_FONT, fontSize: 14, lineHeight: 1.55, color: BFN_INTAKE_THEME.textMuted }}>
                              {widget.label} · {widget.detail}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </StepPanel>
            </>
          ) : null}
        </div>

        {feedback ? (
          <div
            style={{
              marginTop: 22,
              borderRadius: 10,
              border: `0.5px solid rgba(176,115,0,0.24)`,
              background: BFN_INTAKE_THEME.warnSoft,
              padding: "12px 14px",
              ...BFN_INTAKE_FONT,
              fontSize: 13.5,
              lineHeight: 1.6,
              color: BFN_INTAKE_THEME.warn,
            }}
          >
            {feedback}
          </div>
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
          <span style={{ ...BFN_INTAKE_FONT, fontSize: 12.5, color: BFN_INTAKE_THEME.textSoft }}>
            The new case opens in the operator preview as soon as this intake completes.
          </span>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => goToStep(Math.max(0, stepIndex - 1))}
              style={buildSecondaryButtonStyle(stepIndex === 0)}
            >
              Previous
            </button>
            {stepIndex < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                style={buildPrimaryButtonStyle(false)}
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={pending}
                onClick={() => void submitIntake()}
                style={buildPrimaryButtonStyle(pending)}
              >
                {pending
                  ? "Creating case..."
                  : previewIsCurrent
                    ? "Create client and case"
                    : "Preview constitution"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
