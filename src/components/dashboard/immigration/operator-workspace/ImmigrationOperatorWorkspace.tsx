import Link from "next/link";
import {
  PathwaiFrame,
  PathwaiKicker,
  PathwaiTag,
} from "@/components/pathwai";
import { ImmigrationOperatorWorkspaceControls } from "./ImmigrationOperatorWorkspaceControls";
import { bfnPathwaiStyle } from "@/lib/design-system/pathwai/bfn";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { ImmigrationOperatorWorkspaceSnapshot } from "@/lib/immigration/workspace/service";
import type {
  ImmigrationWorkspaceActivitySummary,
  ImmigrationWorkspaceDocumentSummary,
  ImmigrationWorkspacePersonSummary,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceRequestSummary,
  ImmigrationWorkspaceReviewTaskSummary,
} from "@/lib/immigration/workspace/types";

type ImmigrationOperatorWorkspaceProps = {
  snapshot: ImmigrationOperatorWorkspaceSnapshot;
  initialPortalId?: string | null;
  previewHref?: string | null;
  previewActionLabel?: string | null;
};

const theme = bfnPathwaiStyle;

function formatDate(value: string | null | undefined, mode: "date" | "dateTime" = "date") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-CA", mode === "date"
    ? {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    : {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}

function formatSourceTables(value: readonly string[]) {
  return value.join(" · ");
}

export function ImmigrationOperatorWorkspace(props: ImmigrationOperatorWorkspaceProps) {
  const queue = props.snapshot.queue;
  const detail = props.snapshot.detail;
  const canonicalData = props.snapshot.canonicalData ?? null;

  return (
    <div
      className="min-h-screen px-4 py-6 md:px-6 md:py-8"
      style={{
        background: "linear-gradient(180deg, #f7f9fc 0%, #eef3f8 100%)",
      }}
    >
      <div className="mx-auto grid max-w-[1580px] gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 16, alignSelf: "start" }}>
          <PathwaiKicker
            label="Matter queue"
            detail={`${queue.length} active matter${queue.length === 1 ? "" : "s"}`}
            theme={theme}
            detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 22 }}
          />
          <div className="grid gap-3">
            {queue.map((item) => (
              <PathwaiFrame
                key={item.matterId}
                tone="soft"
                style={{
                  padding: 14,
                  display: "grid",
                  gap: 8,
                  background: item.portalId === props.initialPortalId ? "rgba(4, 71, 255, 0.06)" : undefined,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div style={{ color: theme.palette.text, ...T.cardBody }}>{item.title}</div>
                  <PathwaiTag tone={item.pendingReviewCount > 0 ? "warning" : "neutral"} theme={theme}>
                    {item.currentStageLabel}
                  </PathwaiTag>
                </div>
                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                  {item.clientName ?? "Client not set"} · {item.macroStageLabel}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Open</div>
                    <div style={{ color: theme.palette.text, ...T.cardBody }}>{item.openRequestCount}</div>
                  </div>
                  <div>
                    <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Review</div>
                    <div style={{ color: theme.palette.text, ...T.cardBody }}>{item.pendingReviewCount}</div>
                  </div>
                  <div>
                    <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Risk</div>
                    <div style={{ color: theme.palette.text, ...T.cardBody }}>{item.riskStatus}</div>
                  </div>
                </div>
                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                  Deadline {formatDate(item.nextDeadline) ?? "not set"} · Activity {formatDate(item.lastActivityAt, "dateTime") ?? "not captured"}
                </div>
              </PathwaiFrame>
            ))}
          </div>
        </PathwaiFrame>

        <div className="grid gap-5">
          <PathwaiFrame tone="surface" style={{ padding: 22, display: "grid", gap: 18 }}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div style={{ display: "grid", gap: 12 }}>
                <div className="flex flex-wrap items-center gap-3">
                  <PathwaiTag tone="neutral" theme={theme}>Operator workspace</PathwaiTag>
                  {detail ? (
                    <PathwaiTag tone="accent" theme={theme}>
                      {detail.workspace.stageSummary.activeLabel}
                    </PathwaiTag>
                  ) : null}
                </div>
                <div style={{ color: theme.palette.text, ...T.sectionTitle, fontSize: "clamp(30px, 3vw, 42px)" }}>
                  {detail?.workspace.matter.displayName ?? "Immigration matter"}
                </div>
                <div style={{ color: theme.palette.textMuted, ...T.sectionBody, maxWidth: 860 }}>
                  {detail?.workspace.matter.summary
                    ?? "This operator surface keeps requests, documents, review tasks, and family state inside the same matter-native ledger."}
                </div>
              </div>
              {props.previewHref && props.previewActionLabel ? (
                <Link
                  href={props.previewHref}
                  style={{
                    alignSelf: "flex-start",
                    padding: "12px 16px",
                    borderRadius: theme.radius.control,
                    border: `1px solid ${theme.border.subtle}`,
                    background: theme.palette.surfaceSoft,
                    color: theme.palette.text,
                    textDecoration: "none",
                    ...T.buttonLabel,
                  }}
                >
                  {props.previewActionLabel}
                </Link>
              ) : null}
            </div>
          </PathwaiFrame>

          {detail ? (
            <>
              <ImmigrationOperatorWorkspaceControls
                portalId={props.initialPortalId ?? null}
                workspace={detail.workspace}
                availableBlueprints={props.snapshot.availableBlueprints}
              />

              <div className="grid gap-5 lg:grid-cols-2">
                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Request board"
                    detail={`${detail.workspace.requests.filter((request: ImmigrationWorkspaceRequestSummary) => request.status !== "done").length} open request${detail.workspace.requests.filter((request: ImmigrationWorkspaceRequestSummary) => request.status !== "done").length === 1 ? "" : "s"}`}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3">
                    {detail.workspace.requests.map((request: ImmigrationWorkspaceRequestSummary) => (
                      <PathwaiFrame key={request.id} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                        <div className="flex items-start justify-between gap-3">
                          <div style={{ color: theme.palette.text, ...T.cardBody }}>{request.title}</div>
                          <PathwaiTag tone={request.status === "done" ? "success" : request.blocking ? "warning" : "neutral"} theme={theme}>
                            {request.status.replace(/_/g, " ")}
                          </PathwaiTag>
                        </div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {request.kind.replace(/_/g, " ")} · {request.priority} priority
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          Due {formatDate(request.dueAt) ?? "not set"}
                        </div>
                      </PathwaiFrame>
                    ))}
                  </div>
                </PathwaiFrame>

                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Document review"
                    detail={`${detail.workspace.documents.length} tracked document${detail.workspace.documents.length === 1 ? "" : "s"}`}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3">
                    {detail.workspace.documents.map((document: ImmigrationWorkspaceDocumentSummary) => (
                      <PathwaiFrame key={document.id} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div style={{ color: theme.palette.text, ...T.cardBody }}>{document.label}</div>
                            <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                              {document.personLabel ?? "Matter-wide"}
                              {document.uploadedVia ? ` · ${document.uploadedVia}` : ""}
                            </div>
                          </div>
                          <PathwaiTag tone={document.reviewStatus === "approved" ? "success" : document.reviewStatus === "review_needed" ? "warning" : "neutral"} theme={theme}>
                            {document.reviewStatus}
                          </PathwaiTag>
                        </div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {document.classification.replace(/_/g, " ")} · {document.uploadStatus}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          Outcome {document.processingOutcome?.replace(/_/g, " ") ?? "pending"} · {document.extractedFieldCount ?? 0} extracted
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          Updated {formatDate(document.updatedAt, "dateTime") ?? "recently"}
                        </div>
                      </PathwaiFrame>
                    ))}
                  </div>
                </PathwaiFrame>
              </div>

              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Family graph"
                    detail={`${detail.workspace.people.length} person case graph`}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3 md:grid-cols-2">
                    {detail.workspace.people.map((person: ImmigrationWorkspacePersonSummary) => (
                      <PathwaiFrame key={person.id} tone="soft" style={{ padding: 14, display: "grid", gap: 8 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{person.displayName}</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {person.relationshipLabel ?? person.roleKey.replace(/_/g, " ")}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {person.checklistProgress.uploadedCount}/{person.checklistProgress.requiredCount} uploaded · {person.checklistProgress.openRequestCount} open requests
                        </div>
                      </PathwaiFrame>
                    ))}
                  </div>
                </PathwaiFrame>

                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Review tasks"
                    detail={`${detail.workspace.reviewTasks.filter((task: ImmigrationWorkspaceReviewTaskSummary) => task.status !== "resolved").length} active`}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3">
                    {detail.workspace.reviewTasks.length > 0 ? detail.workspace.reviewTasks.map((task: ImmigrationWorkspaceReviewTaskSummary) => (
                      <PathwaiFrame key={task.id} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{task.title}</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>{task.summary}</div>
                        <div className="flex gap-2">
                          <PathwaiTag tone={task.status === "resolved" ? "success" : "warning"} theme={theme}>
                            {task.status}
                          </PathwaiTag>
                          <PathwaiTag tone="neutral" theme={theme}>
                            {task.priority}
                          </PathwaiTag>
                        </div>
                      </PathwaiFrame>
                    )) : (
                      <PathwaiFrame tone="soft" style={{ padding: 14 }}>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          No review tasks are open for this matter right now.
                        </div>
                      </PathwaiFrame>
                    )}
                  </div>
                </PathwaiFrame>
              </div>

              {canonicalData ? (
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                  <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                    <PathwaiKicker
                      label="Case data contract"
                      detail={`${canonicalData.caseIdentity.people.length} people · ${canonicalData.workflow.requestCount} workflow asks`}
                      theme={theme}
                      detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                    />
                    <div className="grid gap-3 md:grid-cols-2">
                      <PathwaiFrame tone="soft" style={{ padding: 14, display: "grid", gap: 8 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>Case identity</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          Matter {canonicalData.caseIdentity.matterId} · portal {canonicalData.caseIdentity.portalId}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {canonicalData.caseIdentity.currentMacroStageKey} / {canonicalData.caseIdentity.currentStageKey}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {formatSourceTables(canonicalData.caseIdentity.sourceTables)}
                        </div>
                      </PathwaiFrame>

                      <PathwaiFrame tone="soft" style={{ padding: 14, display: "grid", gap: 8 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>Workflow and asks</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {canonicalData.workflow.requestGroupCount} groups · {canonicalData.workflow.openRequestCount} open
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          Forms {canonicalData.workflow.requestSurfaceCounts.form} · Docs {canonicalData.workflow.requestSurfaceCounts.documents} · Info {canonicalData.workflow.requestSurfaceCounts.info}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {formatSourceTables(canonicalData.workflow.sourceTables)}
                        </div>
                      </PathwaiFrame>

                      <PathwaiFrame tone="soft" style={{ padding: 14, display: "grid", gap: 8 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>Evidence and review</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {canonicalData.evidence.publishedDocumentCount} published docs · {canonicalData.evidence.documentRecordCount} records
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {canonicalData.evidence.reviewTaskCount} review tasks · {canonicalData.evidence.openReviewTaskCount} active
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {formatSourceTables(canonicalData.evidence.sourceTables)}
                        </div>
                      </PathwaiFrame>

                      <PathwaiFrame tone="soft" style={{ padding: 14, display: "grid", gap: 8 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>Operator experience</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {canonicalData.operatorExperience.operatorNoteCount} notes · {canonicalData.operatorExperience.activityEventCount} events
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {canonicalData.operatorExperience.appointmentCount} appointments · {canonicalData.operatorExperience.widgetLedgerCount} widget ledger rows
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {formatSourceTables(canonicalData.operatorExperience.sourceTables)}
                        </div>
                      </PathwaiFrame>
                    </div>
                  </PathwaiFrame>

                  <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                    <PathwaiKicker
                      label="Smart intake canonical state"
                      detail={`${canonicalData.smartIntakes.requestCount} intake request${canonicalData.smartIntakes.requestCount === 1 ? "" : "s"}`}
                      theme={theme}
                      detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <PathwaiFrame tone="soft" style={{ padding: 12, display: "grid", gap: 4 }}>
                        <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Catalog</div>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{canonicalData.smartIntakes.fieldCatalogVersion}</div>
                      </PathwaiFrame>
                      <PathwaiFrame tone="soft" style={{ padding: 12, display: "grid", gap: 4 }}>
                        <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Fields</div>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{canonicalData.smartIntakes.fieldCount}</div>
                      </PathwaiFrame>
                      <PathwaiFrame tone="soft" style={{ padding: 12, display: "grid", gap: 4 }}>
                        <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Submissions</div>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{canonicalData.smartIntakes.submissionCount}</div>
                      </PathwaiFrame>
                      <PathwaiFrame tone="soft" style={{ padding: 12, display: "grid", gap: 4 }}>
                        <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>Render runs</div>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{canonicalData.smartIntakes.renderRunCount}</div>
                      </PathwaiFrame>
                    </div>
                    <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                      Compiler versions: {canonicalData.smartIntakes.compilerVersions.length > 0 ? canonicalData.smartIntakes.compilerVersions.join(", ") : "No compiled Smart Intake questionnaire attached yet."}
                    </div>
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      {formatSourceTables(canonicalData.smartIntakes.sourceTables)}
                    </div>
                    <div className="grid gap-3">
                      {canonicalData.smartIntakes.requests.slice(0, 4).map((request) => (
                        <PathwaiFrame key={request.requestId} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                          <div className="flex items-start justify-between gap-3">
                            <div style={{ color: theme.palette.text, ...T.cardBody }}>{request.title}</div>
                            <div className="flex flex-wrap gap-2">
                              <PathwaiTag tone={request.flaggedCount > 0 ? "warning" : request.requestStatus === "done" ? "success" : "neutral"} theme={theme}>
                                Intake {request.smartIntakeStatus}
                              </PathwaiTag>
                              <PathwaiTag tone={request.formGenerationStatus === "ready_with_warnings" || request.formGenerationStatus === "stale" ? "warning" : request.formGenerationStatus === "ready" ? "success" : "neutral"} theme={theme}>
                                Forms {request.formGenerationStatus}
                              </PathwaiTag>
                            </div>
                          </div>
                          <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                            {request.questionCount} canonical question{request.questionCount === 1 ? "" : "s"} · {request.formTemplateVersionIds.length} form version{request.formTemplateVersionIds.length === 1 ? "" : "s"}
                          </div>
                          <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                            Last submission {formatDate(request.latestSubmittedAt, "dateTime") ?? "not submitted"} · flagged {request.flaggedCount}
                          </div>
                          <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                            Current generation {request.currentGenerationRunId ?? "not created"} · warnings {request.latestGenerationWarningCount}
                          </div>
                        </PathwaiFrame>
                      ))}
                      {canonicalData.smartIntakes.requests.length === 0 ? (
                        <PathwaiFrame tone="soft" style={{ padding: 14 }}>
                          <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                            No Smart Intake request is attached to this case yet.
                          </div>
                        </PathwaiFrame>
                      ) : null}
                    </div>
                    {canonicalData.smartIntakes.canonicalFields.length > 0 ? (
                      <div className="grid gap-3">
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>Canonical fields in use</div>
                        <div className="grid gap-2">
                          {canonicalData.smartIntakes.canonicalFields.slice(0, 6).map((field) => (
                            <PathwaiFrame key={field.path} tone="soft" style={{ padding: 12, display: "grid", gap: 4 }}>
                              <div style={{ color: theme.palette.text, ...T.pageSummary }}>{field.path}</div>
                              <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                                {field.label}
                              </div>
                              <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                                {field.requestIds.length} request link{field.requestIds.length === 1 ? "" : "s"} · {field.flaggedThreadCount} flagged thread{field.flaggedThreadCount === 1 ? "" : "s"}
                              </div>
                            </PathwaiFrame>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </PathwaiFrame>
                </div>
              ) : null}

              <div className="grid gap-5 lg:grid-cols-2">
                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Stage timeline"
                    detail={detail.workspace.stageSummary.activeLabel}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3">
                    {detail.workspace.stageCatalog.map((stage: ImmigrationWorkspacePublicSnapshot["workspace"]["stageCatalog"][number]) => (
                      <PathwaiFrame key={stage.key} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                        <div className="flex items-start justify-between gap-3">
                          <div style={{ color: theme.palette.text, ...T.cardBody }}>{stage.label}</div>
                          <PathwaiTag tone={stage.status === "complete" ? "success" : stage.status === "active" ? "accent" : "neutral"} theme={theme}>
                            {stage.status}
                          </PathwaiTag>
                        </div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {stage.macroStageKey} · target {formatDate(stage.targetDate) ?? "not set"}
                        </div>
                      </PathwaiFrame>
                    ))}
                  </div>
                </PathwaiFrame>

                <PathwaiFrame tone="surface" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <PathwaiKicker
                    label="Recent activity"
                    detail={`${detail.workspace.activity.length} logged event${detail.workspace.activity.length === 1 ? "" : "s"}`}
                    theme={theme}
                    detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
                  />
                  <div className="grid gap-3">
                    {detail.workspace.activity.map((event: ImmigrationWorkspaceActivitySummary) => (
                      <PathwaiFrame key={event.id} tone="soft" style={{ padding: 14, display: "grid", gap: 6 }}>
                        <div style={{ color: theme.palette.text, ...T.cardBody }}>{event.summary}</div>
                        <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                          {event.actorType} · {event.eventType.replace(/_/g, " ")}
                        </div>
                        <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                          {formatDate(event.createdAt, "dateTime") ?? "Just now"}
                        </div>
                      </PathwaiFrame>
                    ))}
                  </div>
                </PathwaiFrame>
              </div>
            </>
          ) : (
            <PathwaiFrame tone="surface" style={{ padding: 20 }}>
              <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                No immigration matter detail is available for this queue item yet.
              </div>
            </PathwaiFrame>
          )}
        </div>
      </div>
    </div>
  );
}
