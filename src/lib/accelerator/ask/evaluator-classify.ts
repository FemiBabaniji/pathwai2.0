import { SPEC_BY_FAMILY } from "./evaluator-specs";
import { hasAny, normalizeText } from "./evaluator-types";

export function classifyAskQaQuestion(question: string) {
  const normalized = normalizeText(question);

  if (hasAny(normalized, [/\b(logged in|login|signed in|auth telemetry|inactive for \d+)\b/])) {
    return SPEC_BY_FAMILY.true_login_inactivity;
  }

  if (hasAny(normalized, [/\b(hasn t replied|has not replied|haven t replied|have not replied|not replied|not responded|no response|pending responses?|still waiting|hasn t answered|has not answered|not submitted)\b/])) {
    return SPEC_BY_FAMILY.pending_founder_responses;
  }

  if (hasAny(normalized, [/\bunder mentored\b/, /\bunderm(?: |-)entored\b/, /\bunderused\b/, /\boverloaded\b/, /\bpoorly matched\b/, /\bmentor demand\b/])) {
    return SPEC_BY_FAMILY.mentor_demand;
  }

  if (hasAny(normalized, [/\bready for investor\b/, /\binvestor or fundraising related intros?\b/, /\bfundraising related intros?\b/, /\bfundraising\b/, /\binvestor intros?\b/])) {
    return SPEC_BY_FAMILY.fundraising_momentum;
  }

  if (hasAny(normalized, [/\bstalling\b/, /\bdisengaging\b/, /\bat risk of stall\b/, /\bstall risk\b/])) {
    return SPEC_BY_FAMILY.goal_stall_detection;
  }

  if (hasAny(normalized, [/\bready for customer intros?\b/, /\bcustomer introductions?\b/])) {
    return SPEC_BY_FAMILY.customer_intro_readiness;
  }

  if (
    hasAny(normalized, [/\bfor this specific founder\b/, /\bfor this founder\b/])
    && hasAny(normalized, [/\bwhat should the operator do next\b/, /\bnext\b/])
  ) {
    return SPEC_BY_FAMILY.founder_status_summary;
  }

  if (hasAny(normalized, [/\bwhich mentor\b/, /\bmentor fit\b/, /\bmentor recommendations?\b/, /\bbest mentor\b/])) {
    return SPEC_BY_FAMILY.mentor_fit_recommendations;
  }

  if (hasAny(normalized, [/\bcampaign\b/, /\bbelong in this campaign\b/, /\bselected\b/])) {
    return SPEC_BY_FAMILY.campaign_target_suggestions;
  }

  if (
    hasAny(normalized, [
      /\bthemes? are emerging\b/,
      /\basking for similar help\b/,
      /\bgrouped into one intervention\b/,
      /\bgroup into one intervention\b/,
      /\bshould be grouped\b/,
      /\bsimilar help\b/,
      /\bcohort asks\b/,
      /\bcohort blockers\b/,
    ])
  ) {
    return SPEC_BY_FAMILY.cohort_need_clusters;
  }

  if (
    hasAny(normalized, [
      /\bchanged materially\b/,
      /\bsince last week\b/,
      /\bchanged since\b/,
      /\brecent changes\b/,
      /\bwhat changed\b/,
    ])
  ) {
    return SPEC_BY_FAMILY.recent_portfolio_changes;
  }

  if (hasAny(normalized, [/\bstale\b/, /\boutdated\b/])) {
    return SPEC_BY_FAMILY.stale_founders;
  }

  if (
    hasAny(normalized, [
      /\blow signal\b/,
      /\bweak profile signal\b/,
      /\bsparse profile\b/,
      /\bincomplete profile\b/,
      /\bconflicting or ambiguous signals\b/,
      /\bambiguous signals\b/,
      /\bconflicting signals\b/,
    ])
  ) {
    return SPEC_BY_FAMILY.low_signal_founders;
  }

  if (
    hasAny(normalized, [
      /\bneed help\b/,
      /\bblocked on\b/,
      /\bwhich founders need help\b/,
      /\bdirect operator follow up\b/,
      /\bdirect operator followup\b/,
      /\boperator follow up\b/,
      /\boperator followup\b/,
      /\bhighest leverage operator action\b/,
      /\bwhat should the operator do next\b/,
    ])
  ) {
    if (hasAny(normalized, [/\bfor this specific founder\b/, /\bfor this founder\b/])) {
      return SPEC_BY_FAMILY.founder_status_summary;
    }
    return SPEC_BY_FAMILY.help_needed;
  }

  if (
    hasAny(normalized, [
      /\bshould meet\b/,
      /\bmeet each other\b/,
      /\bstrongest founder intro opportunities\b/,
      /\bstrongest intro opportunities\b/,
      /\boverlooked connections\b/,
      /\bcomplementary needs\b/,
      /\bcomplementary needs and expertise\b/,
      /\bfounder intro\b/,
      /\bpeer intro\b/,
      /\bwhich founders should meet\b/,
    ])
  ) {
    return SPEC_BY_FAMILY.founder_intro_opportunities;
  }

  if (hasAny(normalized, [/\bfor this specific founder\b/, /\bfor this founder\b/])) {
    return SPEC_BY_FAMILY.founder_status_summary;
  }

  return SPEC_BY_FAMILY.unknown;
}
