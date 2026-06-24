import type { ImmigrationWorkspaceStageKey } from "./types";
import type { CreateImmigrationOperatorWorkspaceIntakeInput } from "./write-service";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readStageKey(value: unknown) {
  return value === "eligibility_assessment"
    || value === "profile_preparation"
    || value === "pool_active"
    || value === "ita_received"
    || value === "eapr_preparation"
    || value === "submitted_to_ircc"
    || value === "aor_received"
    || value === "medicals_and_biometrics"
    || value === "background_processing"
    || value === "decision_received"
    || value === "copr_and_landing"
    || value === "closed"
    ? value
    : null;
}

function readRiskStatus(value: unknown) {
  return value === "watching" || value === "needs_attention" || value === "blocked" || value === "healthy"
    ? value
    : null;
}

function readVerificationStatus(value: unknown) {
  return value === "pending" || value === "in_review" || value === "verified"
    ? value
    : null;
}

function readFamilyRoleKey(
  value: unknown,
): NonNullable<CreateImmigrationOperatorWorkspaceIntakeInput["familyMembers"]>[number]["roleKey"] | null {
  return value === "spouse" || value === "child" || value === "dependent" || value === "sponsor"
    ? value
    : null;
}

function readBookingProvider(value: unknown) {
  return value === "calendly" || value === "google_calendar" || value === "outlook_calendar" || value === "custom"
    ? value
    : null;
}

export function parseImmigrationOperatorWorkspaceIntakeBody(
  body: Record<string, unknown>,
): CreateImmigrationOperatorWorkspaceIntakeInput | null {
  const principalApplicantRecord = readRecord(body.principalApplicant);
  if (!principalApplicantRecord) {
    return null;
  }

  const familyMembers = Array.isArray(body.familyMembers)
    ? body.familyMembers
        .map((member) => readRecord(member))
        .filter((member): member is Record<string, unknown> => Boolean(member))
        .map((member) => {
          const roleKey = readFamilyRoleKey(member.roleKey);
          const displayName = readString(member.displayName);
          if (!roleKey || !displayName) {
            return null;
          }

          return {
            roleKey,
            displayName,
            email: readString(member.email),
            relationshipLabel: readString(member.relationshipLabel),
            citizenship: readString(member.citizenship),
            residenceCountry: readString(member.residenceCountry),
            dateOfBirth: readString(member.dateOfBirth),
            accompanying: member.accompanying !== false,
          };
        })
        .filter((member): member is NonNullable<typeof member> => member !== null)
    : [];

  const starterSetupRecord = readRecord(body.starterSetup);
  const bookingRecord = readRecord(starterSetupRecord?.booking);
  const contractOverrides = readRecord(body.contractOverrides);
  const starterPackAdjustments = Array.isArray(body.starterPackAdjustments)
    ? body.starterPackAdjustments
        .map((entry) => readRecord(entry))
        .filter((entry): entry is Record<string, unknown> => Boolean(entry))
        .map((entry) => {
          const packSlug = readString(entry.packSlug);
          if (!packSlug) {
            return null;
          }

          return {
            packSlug,
            enabled: typeof entry.enabled === "boolean" ? entry.enabled : null,
            dueOffsetDays: typeof entry.dueOffsetDays === "number" ? entry.dueOffsetDays : null,
            blocking: typeof entry.blocking === "boolean" ? entry.blocking : null,
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    : [];

  return {
    blueprintId: readString(body.blueprintId),
    clientName: readString(body.clientName) ?? "",
    portalName: readString(body.portalName),
    principalApplicant: {
      displayName: readString(principalApplicantRecord.displayName) ?? "",
      email: readString(principalApplicantRecord.email),
      citizenship: readString(principalApplicantRecord.citizenship),
      residenceCountry: readString(principalApplicantRecord.residenceCountry),
      dateOfBirth: readString(principalApplicantRecord.dateOfBirth),
    },
    familyMembers,
    matterType: readString(body.matterType),
    pathway: readString(body.pathway),
    stream: readString(body.stream),
    jurisdiction: readString(body.jurisdiction),
    currentStageKey: readStageKey(body.currentStageKey) as ImmigrationWorkspaceStageKey | null,
    riskStatus: readRiskStatus(body.riskStatus),
    verificationStatus: readVerificationStatus(body.verificationStatus),
    deadlineAt: readString(body.deadlineAt),
    summary: readString(body.summary),
    contractOverrides: contractOverrides
      ? {
          matterType: readString(contractOverrides.matterType),
          pathway: readString(contractOverrides.pathway),
          stream: readString(contractOverrides.stream),
          jurisdiction: readString(contractOverrides.jurisdiction),
          currentStageKey: readStageKey(contractOverrides.currentStageKey) as ImmigrationWorkspaceStageKey | null,
          riskStatus: readRiskStatus(contractOverrides.riskStatus),
          verificationStatus: readVerificationStatus(contractOverrides.verificationStatus),
          deadlineAt: readString(contractOverrides.deadlineAt),
          summary: readString(contractOverrides.summary),
        }
      : null,
    starterPackAdjustments,
    starterSetup: starterSetupRecord
      ? {
          requestGroupTitle: readString(starterSetupRecord.requestGroupTitle),
          requestGroupDescription: readString(starterSetupRecord.requestGroupDescription),
          launchQuestionnaire: starterSetupRecord.launchQuestionnaire !== false,
          requestPrincipalPassport: starterSetupRecord.requestPrincipalPassport !== false,
          requestFamilyPassports: starterSetupRecord.requestFamilyPassports !== false,
          requestProofOfFunds: Boolean(starterSetupRecord.requestProofOfFunds),
          sendIdentityConfirmation: starterSetupRecord.sendIdentityConfirmation !== false,
          offerBookingCall: starterSetupRecord.offerBookingCall !== false,
          booking: bookingRecord
            ? {
                provider: readBookingProvider(bookingRecord.provider),
                embedUrl: readString(bookingRecord.embedUrl),
                eventTypeId: readString(bookingRecord.eventTypeId),
                hostName: readString(bookingRecord.hostName),
                helperText: readString(bookingRecord.helperText),
                bookingUrl: readString(bookingRecord.bookingUrl),
              }
            : null,
          initialConsultantNote: readString(starterSetupRecord.initialConsultantNote),
        }
      : null,
  };
}
