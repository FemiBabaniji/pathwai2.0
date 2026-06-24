import type { SupabaseClient } from "@supabase/supabase-js";
import { readStringFromRecord, readSupabaseErrorMessage } from "./utils";
import type { ClientPortalSolutionDraft, PublishClientPortalSolutionDraftResult } from "./types";

export async function recordPublishedClientPortalSolution(args: {
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  published: PublishClientPortalSolutionDraftResult["published"];
  publishedAt: string;
}) {
  if (!args.draft.portalId) {
    throw new Error("Cannot record a client portal solution release without a portal id.");
  }

  const { error } = await args.db.from("accelerator_solution_releases").upsert({
    id: args.published.release.releaseId,
    tenant_id: args.draft.tenantId,
    portal_id: args.draft.portalId,
    solution_id: args.draft.solutionId,
    solution_type: args.draft.solutionType,
    release_json: {
      release: args.published.release,
      blueprint: args.published.blueprint,
      sourceMappings: args.draft.sourceMappings,
      functionBindings: args.draft.functionBindings,
      metricContracts: args.draft.metricContracts,
      routePlan: args.draft.validation.routePlan,
    },
    status: "published",
    published_at: args.publishedAt,
    updated_at: args.publishedAt,
  });

  if (error) {
    throw new Error(`Failed to record client portal solution release: ${readSupabaseErrorMessage(error)}`);
  }

  for (const binding of args.draft.connectorBindings) {
    const { error: bindingError } = await args.db.from("accelerator_solution_connector_bindings").upsert({
      binding_id: binding.bindingId,
      tenant_id: args.draft.tenantId,
      portal_id: args.draft.portalId,
      solution_id: args.draft.solutionId,
      source_kind: binding.sourceKind,
      display_name: binding.displayName,
      mode: "operator_configured",
      connection_state: binding.connectionState,
      credentials_ref: readStringFromRecord(binding.metadata, "credentialsRef"),
      primitive_route: binding.primitiveRoute,
      health_json: binding.metadata ?? {},
      accepted_payloads: [],
      updated_at: args.publishedAt,
    });

    if (bindingError) {
      throw new Error(`Failed to record client portal connector binding: ${readSupabaseErrorMessage(bindingError)}`);
    }
  }
}
