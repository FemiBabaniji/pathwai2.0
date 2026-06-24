import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { buildSuperAdminPortalAppFactoryTestRun } from "@/lib/accelerator/platform/super-admin-portal-app-test-route";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AcceleratorSuperAdminAppFactoryDevRoute() {
  if (!canUseDevRoute()) notFound();

  const run = await buildSuperAdminPortalAppFactoryTestRun({
    generatedAt: "2026-05-17T12:00:00.000Z",
    tenantName: "Route Test Tenant",
  });
  const artifact = run.localHarnessPersistenceProof.appArtifacts[0];

  return (
    <main style={styles.shell}>
      <section style={styles.header}>
        <div>
          <p style={styles.eyebrow}>Dev test route</p>
          <h1 style={styles.title}>Superadmin portal app factory</h1>
          <p style={styles.summary}>
            Local harness dry run for creating a demo tenant shape, building a portal design, and generating a non-production app preview.
          </p>
        </div>
        <div style={styles.actions}>
          <a href="/admin/accelerator/solutions" style={styles.primaryLink}>Superadmin</a>
          <a href="/api/dev/accelerator/superadmin-app-factory" style={styles.secondaryLink}>JSON run</a>
        </div>
      </section>

      <section style={styles.band}>
        <div style={styles.stat}>
          <span style={styles.label}>Tenant</span>
          <strong>{run.tenant.tenantName}</strong>
          <code style={styles.code}>{run.tenant.tenantSlug}</code>
        </div>
        <div style={styles.stat}>
          <span style={styles.label}>Design</span>
          <strong>{run.solutionDesign.selectedWidgetIds.length} widgets</strong>
          <code style={styles.code}>{run.solutionDesign.solutionSlug}</code>
        </div>
        <div style={styles.stat}>
          <span style={styles.label}>Generated app</span>
          <strong>{run.generatedApp.portalApp.hierarchy.blockCount} blocks</strong>
          <code style={styles.code}>{run.generatedApp.portalApp.appId}</code>
        </div>
      </section>

      <section style={styles.grid}>
        <FlowStep
          index="01"
          title="Open superadmin"
          value={run.navigation.superAdminUrl}
          href={run.navigation.superAdminUrl}
        />
        <FlowStep
          index="02"
          title="Create demo tenant"
          value={run.tenant.createTenantEndpoint}
        />
        <FlowStep
          index="03"
          title="Build portal design"
          value={run.navigation.solutionDesignUrl}
          href={run.navigation.solutionDesignUrl}
        />
        <FlowStep
          index="04"
          title="Generate local harness app"
          value={run.generatedApp.localHarnessOutputs.schema}
        />
      </section>

      <section style={styles.band}>
        <div style={styles.stat}>
          <span style={styles.label}>ZIP artifact</span>
          <strong>{artifact?.archiveMediaType ?? "missing"}</strong>
          <code style={styles.code}>{artifact?.objectStoreKey ?? "no artifact record"}</code>
          <code style={styles.code}>{artifact?.archiveSha256?.slice(0, 16) ?? "no checksum"}</code>
        </div>
        <div style={styles.stat}>
          <span style={styles.label}>Member access jobs</span>
          <strong>{run.localHarnessPersistenceProof.memberAccessJobs.length}</strong>
          <code style={styles.code}>{run.generatedApp.localHarnessOutputs.activityOutputs.memberAccessPlan.accessMode}</code>
        </div>
        <div style={styles.stat}>
          <span style={styles.label}>Shared sync jobs</span>
          <strong>{run.localHarnessPersistenceProof.sharedWidgetSyncJobs.length}</strong>
          <code style={styles.code}>{run.generatedApp.localHarnessOutputs.activityOutputs.sharedWidgetSyncPlan.jobCount} queued</code>
        </div>
      </section>

      <section style={styles.appPreview}>
        <div style={styles.appPreviewSidebar}>
          <p style={styles.eyebrow}>Generated app preview</p>
          <h2 style={styles.appTitle}>{run.solutionDesign.solutionSlug}</h2>
          <p style={styles.summary}>
            This is the member portal app produced by the same superadmin factory run above.
            The preview keeps the runtime hierarchy intact: pages, blocks, subblocks, shared widgets,
            and compact/sidebar/workspace surface contracts.
          </p>
          <div style={styles.previewMeta}>
            <span>{run.generatedApp.portalApp.hierarchy.pages.length} page</span>
            <span>{run.generatedApp.portalApp.hierarchy.blockCount} blocks</span>
            <span>{run.generatedApp.portalApp.hierarchy.subblockCount} subblocks</span>
          </div>
        </div>
        <div style={styles.portalCanvas}>
          {run.generatedApp.portalApp.hierarchy.pages.map((page) => (
            <div key={page.pageId} style={styles.portalPage}>
              <div style={styles.portalPageHeader}>
                <div>
                  <p style={styles.eyebrow}>{page.route}</p>
                  <h3 style={styles.portalPageTitle}>{page.title}</h3>
                </div>
                <span style={styles.memberBadge}>member app</span>
              </div>
              <div style={styles.widgetGrid}>
                {page.blocks.map((block) => (
                  <article key={block.blockId} style={styles.widgetCard}>
                    <div style={styles.widgetIcon}>{block.appCategoryLabel.slice(0, 1).toUpperCase()}</div>
                    <div>
                      <p style={styles.label}>{block.appCategoryLabel}</p>
                      <h4 style={styles.widgetTitle}>{block.widgetId.replace(/_/g, " ")}</h4>
                      <p style={styles.widgetCopy}>
                        {block.surfaces.join(" / ")} surfaces, {block.subblocks.length} contract subblocks.
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={styles.negationPanel}>
        <div>
          <p style={styles.eyebrow}>Negation review</p>
          <h2 style={styles.stepTitle}>What still fails production hardness</h2>
        </div>
        <div style={styles.negationList}>
          {run.generatedApp.activityNegationAudit.blockingWeaknesses.map((weakness) => (
            <article key={weakness.id} style={styles.negationItem}>
              <strong>{weakness.id}</strong>
              <p style={styles.summary}>{weakness.weakness}</p>
              <code style={styles.code}>{weakness.requiredFix}</code>
            </article>
          ))}
        </div>
      </section>

      <pre style={styles.pre}>{JSON.stringify({
        mode: run.mode,
        runtimeMode: run.runtimeMode,
        productionReady: run.productionReady,
        tenant: run.tenant,
        navigation: run.navigation,
        temporalActivities: run.temporalPlan.activities,
        archivePromotion: run.generatedApp.archivePromotion.archive,
        persistedCounts: run.generatedApp.localHarnessOutputs.persistedCounts,
      }, null, 2)}</pre>
    </main>
  );
}

function FlowStep(args: {
  href?: string;
  index: string;
  title: string;
  value: string;
}) {
  return (
    <article style={styles.step}>
      <span style={styles.stepIndex}>{args.index}</span>
      <h2 style={styles.stepTitle}>{args.title}</h2>
      {args.href ? (
        <a href={args.href} style={styles.stepLink}>{args.value}</a>
      ) : (
        <code style={styles.code}>{args.value}</code>
      )}
    </article>
  );
}

function canUseDevRoute() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_ACCELERATOR_DEV_ROUTES === "true";
}

const styles = {
  actions: {
    alignItems: "center",
    display: "flex",
    gap: 8,
  },
  appPreview: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    display: "grid",
    gap: 0,
    gridTemplateColumns: "320px minmax(0, 1fr)",
    overflow: "hidden",
  },
  appPreviewSidebar: {
    borderRight: "1px solid rgba(0,0,0,0.08)",
    padding: 22,
  },
  appTitle: {
    fontSize: 22,
    letterSpacing: 0,
    lineHeight: 1.15,
    margin: "0 0 10px",
  },
  band: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    display: "grid",
    gap: 1,
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    overflow: "hidden",
  },
  code: {
    color: "#6b6a65",
    display: "block",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
    marginTop: 6,
    overflowWrap: "anywhere",
  },
  eyebrow: {
    color: "#7a7974",
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.08em",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
  },
  grid: {
    display: "grid",
    gap: 12,
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
  memberBadge: {
    background: "#1a1a19",
    borderRadius: 999,
    color: "#ffffff",
    fontSize: 11,
    fontWeight: 600,
    padding: "5px 9px",
  },
  negationItem: {
    background: "#fff8f1",
    border: "1px solid rgba(186, 117, 23, 0.24)",
    borderRadius: 8,
    padding: 14,
  },
  negationList: {
    display: "grid",
    gap: 10,
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  negationPanel: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    display: "grid",
    gap: 16,
    padding: 20,
  },
  header: {
    alignItems: "flex-start",
    display: "flex",
    justifyContent: "space-between",
    gap: 24,
  },
  label: {
    color: "#8a8984",
    display: "block",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.06em",
    marginBottom: 8,
    textTransform: "uppercase" as const,
  },
  pre: {
    background: "#1f1f1d",
    borderRadius: 8,
    color: "#f7f7f2",
    fontSize: 12,
    lineHeight: 1.6,
    margin: 0,
    overflow: "auto",
    padding: 18,
  },
  previewMeta: {
    color: "#6b6a65",
    display: "flex",
    flexDirection: "column" as const,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
    gap: 6,
    marginTop: 18,
  },
  primaryLink: {
    background: "#1a1a19",
    borderRadius: 6,
    color: "#ffffff",
    fontSize: 13,
    fontWeight: 600,
    padding: "9px 12px",
    textDecoration: "none",
  },
  portalCanvas: {
    background: "#f2f1ed",
    padding: 18,
  },
  portalPage: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    padding: 18,
  },
  portalPageHeader: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 16,
  },
  portalPageTitle: {
    fontSize: 20,
    letterSpacing: 0,
    lineHeight: 1.15,
    margin: 0,
  },
  secondaryLink: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.12)",
    borderRadius: 6,
    color: "#1a1a19",
    fontSize: 13,
    fontWeight: 600,
    padding: "8px 12px",
    textDecoration: "none",
  },
  shell: {
    background: "#f2f1ed",
    color: "#1a1a19",
    display: "flex",
    flexDirection: "column" as const,
    gap: 18,
    minHeight: "100vh",
    padding: 32,
  },
  stat: {
    background: "#ffffff",
    minWidth: 0,
    padding: 18,
  },
  widgetCard: {
    alignItems: "flex-start",
    background: "#fafaf8",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    display: "flex",
    gap: 12,
    minWidth: 0,
    padding: 14,
  },
  widgetCopy: {
    color: "#6b6a65",
    fontSize: 12,
    lineHeight: 1.5,
    margin: 0,
  },
  widgetGrid: {
    display: "grid",
    gap: 10,
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  widgetIcon: {
    alignItems: "center",
    background: "#1a1a19",
    borderRadius: 8,
    color: "#ffffff",
    display: "flex",
    flexShrink: 0,
    fontSize: 13,
    fontWeight: 700,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  widgetTitle: {
    fontSize: 15,
    lineHeight: 1.2,
    margin: "0 0 5px",
    textTransform: "capitalize" as const,
  },
  step: {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.08)",
    borderRadius: 8,
    minWidth: 0,
    padding: 16,
  },
  stepIndex: {
    color: "#8a8984",
    display: "block",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 11,
    marginBottom: 16,
  },
  stepLink: {
    color: "#185fa5",
    display: "block",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
    overflowWrap: "anywhere" as const,
    textDecoration: "none",
  },
  stepTitle: {
    fontSize: 15,
    margin: "0 0 8px",
  },
  summary: {
    color: "#6b6a65",
    fontSize: 14,
    lineHeight: 1.55,
    margin: 0,
    maxWidth: 620,
  },
  title: {
    fontSize: 30,
    letterSpacing: 0,
    lineHeight: 1.1,
    margin: "0 0 8px",
  },
} satisfies Record<string, CSSProperties>;
