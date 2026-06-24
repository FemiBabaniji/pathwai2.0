import { Suspense, use } from "react";
import {
  AcceleratorWorkspaceTableSearchField,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import {
  buildAcceleratorRecordDetailViewModel,
  type AcceleratorRecordDetail,
  type AcceleratorRecordSearchResults,
  type AcceleratorRecordsWorkspacePageData,
} from "@/lib/accelerator/workspace-pages/records-data";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";
import { resolveEnabledAcceleratorWorkspacePageHref } from "@/lib/accelerator/workspace-pages";

export function AcceleratorRecordsWorkspacePageView({
  data,
  tenantSlug,
  workspace,
}: {
  data: AcceleratorRecordsWorkspacePageData;
  tenantSlug: string;
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  const askHref = resolveEnabledAcceleratorWorkspacePageHref({
    enabledPages: workspace.productConfig.enabledPages,
    pageKey: "ask",
    href: workspace.workspacePaths.ask,
  });

  return (
    <main className="min-h-screen bg-[#F7F4EE] px-6 py-8 text-[#201E1B]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="rounded-3xl border border-black/5 bg-white/90 px-6 py-5 shadow-sm">
          <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Records</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#171411]">
            Canonical records for {workspace.tenant.name}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#5C5346]">
            Search profile and venture records, inspect current canonical state, review recent evidence, and use the APIs under
            <code className="mx-1 rounded bg-[#F3EEE4] px-1.5 py-0.5 text-[12px]">/api/accelerator/records/*</code>
            for CRUD, evidence, review, and crawl operations.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            {askHref ? (
              <a className="rounded-full border border-black/10 bg-[#FBF8F2] px-3 py-1.5 hover:bg-[#F4EBD9]" href={askHref}>
                Ask workspace
              </a>
            ) : null}
            <a className="rounded-full border border-black/10 bg-[#FBF8F2] px-3 py-1.5 hover:bg-[#F4EBD9]" href={workspace.workspacePaths.dashboard}>
              Operator dashboard
            </a>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-black/5 bg-white/90 p-5 shadow-sm">
            <form className="space-y-3" action={`/${tenantSlug}/dashboard/records`}>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-[#8B7758]" htmlFor="record-search">
                Search
              </label>
              <div className="grid gap-3">
                <AcceleratorWorkspaceTableSearchField
                  id="record-search"
                  name="q"
                  defaultValue={data.searchQuery ?? ""}
                  placeholder="Profile, venture, cohort, stage..."
                  style={{ width: "100%" }}
                />
                <button
                  type="submit"
                  className="w-full rounded-[6px] bg-[#1F1A13] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#2D2418]"
                >
                  Search records
                </button>
              </div>
            </form>

            <Suspense fallback={<RecordsListLoading />}>
              <AcceleratorRecordsResultsList
                resultsPromise={data.resultsPromise}
                searchQuery={data.searchQuery}
                selectedFounderIdPromise={data.selectedFounderIdPromise}
                tenantSlug={tenantSlug}
              />
            </Suspense>
          </aside>

          <Suspense fallback={<RecordsDetailLoading />}>
            <AcceleratorRecordsDetail detailPromise={data.detailPromise} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

function AcceleratorRecordsResultsList({
  resultsPromise,
  searchQuery,
  selectedFounderIdPromise,
  tenantSlug,
}: {
  resultsPromise: Promise<AcceleratorRecordSearchResults>;
  searchQuery: string | null;
  selectedFounderIdPromise: Promise<string | null>;
  tenantSlug: string;
}) {
  const results = use(resultsPromise);
  const selectedFounderId = use(selectedFounderIdPromise);

  return (
    <div className="mt-6 space-y-3">
      {results.map((result) => (
        <a
          key={`${result.portalId ?? result.founderId ?? result.ventureId}`}
          href={`/${tenantSlug}/dashboard/records?${new URLSearchParams({
            ...(searchQuery ? { q: searchQuery } : {}),
            ...(result.founderId ? { recordId: result.founderId } : {}),
          }).toString()}`}
          className={`block rounded-2xl border px-4 py-3 transition ${
            result.founderId === selectedFounderId
              ? "border-[#CCB07A] bg-[#F9F2E3]"
              : "border-black/8 bg-[#FCFBF8] hover:bg-[#F7F2EA]"
          }`}
        >
          <div className="text-sm font-medium text-[#181511]">
            {result.startupName ?? "Unnamed venture"}
          </div>
          <div className="mt-1 text-xs text-[#62594E]">
            {result.founderName ?? "Profile owner unknown"}
            {result.stage ? ` - ${result.stage}` : ""}
            {result.cohort ? ` - ${result.cohort}` : ""}
          </div>
          <div className="mt-2 text-[11px] text-[#8A7F70]">
            {result.pendingProposalCount} pending proposal{result.pendingProposalCount === 1 ? "" : "s"}{" / "}
            {result.recentEvidenceCount} evidence item{result.recentEvidenceCount === 1 ? "" : "s"}
          </div>
        </a>
      ))}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 bg-[#FCFBF8] px-4 py-5 text-sm text-[#73695A]">
          No records matched this search.
        </div>
      ) : null}
    </div>
  );
}

function AcceleratorRecordsDetail({
  detailPromise,
}: {
  detailPromise: Promise<AcceleratorRecordDetail>;
}) {
  const detail = use(detailPromise);
  const detailView = buildAcceleratorRecordDetailViewModel(detail);

  return (
    <section className="space-y-6">
      {detail ? (
        <>
          <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
            <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Canonical Snapshot</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#171411]">
              {detail.venture?.displayName ?? "Unnamed venture"}
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#4E463B]">
              {detailView.canonicalSummary || "No canonical record summary is available yet."}
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Current JSON</div>
              <pre className="mt-3 overflow-x-auto rounded-2xl bg-[#14110D] p-4 text-xs leading-6 text-[#F8F3EA]">
                {JSON.stringify({
                  founder: detail.founder?.current?.currentJson ?? null,
                  venture: detail.venture?.current?.currentJson ?? null,
                  program: detail.program?.currentJson ?? null,
                  relationship: detail.relationship?.currentJson ?? null,
                }, null, 2)}
              </pre>
            </div>

            <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Evidence And Proposals</div>
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-[#FBF7EF] p-4 text-xs leading-6 text-[#453C31]">
                {detailView.evidenceSummary || "No record evidence or proposals are available yet."}
              </pre>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Accepted Mutations</div>
              <div className="mt-3 space-y-3">
                {detail.acceptedMutations.slice(0, 12).map((mutation) => (
                  <div key={mutation.id} className="rounded-2xl border border-black/8 bg-[#FCFBF8] px-4 py-3">
                    <div className="text-sm font-medium text-[#1B1712]">{mutation.fieldPath}</div>
                    <div className="mt-1 text-xs text-[#72695B]">
                      {mutation.mutationSource}{" / "}{mutation.appliedAt ?? mutation.createdAt ?? "unknown time"}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-[#8B7758]">Crawl Sources</div>
              <div className="mt-3 space-y-3">
                {detail.crawlSources.map((source) => (
                  <div key={source.id} className="rounded-2xl border border-black/8 bg-[#FCFBF8] px-4 py-3">
                    <div className="text-sm font-medium text-[#1B1712]">{source.label}</div>
                    <div className="mt-1 break-all text-xs text-[#72695B]">{source.sourceUrl}</div>
                    <div className="mt-1 text-[11px] text-[#8A7F70]">
                      {source.sourceScope}{" / "}{source.status}{" / "}last crawled {source.lastCrawledAt ?? "never"}
                    </div>
                  </div>
                ))}
                {detail.crawlSources.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/10 bg-[#FCFBF8] px-4 py-5 text-sm text-[#73695A]">
                    No bounded crawl sources are registered yet.
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-black/10 bg-white/80 px-6 py-10 text-sm text-[#6E6457] shadow-sm">
          No record is selected yet.
        </div>
      )}
    </section>
  );
}

function RecordsListLoading() {
  return (
    <div className="mt-6 space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="rounded-2xl border border-black/8 bg-[#FCFBF8] px-4 py-3">
          <div className="h-4 w-36 animate-pulse rounded-full bg-[#ECE8DF]" />
          <div className="mt-2 h-3 w-48 animate-pulse rounded-full bg-[#F0EDE6]" />
          <div className="mt-3 h-3 w-40 animate-pulse rounded-full bg-[#F5F2EA]" />
        </div>
      ))}
    </div>
  );
}

function RecordsDetailLoading() {
  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
        <div className="h-3 w-28 animate-pulse rounded-full bg-[#ECE8DF]" />
        <div className="mt-4 h-8 w-64 animate-pulse rounded-full bg-[#EFECE4]" />
        <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-[#F5F2EA]" />
        <div className="mt-2 h-3 w-[84%] animate-pulse rounded-full bg-[#F5F2EA]" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="rounded-3xl border border-black/5 bg-white/90 p-6 shadow-sm">
            <div className="h-3 w-24 animate-pulse rounded-full bg-[#ECE8DF]" />
            <div className="mt-4 h-48 animate-pulse rounded-2xl bg-[#F5F2EA]" />
          </div>
        ))}
      </div>
    </section>
  );
}
