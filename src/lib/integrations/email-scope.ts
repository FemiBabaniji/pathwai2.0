type EmailScopeInput = {
  connectedMailbox?: string | null;
  participantEmails: string[];
  clientDomains?: string[];
  allowedSenders?: string[];
  engagementStartDate?: string | null;
  lastSyncAt?: string | null;
};

type EmailCandidate = {
  from: string;
  to: string;
  date?: string | null;
};

export type EngagementEmailScope = {
  connectedMailbox: string | null;
  participantEmails: string[];
  counterpartyEmails: string[];
  clientDomains: string[];
  allowedSenders: string[];
  sinceDate: string | null;
};

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function normalizeEmail(value?: string | null) {
  return value?.trim().toLowerCase() || null;
}

export function extractEmails(value: unknown): string[] {
  if (typeof value !== "string" || !value.trim()) return [];
  const matches = value.match(EMAIL_PATTERN) || [];
  return Array.from(
    new Set(
      matches
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

export function buildEngagementEmailScope(input: EmailScopeInput): EngagementEmailScope {
  const connectedMailbox = normalizeEmail(input.connectedMailbox);
  const participantEmails = Array.from(
    new Set(
      input.participantEmails
        .map((entry) => normalizeEmail(entry))
        .filter((entry): entry is string => Boolean(entry)),
    ),
  );
  const clientDomains = Array.from(
    new Set(
      (input.clientDomains || [])
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
  const allowedSenders = Array.from(
    new Set(
      (input.allowedSenders || [])
        .flatMap((entry) => extractEmails(entry))
        .filter(Boolean),
    ),
  );

  return {
    connectedMailbox,
    participantEmails,
    counterpartyEmails: participantEmails.filter((entry) => entry !== connectedMailbox),
    clientDomains,
    allowedSenders,
    sinceDate: pickSinceDate(input.engagementStartDate, input.lastSyncAt),
  };
}

export function validateEngagementEmailScope(scope: EngagementEmailScope): string[] {
  const issues: string[] = [];

  if (!scope.connectedMailbox) {
    issues.push("Connected mailbox email is missing. Reconnect the mailbox and try again.");
  }
  if (!scope.sinceDate) {
    issues.push("Engagement start date is missing. Set the engagement start date before syncing mailbox comms.");
  }
  if (scope.counterpartyEmails.length === 0) {
    issues.push("No engagement participant emails were found besides the connected mailbox. Add client or consultant participants before syncing.");
  }

  return issues;
}

export function emailMatchesEngagementScope(candidate: EmailCandidate, scope: EngagementEmailScope): boolean {
  const messageDate = candidate.date ? new Date(candidate.date) : null;
  if (scope.sinceDate && messageDate && !Number.isNaN(messageDate.getTime())) {
    const sinceDate = new Date(scope.sinceDate);
    if (!Number.isNaN(sinceDate.getTime()) && messageDate < sinceDate) {
      return false;
    }
  }

  const participants = new Set([
    ...extractEmails(candidate.from),
    ...extractEmails(candidate.to),
  ]);

  if (scope.connectedMailbox && !participants.has(scope.connectedMailbox)) {
    return false;
  }

  if (scope.counterpartyEmails.length > 0 && !scope.counterpartyEmails.some((entry) => participants.has(entry))) {
    return false;
  }

  if (scope.clientDomains.length > 0) {
    const domains = Array.from(participants).map((entry) => entry.split("@")[1] || "");
    if (!domains.some((domain) => scope.clientDomains.includes(domain))) {
      return false;
    }
  }

  if (scope.allowedSenders.length > 0) {
    const senders = extractEmails(candidate.from);
    if (!senders.some((sender) => scope.allowedSenders.includes(sender))) {
      return false;
    }
  }

  return true;
}

function pickSinceDate(engagementStartDate?: string | null, lastSyncAt?: string | null) {
  if (!engagementStartDate && !lastSyncAt) return null;
  if (!engagementStartDate) return lastSyncAt || null;
  if (!lastSyncAt) return engagementStartDate;

  const engagementDate = new Date(engagementStartDate);
  const syncDate = new Date(lastSyncAt);
  if (Number.isNaN(engagementDate.getTime())) return lastSyncAt;
  if (Number.isNaN(syncDate.getTime())) return engagementStartDate;

  return engagementDate > syncDate ? engagementStartDate : lastSyncAt;
}
