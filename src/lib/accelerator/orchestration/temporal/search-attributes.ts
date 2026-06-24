import { Connection } from "@temporalio/client";
import { temporal } from "@temporalio/proto";
import {
  buildAcceleratorTemporalConnectionOptions,
  loadAcceleratorTemporalConfig,
  type AcceleratorTemporalConfig,
} from "./config";

const KEYWORD = temporal.api.enums.v1.IndexedValueType.INDEXED_VALUE_TYPE_KEYWORD;

export const ACCELERATOR_TEMPORAL_SEARCH_ATTRIBUTES = {
  tenantId: KEYWORD,
  portalId: KEYWORD,
  releaseId: KEYWORD,
  sourceEventId: KEYWORD,
  objectId: KEYWORD,
  appId: KEYWORD,
  publishIntentEvidenceHash: KEYWORD,
  publishIntentId: KEYWORD,
  failureClass: KEYWORD,
} as const;

export async function ensureAcceleratorTemporalSearchAttributesRegistered(args: {
  config?: AcceleratorTemporalConfig | null;
  connection?: Connection | null;
} = {}) {
  const config = args.config ?? loadAcceleratorTemporalConfig();
  const connection = args.connection ?? await Connection.connect(buildAcceleratorTemporalConnectionOptions(config));
  const existing = await connection.workflowService.getSearchAttributes({});
  const missing = Object.fromEntries(
    Object.entries(ACCELERATOR_TEMPORAL_SEARCH_ATTRIBUTES)
      .filter(([key]) => !existing.keys?.[key]),
  );
  if (Object.keys(missing).length > 0) {
    await connection.operatorService.addSearchAttributes({
      namespace: config.namespace,
      searchAttributes: missing,
    });
  }
  return {
    namespace: config.namespace,
    registered: Object.keys(ACCELERATOR_TEMPORAL_SEARCH_ATTRIBUTES),
    added: Object.keys(missing),
  };
}
