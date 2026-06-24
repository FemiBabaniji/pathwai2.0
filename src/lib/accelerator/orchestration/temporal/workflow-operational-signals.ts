export const DOCUMENT_SIGNAL_BACKOFFS = [
  { signalName: "reindex_requested", timerStep: "reindex_delay", duration: "2 seconds" },
] as const;

export const SOURCE_EVENT_SIGNAL_BACKOFFS = [
  { signalName: "connector_credentials_rotated", timerStep: "connector_retry_backoff", duration: "2 seconds" },
  { signalName: "replay_requested", timerStep: "replay_retry_backoff", duration: "2 seconds" },
] as const;
