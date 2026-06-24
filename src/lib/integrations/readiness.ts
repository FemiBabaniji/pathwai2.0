import type {
  EmailCursorStatus,
  EmailIntegrationLifecycleState,
  EmailIntegrationReadinessReason,
  EmailScopeRow,
  EmailTokenStatus,
  IntegrationRow,
  IntegrationSettings,
} from "@/types/integration";

type EvaluateEmailReadinessInput = {
  integration: Pick<
    IntegrationRow,
    | "integration_type"
    | "is_enabled"
    | "lifecycle_state"
    | "provider_account_email"
    | "provider_account_id"
    | "identity_resolved_at"
    | "auth_completed_at"
    | "readiness_reasons"
    | "needs_reconsent"
    | "sync_cursor"
  >;
  settings?: Pick<
    IntegrationSettings,
    "connectionStatus" | "connectedEmail" | "userEmail" | "lastError" | "healthStatus"
  > | null;
  emailScope?: Pick<
    EmailScopeRow,
    | "mailbox_owner_email"
    | "communication_scope_participant_emails"
    | "since_date"
    | "confirmed_at"
    | "readiness_state"
    | "readiness_reasons"
  > | null;
  engagementStartDate?: string | null;
  participantEmails?: string[];
};

export type EmailReadinessEvaluation = {
  lifecycleState: EmailIntegrationLifecycleState;
  readinessReasons: EmailIntegrationReadinessReason[];
  mailboxOwnerEmail: string | null;
  communicationScopeCount: number;
  engagementStartDate: string | null;
  tokenStatus: EmailTokenStatus;
  cursorStatus: EmailCursorStatus;
};

export function evaluateEmailIntegrationReadiness(
  input: EvaluateEmailReadinessInput,
): EmailReadinessEvaluation {
  const connectionStatus = input.settings?.connectionStatus;
  const healthStatus = input.settings?.healthStatus;
  const mailboxOwnerEmail = normalizeEmail(
    input.integration.provider_account_email
      || input.emailScope?.mailbox_owner_email
      || input.settings?.connectedEmail
      || input.settings?.userEmail,
  );

  const scopeParticipants = uniqueEmails([
    ...(input.emailScope?.communication_scope_participant_emails || []),
    ...(input.participantEmails || []),
  ]);
  const counterparties = scopeParticipants.filter((email) => email !== mailboxOwnerEmail);
  const engagementStartDate = input.emailScope?.since_date || input.engagementStartDate || null;
  const tokenStatus: EmailTokenStatus = input.integration.needs_reconsent
    ? "reconnect_required"
    : healthStatus === "healthy"
      ? "healthy"
      : healthStatus === "unhealthy"
        ? "reconnect_required"
        : "unknown";
  const cursorStatus: EmailCursorStatus = hasSyncCursor(input.integration.sync_cursor)
    ? "initialized"
    : "uninitialized";

  const readinessReasons = new Set<EmailIntegrationReadinessReason>();

  if (!input.integration.is_enabled) {
    readinessReasons.add("source_disabled");
  }

  if (connectionStatus === "pending") {
    readinessReasons.add("authorization_pending");
  }

  if (connectionStatus === "error" || healthStatus === "unhealthy") {
    readinessReasons.add("provider_connection_error");
  }

  const authorizationCompleted =
    connectionStatus === "connected"
    || connectionStatus === "syncing"
    || Boolean(input.integration.auth_completed_at)
    || Boolean(input.integration.provider_account_id)
    || Boolean(input.integration.provider_account_email);

  if (!authorizationCompleted) {
    readinessReasons.add("authorization_missing");
  }

  if (!mailboxOwnerEmail) {
    readinessReasons.add("mailbox_identity_missing");
  }

  if (!engagementStartDate) {
    readinessReasons.add("engagement_start_date_missing");
  }

  if (counterparties.length === 0) {
    readinessReasons.add("communication_scope_empty");
  }

  if (input.emailScope && !input.emailScope.confirmed_at) {
    readinessReasons.add("communication_scope_unconfirmed");
  }

  if (input.integration.needs_reconsent) {
    readinessReasons.add("token_refresh_required");
  }

  const lifecycleState = resolveLifecycleState({
    integrationState: input.integration.lifecycle_state,
    connectionStatus,
    readinessReasons: Array.from(readinessReasons),
  });

  return {
    lifecycleState,
    readinessReasons: Array.from(readinessReasons),
    mailboxOwnerEmail,
    communicationScopeCount: counterparties.length,
    engagementStartDate,
    tokenStatus,
    cursorStatus,
  };
}

export function getEmailReadinessErrorMessages(reasons: EmailIntegrationReadinessReason[]) {
  return reasons.map((reason) => {
    switch (reason) {
      case "source_disabled":
        return "Integration is disabled.";
      case "authorization_pending":
        return "Authorization is still pending.";
      case "authorization_missing":
        return "Authorization is missing. Reconnect the integration.";
      case "provider_connection_error":
        return "Provider connection is unhealthy. Reconnect the integration.";
      case "mailbox_identity_missing":
        return "Connected mailbox is missing. Reconnect the mailbox so CoArray can resolve the provider identity.";
      case "engagement_start_date_missing":
        return "Engagement start date is missing.";
      case "communication_scope_empty":
        return "No communication-scope participants are configured for this engagement.";
      case "communication_scope_unconfirmed":
        return "Communication scope has not been confirmed yet.";
      case "token_refresh_required":
        return "Mailbox access needs reconsent before syncing.";
      default:
        return "Integration is not ready.";
    }
  });
}

function resolveLifecycleState(input: {
  integrationState?: EmailIntegrationLifecycleState | null;
  connectionStatus?: string;
  readinessReasons: EmailIntegrationReadinessReason[];
}): EmailIntegrationLifecycleState {
  if (input.integrationState === "syncing" || input.connectionStatus === "syncing") {
    return "syncing";
  }

  if (input.readinessReasons.includes("source_disabled")) {
    return "draft";
  }

  if (input.readinessReasons.includes("authorization_pending")) {
    return "awaiting_authorization";
  }

  if (
    input.readinessReasons.includes("provider_connection_error")
    || input.readinessReasons.includes("token_refresh_required")
  ) {
    return "degraded";
  }

  if (input.readinessReasons.includes("authorization_missing")) {
    return "draft";
  }

  if (input.readinessReasons.includes("mailbox_identity_missing")) {
    return "identity_unresolved";
  }

  if (
    input.readinessReasons.includes("engagement_start_date_missing")
    || input.readinessReasons.includes("communication_scope_empty")
    || input.readinessReasons.includes("communication_scope_unconfirmed")
  ) {
    return "scope_incomplete";
  }

  if (input.integrationState === "revoked") {
    return "revoked";
  }

  return "ready_to_sync";
}

function isReadinessReason(value: string): value is EmailIntegrationReadinessReason {
  return [
    "source_disabled",
    "authorization_pending",
    "authorization_missing",
    "provider_connection_error",
    "mailbox_identity_missing",
    "engagement_start_date_missing",
    "communication_scope_empty",
    "communication_scope_unconfirmed",
    "token_refresh_required",
  ].includes(value);
}

function normalizeEmail(value?: string | null) {
  return value?.trim().toLowerCase() || null;
}

function uniqueEmails(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(values.map((value) => normalizeEmail(value)).filter((value): value is string => Boolean(value))),
  );
}

function hasSyncCursor(syncCursor: unknown) {
  return Boolean(
    syncCursor
      && typeof syncCursor === "object"
      && !Array.isArray(syncCursor)
      && Object.keys(syncCursor as Record<string, unknown>).length > 0,
  );
}
