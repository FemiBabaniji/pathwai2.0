import type { ReactNode } from "react";

import { CreateDraftModalScreen, DesignPortalBlocksScreen, MetricContractsScreen, ReleaseReviewScreen } from "./builder-pages";
import { InstalledSolutionScreen, SolutionsIndexScreen } from "./index-pages";
import { TemporalRunScreen, TenantRuntimeScreen } from "./runtime-pages";

export type SolutionsWalkthroughStep = {
  annotation: ReactNode;
  description: ReactNode;
  number: number;
  screen: ReactNode;
  slug: string;
  title: string;
};

export const solutionsWalkthroughSteps: SolutionsWalkthroughStep[] = [
  {
    annotation: (
      <>
        Primitive: <code>accelerator.solution.list</code> reads from <code>solution_templates</code> and{" "}
        <code>solution_tenant_bindings</code>. Status pills are projected from <code>solution_releases</code> and{" "}
        <code>solution_instantiation_runs</code>.
      </>
    ),
    description: (
      <>
        Superadmin lands on the internal solutions index. Existing solutions show real persisted state — drafts,
        published versions, running instantiations, and degraded runtimes. Click <code>New solution</code>.
      </>
    ),
    number: 1,
    screen: <SolutionsIndexScreen />,
    slug: "01-open-solutions-table",
    title: "Open the Solutions table",
  },
  {
    annotation: (
      <>
        Primitive: <code>accelerator.solution.create_draft</code> writes a new <code>solution_drafts</code> record, links
        to <code>solution_tenant_bindings</code>, and clones blocks from the chosen template. Returns a draft id; user is
        taken to the builder.
      </>
    ),
    description:
      "A focused modal collects only what's needed to spin up a draft: name, source template, and target tenant. The solution starts unbound at the connector level — those come next.",
    number: 2,
    screen: <CreateDraftModalScreen />,
    slug: "02-create-solution-draft",
    title: "Create the solution draft",
  },
  {
    annotation: (
      <>
        Primitives: <code>accelerator.solution.bind_connector</code> for data sources,{" "}
        <code>accelerator.portal.blueprint_update</code> for block order/config. Preview pane reads through{" "}
        <code>accelerator.snapshot.read_runtime</code> against the draft blueprint — same primitive the member runtime
        uses.
      </>
    ),
    description:
      "The builder is form-driven, not canvas-first. Audience and data sources are set explicitly. Visible blocks are an ordered list with drag handles. The right pane shows a live, read-only preview of how the portal will render for the member.",
    number: 3,
    screen: <DesignPortalBlocksScreen />,
    slug: "03-design-portal-blocks",
    title: "Design the portal blocks",
  },
  {
    annotation: (
      <>
        Primitive: <code>accelerator.solution.define_metrics</code> writes <code>solution_metric_contracts</code>. Each
        contract is referenced by the Temporal workflow&apos;s <code>write_metric_snapshot</code> activity and by tenant-facing
        health badges.
      </>
    ),
    description:
      'Contracts must exist before publish. Each one becomes a durable record that Temporal evaluates during instantiation and on every run event. No fake "passed" gates — thresholds are explicit and checkable.',
    number: 4,
    screen: <MetricContractsScreen />,
    slug: "04-define-metric-contracts",
    title: "Define metric contracts",
  },
  {
    annotation: (
      <>
        Primitive: <code>accelerator.solution.publish_release</code> writes <code>solution_releases</code>, calls{" "}
        <code>accelerator.release.bind_graph</code> to lock the release graph, then enqueues{" "}
        <code>accelerator.solution.start_instantiation</code> on the Temporal task queue.
      </>
    ),
    description:
      "Publishing is an explicit step with a diff against the previous release and a real readiness checklist. Only when every required gate passes does the publish button enable.",
    number: 5,
    screen: <ReleaseReviewScreen />,
    slug: "05-review-release",
    title: "Review the release",
  },
  {
    annotation: (
      <>
        Workflow: <code>accelerator.workflow.solution_instantiation</code>. Activities write to{" "}
        <code>solution_run_events</code> and <code>solution_instantiation_runs</code>. Failure on any step pauses the
        workflow and exposes a Signal (<code>replay_requested</code>) without losing prior state.
      </>
    ),
    description:
      "A durable workflow runs through validation, binding, projection materialization, and initial request creation. Every step writes a run event — replayable, queryable, never inferred.",
    number: 6,
    screen: <TemporalRunScreen />,
    slug: "06-temporal-runtime",
    title: "Temporal instantiates the runtime",
  },
  {
    annotation: (
      <>
        Primitive: <code>accelerator.portal.instantiate_solution</code> returns <code>portal_instance_id</code> and
        provisions the tenant-scoped URL. The link is rendered from <code>solution_tenant_bindings.public_url</code>,
        never constructed client-side.
      </>
    ),
    description:
      "Once the run completes, the solution shows as Installed in the superadmin table. A tenant portal URL is provisioned. The superadmin can copy the link or hand off to the tenant.",
    number: 7,
    screen: <InstalledSolutionScreen />,
    slug: "07-solution-installed",
    title: "Solution installed — share the link",
  },
  {
    annotation: (
      <>
        Tenant route: <code>/[tenantSlug]/dashboard/solutions</code> reads runtime through{" "}
        <code>accelerator.snapshot.read_runtime</code>. No builder code is imported here — tests enforce that the tenant
        bundle cannot mutate <code>solution_drafts</code>.
      </>
    ),
    description: (
      <>
        When a Cedar Trust member visits the link, they see the installed runtime — no builder chrome, no superadmin
        context. The same blocks that were composed in step 3, now rendering against live{" "}
        <code>snapshot.read_runtime</code> data.
      </>
    ),
    number: 8,
    screen: <TenantRuntimeScreen />,
    slug: "08-member-portal",
    title: "Member opens the portal",
  },
];

export const firstSolutionsWalkthroughStep = solutionsWalkthroughSteps[0];

export function getSolutionsWalkthroughStep(slug: string) {
  return solutionsWalkthroughSteps.find((step) => step.slug === slug || String(step.number) === slug);
}
