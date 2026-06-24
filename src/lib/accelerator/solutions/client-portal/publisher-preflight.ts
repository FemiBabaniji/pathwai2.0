import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  hashCanonicalSolutionSourceIntakePlan,
  readSolutionSourceIntakePlanFromMetadata,
} from "../source-intake-contracts";
import { assertPublishDataSourcesAreLive } from "./connectors";
import { bindClientPortalSolutionDraftToPortal } from "./draft-binding";
import { failedCheckSummary } from "./utils";
import { validateClientPortalSolutionDraft } from "./validation";
import type { ClientPortalSolutionDraft } from "./types";

export function assertClientPortalDraftReadyForPublish(args: {
  draft: ClientPortalSolutionDraft;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
}) {
  const candidate = {
    ...args.draft,
    connectorBindings: args.connectorBindings ?? args.draft.connectorBindings,
  };
  assertPublishDataSourcesAreLive(candidate);
  const validation = validateClientPortalSolutionDraft(candidate);
  if (!validation.ok) {
    throw new Error(`Client portal solution is not publishable: ${failedCheckSummary(validation)}`);
  }
}

export function bindAndValidatePublishDraft(args: {
  draft: ClientPortalSolutionDraft;
  portalId: string;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  publishedAt: string;
}) {
  const persistedPlan = readSolutionSourceIntakePlanFromMetadata(args.draft.metadata);
  if (!persistedPlan) {
    throw new Error("Publishing requires a persisted member instantiation intake plan. Save the question builder before publishing.");
  }
  const boundDraft = bindClientPortalSolutionDraftToPortal({
    draft: args.draft,
    portalId: args.portalId,
    connectorBindings: args.connectorBindings ?? null,
    boundAt: args.publishedAt,
  });

  assertPublishDataSourcesAreLive(boundDraft);
  if (!boundDraft.validation.ok) {
    throw new Error(`Client portal solution is not publishable: ${failedCheckSummary(boundDraft.validation)}`);
  }
  const sourceIntakePlan = readSolutionSourceIntakePlanFromMetadata(boundDraft.metadata);
  if (!sourceIntakePlan) {
    throw new Error("Publishing requires a member instantiation intake plan in the generated app runtime.");
  }
  if (hashCanonicalSolutionSourceIntakePlan(sourceIntakePlan) !== hashCanonicalSolutionSourceIntakePlan(persistedPlan)) {
    throw new Error("Publishing refused to regenerate stale member instantiation intake data. Save the question builder so the persisted contract is current.");
  }

  return { boundDraft, sourceIntakePlan };
}
