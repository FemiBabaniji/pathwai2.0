import type {
  AnalyticsHealthMetricDefinition,
} from "./schema";
import {
  analyticsHealthEngagementMetricDefinitions,
} from "./metric-definition-engagement";
import {
  ANALYTICS_HEALTH_DEFINITION_VERSION,
  ANALYTICS_HEALTH_EVENT_TYPES,
  ANALYTICS_HEALTH_LOW_CONFIDENCE_MATCH_THRESHOLD,
  ANALYTICS_HEALTH_RELEVANT_EVENT_TYPES,
  ANALYTICS_HEALTH_RESPONSE_WINDOW_DAYS,
  ANALYTICS_HEALTH_STALE_PROFILE_DAYS,
  ANALYTICS_HEALTH_STRONG_MATCH_SCORE_THRESHOLD,
  PORTAL_COMPLETION_THRESHOLD_V1,
  STRONG_NETWORKING_PROFILE_THRESHOLD_V1,
} from "./metric-definition-constants";
import {
  analyticsHealthPortfolioMetricDefinitions,
} from "./metric-definition-portfolio";

export {
  ANALYTICS_HEALTH_DEFINITION_VERSION,
  ANALYTICS_HEALTH_EVENT_TYPES,
  ANALYTICS_HEALTH_LOW_CONFIDENCE_MATCH_THRESHOLD,
  ANALYTICS_HEALTH_RELEVANT_EVENT_TYPES,
  ANALYTICS_HEALTH_RESPONSE_WINDOW_DAYS,
  ANALYTICS_HEALTH_STALE_PROFILE_DAYS,
  ANALYTICS_HEALTH_STRONG_MATCH_SCORE_THRESHOLD,
  PORTAL_COMPLETION_THRESHOLD_V1,
  STRONG_NETWORKING_PROFILE_THRESHOLD_V1,
};

export const analyticsHealthMetricDefinitions: readonly AnalyticsHealthMetricDefinition[] = [
  ...analyticsHealthPortfolioMetricDefinitions,
  ...analyticsHealthEngagementMetricDefinitions,
] as const;
