"use client";

import type { ReactNode } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  CircleDollarSign,
  Clock3,
  FileText,
  FileUp,
  MessageSquare,
  Sparkles,
  Target,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { PortalDocumentsDefault } from "@/components/portal-system/PortalDocumentsDefault";
import {
  PortalDocumentsWorkspaceSurface,
  type DocumentsWorkspaceBranding,
} from "@/components/portal-system/PortalDocumentsWorkspace";
import type { PortalControllerContext } from "@/lib/controller/types";
import type {
  PortalPageRendererKey,
  PortalWidgetDefinition,
} from "@/lib/portal-system/types";
import type { PortalDocumentsRenderEntry } from "@/lib/portal-system/documents";
import type { PortalShellRendererKey } from "@/lib/portal-system/surface-contract";
import type {
  ImmigrationWorkspaceCard,
  ImmigrationWorkspaceDrillTarget,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestSummary,
} from "@/lib/immigration/workspace/types";

type ImmigrationWorkspacePerson = ImmigrationWorkspacePublicSnapshot["workspace"]["people"][number];
type ImmigrationWorkspaceRequestGroup = NonNullable<ImmigrationWorkspacePublicSnapshot["workspace"]["requestGroups"]>[number];
export type ImmigrationWorkspacePageRendererKey = Extract<
  PortalPageRendererKey,
  "documents_workspace" | "appointment_scheduler_workspace"
>;

export type ImmigrationWorkspaceCardRenderContext = {
  snapshot: ImmigrationWorkspacePublicSnapshot;
  workspace: ImmigrationWorkspacePublicSnapshot["workspace"];
  documentsWidget: PortalDocumentsRenderEntry;
  currentFamilyMemberId: string | null;
  setCurrentFamilyMemberId: (personId: string) => void;
  subjectPerson: ImmigrationWorkspacePerson | null;
  requestGroups: readonly ImmigrationWorkspaceRequestGroup[];
  openCard: (card: ImmigrationWorkspaceCard) => void;
  formatDate: (value: string | null | undefined, mode?: "date" | "dateTime") => string | null;
  formatLabel: (value: string | null | undefined) => string | null;
};

export type ImmigrationWorkspacePageRenderContext = {
  activePageCard: ImmigrationWorkspaceCard;
  workspace: ImmigrationWorkspacePublicSnapshot["workspace"];
  documentsWidget: PortalDocumentsRenderEntry;
  documentsWorkspaceBranding: DocumentsWorkspaceBranding;
  documentsHeaderActions?: ReactNode;
  documentsOverlay?: ReactNode;
  controllerContext?: PortalControllerContext | null;
  workspaceSubjectLabel: string;
  closePage: () => void;
  bookingAppointment: ImmigrationWorkspacePublicSnapshot["workspace"]["appointments"][number] | null;
  bookingCard: ImmigrationWorkspaceCard | null;
  bookingStartsAt: string;
  setBookingStartsAt: (value: string) => void;
  bookingLocationLabel: string;
  setBookingLocationLabel: (value: string) => void;
  bookingHostName: string;
  setBookingHostName: (value: string) => void;
  pendingActionId: string | null;
  submitBookingAction: (status: "confirmed" | "reschedule_requested") => Promise<void>;
  formatDate: (value: string | null | undefined, mode?: "date" | "dateTime") => string | null;
  formatLabel: (value: string | null | undefined) => string | null;
};

export type PortalCardWidgetRenderer = (args: {
  card: ImmigrationWorkspaceCard;
  canDrill: boolean;
  Icon: LucideIcon;
  context: ImmigrationWorkspaceCardRenderContext;
}) => ReactNode;

export type PortalPageWidgetRenderer = (args: {
  card: ImmigrationWorkspaceCard;
  context: ImmigrationWorkspacePageRenderContext;
}) => ReactNode;

export type ImmigrationWorkspaceDrillRenderContext = {
  snapshot: ImmigrationWorkspacePublicSnapshot;
  workspace: ImmigrationWorkspacePublicSnapshot["workspace"];
  subjectPerson: ImmigrationWorkspacePerson | null;
  activeRequest: ImmigrationWorkspaceRequestSummary | null;
  activeRequestPrefillSummary: {
    unansweredCount: number;
    suggestedCount: number;
    confirmedCount: number;
    conflictCount: number;
  } | null;
  activeRequestQuestionnaireAnswers: Record<string, unknown> | null;
  pendingActionId: string | null;
  feedback: string | null;
  latestChanges?: readonly string[];
  readOnly?: boolean;
  formatDate: (value: string | null | undefined, mode?: "date" | "dateTime") => string | null;
  formatLabel: (value: string | null | undefined) => string | null;
  openTarget: (targetId: string | null | undefined) => void;
  openMessages: () => void;
  openRequests: () => void;
  renderQuestionFields: (
    request: ImmigrationWorkspaceRequestSummary,
    template: ImmigrationWorkspaceQuestionnaireTemplate,
    answers: Record<string, unknown>,
  ) => ReactNode;
  buildQuestionInitialValue: (
    template: ImmigrationWorkspaceQuestionnaireTemplate,
  ) => Record<string, unknown>;
  submitQuestionnaire: (request: ImmigrationWorkspaceRequestSummary, mode: "draft" | "submit") => Promise<void>;
  uploadDocument: (request: ImmigrationWorkspaceRequestSummary) => Promise<void>;
  acknowledgeInfoRequest: (request: ImmigrationWorkspaceRequestSummary) => Promise<boolean>;
  setUploadFile: (requestId: string, file: File | null) => void;
  selectedUploadFile: File | null;
};

export type PortalWorkspaceCardActivation =
  | { kind: "page"; cardId: string }
  | { kind: "drill"; targetId: string }
  | { kind: "none" };

export type PortalWorkspaceBehaviorContract = {
  shellRendererKey: PortalShellRendererKey;
  isPageRendererKey: (value: string | null | undefined) => value is ImmigrationWorkspacePageRendererKey;
  resolveCardActivation: (args: {
    card: ImmigrationWorkspaceCard;
    definition: PortalWidgetDefinition | null;
  }) => PortalWorkspaceCardActivation;
  renderCard: (args: {
    card: ImmigrationWorkspaceCard;
    definition: PortalWidgetDefinition | null;
    context: ImmigrationWorkspaceCardRenderContext;
  }) => ReactNode | null;
  renderPage: (args: {
    card: ImmigrationWorkspaceCard;
    pageRendererKey: string | null | undefined;
    context: ImmigrationWorkspacePageRenderContext;
  }) => ReactNode | null;
  renderDrillTarget: (args: {
    target: ImmigrationWorkspaceDrillTarget;
    context: ImmigrationWorkspaceDrillRenderContext;
  }) => ReactNode | null;
};

function widgetIcon(widgetType: ImmigrationWorkspaceCard["widgetType"]): LucideIcon {
  switch (widgetType) {
    case "consultant_note":
      return MessageSquare;
    case "case_summary":
      return FileText;
    case "action_items":
      return Check;
    case "stage_overview":
      return Target;
    case "document_list":
      return FileText;
    case "glance_metrics":
      return Clock3;
    case "appointment_scheduler":
      return CalendarDays;
    case "family_checklist":
      return UsersRound;
    case "activity_feed":
      return MessageSquare;
    case "journey_timeline":
      return Target;
    default:
      return Sparkles;
  }
}

function isImmigrationWorkspacePageRendererKey(
  value: string | null | undefined,
): value is ImmigrationWorkspacePageRendererKey {
  return value === "documents_workspace" || value === "appointment_scheduler_workspace";
}

function WidgetCardChrome(args: {
  card: ImmigrationWorkspaceCard;
  Icon: LucideIcon;
  canDrill: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const className = `w span-${args.card.span}`;

  return (
    <div className={className} data-widget={args.card.widgetType} onClick={args.canDrill ? args.onOpen : undefined}>
      <div className="w-head">
        <div className="w-head-l">
          <span className="w-icon"><args.Icon /></span>
          <span className="w-title">{args.card.title}</span>
        </div>
        {args.canDrill ? (
          <button className="w-drill" type="button" onClick={(event) => {
            event.stopPropagation();
            args.onOpen();
          }}>
            <ArrowIcon />
          </button>
        ) : null}
      </div>
      <div className="w-body">
        {args.children}
      </div>
    </div>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M7 17l10-10M7 7h10v10" />
    </svg>
  );
}

function MetricRow(props: {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning" | "accent";
}) {
  const color = props.tone === "success"
    ? "var(--color-bfn-ok)"
    : props.tone === "warning"
      ? "var(--color-bfn-warn)"
      : props.tone === "accent"
        ? "var(--color-bfn-accent)"
        : "var(--color-bfn-ink)";

  return (
    <>
      <span className="k">{props.label}</span>
      <span className="v" style={{ color }}>{props.value}</span>
    </>
  );
}

function formatFileSize(value: number) {
  if (!Number.isFinite(value) || value <= 0) {
    return "0 KB";
  }
  if (value < 1024 * 1024) {
    return `${Math.max(1, Math.round(value / 1024))} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(value < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

const IMMIGRATION_CARD_WIDGET_RENDERERS: Record<ImmigrationWorkspaceCard["widgetType"], PortalCardWidgetRenderer> = {
  consultant_note: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <p className="w-bio">{card.summary}</p>
    </WidgetCardChrome>
  ),
  case_summary: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <>
        <h3 className="w-headline">{context.workspace.matter.matterType ?? "Immigration matter"}</h3>
        <p className="w-summary muted">{card.summary}</p>
        <div className="w-tags">
          {[
            context.workspace.matter.stream,
            context.workspace.matter.pathway,
            context.workspace.matter.fileNumber ? `File ${context.workspace.matter.fileNumber}` : null,
            `${context.workspace.people.length} people`,
          ].filter(Boolean).map((tag) => (
            <span key={tag} className="w-tag">{tag}</span>
          ))}
        </div>
      </>
    </WidgetCardChrome>
  ),
  action_items: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <div className="w-lanes">
        {context.requestGroups.slice(0, 4).map((group) => {
          const RequestIcon = group.completion.blockingCount > 0
            ? CircleDollarSign
            : group.completion.openCount > 0
              ? Clock3
              : Check;
          return (
            <div className="w-lane" key={group.id}>
              <RequestIcon className="lane-i" />
              <span className="w-lane-name">{group.title}</span>
              <span className="w-lane-meta">
                {group.completion.openCount} open / {group.completion.totalCount}
              </span>
              <span className="w-lane-arrow">›</span>
            </div>
          );
        })}
      </div>
    </WidgetCardChrome>
  ),
  stage_overview: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <div className="w-goals">
        {context.workspace.stageCatalog.slice(0, 3).map((stage, index) => (
          <div className="w-goal" key={stage.key}>
            <span className="w-goal-num">{index + 1}</span>
            <span className="w-goal-text">{stage.label}</span>
            <span className="w-goal-due">{context.formatDate(stage.targetDate) ?? context.formatLabel(stage.status)}</span>
          </div>
        ))}
      </div>
    </WidgetCardChrome>
  ),
  document_list: ({ card, context }) => (
    <div className={`docs-widget-shell span-${card.span}`} data-widget={card.widgetType}>
      <PortalDocumentsDefault
        widget={context.documentsWidget}
        onOpen={() => context.openCard(card)}
        ariaLabel="Open Documents"
      />
    </div>
  ),
  glance_metrics: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <div className="w-kv">
        {card.metrics.slice(0, 4).map((metric) => (
          <MetricRow key={metric.label} label={metric.label} value={metric.value} tone={metric.tone} />
        ))}
      </div>
    </WidgetCardChrome>
  ),
  appointment_scheduler: ({ card, canDrill, Icon, context }) => {
    const nextAppointment = context.workspace.appointments[0] ?? null;

    return (
      <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
        <>
          <div className="bk-mini-next">
            Next call: <b>{nextAppointment ? context.formatDate(nextAppointment.scheduledAt, "dateTime") ?? nextAppointment.title : "Schedule with your case team"}</b>
          </div>
          <div className="bk-slots">
            {(context.workspace.appointments.length > 0 ? context.workspace.appointments : [
              { id: "slot-1", title: "Tue", appointmentType: "consultation", status: "suggested", scheduledAt: null, locationLabel: null, bookingUrl: null },
              { id: "slot-2", title: "Thu", appointmentType: "consultation", status: "suggested", scheduledAt: null, locationLabel: null, bookingUrl: null },
              { id: "slot-3", title: "Fri", appointmentType: "consultation", status: "suggested", scheduledAt: null, locationLabel: null, bookingUrl: null },
            ]).slice(0, 3).map((appointment, index) => (
              <div className="bk-slot" key={appointment.id}>
                <span className="bk-slot-day">{appointment.scheduledAt ? context.formatDate(appointment.scheduledAt) : `Slot ${index + 1}`}</span>
                <span className="bk-slot-time">{appointment.scheduledAt ? context.formatDate(appointment.scheduledAt, "dateTime")?.split("·")[1]?.trim() ?? "TBD" : "Open"}</span>
              </div>
            ))}
          </div>
        </>
      </WidgetCardChrome>
    );
  },
  family_checklist: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <>
        <div className="w-fam-tabs">
          {context.workspace.people.slice(0, 3).map((person) => (
            <button
              className={`w-fam-tab${context.currentFamilyMemberId === person.id ? " active" : ""}`}
              key={person.id}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                context.setCurrentFamilyMemberId(person.id);
              }}
            >
              <div className="w-fam-tab-name">{person.displayName.split(" ")[0]}</div>
              <div className="w-fam-tab-role">{person.relationshipLabel ?? context.formatLabel(person.roleKey)}</div>
            </button>
          ))}
        </div>
        {context.subjectPerson ? (
          <div className="w-fam-progress">
            <div className="w-fam-prog-meta">
              <span>{context.subjectPerson.displayName.split(" ")[0]}&apos;s checklist</span>
              <span><b>{context.subjectPerson.checklistProgress.uploadedCount}</b>/{context.subjectPerson.checklistProgress.requiredCount} done</span>
            </div>
            <div className="w-fam-prog-bar">
              <i style={{ width: `${context.subjectPerson.checklistProgress.requiredCount > 0
                ? Math.min(100, (context.subjectPerson.checklistProgress.uploadedCount / context.subjectPerson.checklistProgress.requiredCount) * 100)
                : 0}%` }}
              />
            </div>
          </div>
        ) : null}
      </>
    </WidgetCardChrome>
  ),
  activity_feed: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <div className="w-lanes">
        {context.workspace.activity.slice(0, 4).map((entry) => (
          <div className="w-lane" key={entry.id}>
            <MessageSquare className="lane-i" />
            <span className="w-lane-name">{entry.summary}</span>
            <span className="w-lane-meta">{context.formatDate(entry.createdAt, "dateTime") ?? "Recent"}</span>
          </div>
        ))}
      </div>
    </WidgetCardChrome>
  ),
  journey_timeline: ({ card, canDrill, Icon, context }) => (
    <WidgetCardChrome card={card} Icon={Icon} canDrill={canDrill} onOpen={() => context.openCard(card)}>
      <div className="w-goals">
        {context.workspace.stageCatalog.slice(0, 4).map((stage, index) => (
          <div className="w-goal" key={stage.key}>
            <span className="w-goal-num">{index + 1}</span>
            <span className="w-goal-text">{stage.label}</span>
            <span className="w-goal-due">{context.formatLabel(stage.status)}</span>
          </div>
        ))}
      </div>
    </WidgetCardChrome>
  ),
};

const IMMIGRATION_PAGE_RENDERERS: Record<ImmigrationWorkspacePageRendererKey, PortalPageWidgetRenderer> = {
  documents_workspace: ({ context }) => (
    <>
      <PortalDocumentsWorkspaceSurface
        documents={context.documentsWidget}
        controllerContext={context.controllerContext}
        founderName={context.workspaceSubjectLabel}
        startupName={context.workspace.matter.displayName}
        onBack={context.closePage}
        showBackButton
        branding={context.documentsWorkspaceBranding}
        headerActions={context.documentsHeaderActions}
      />
      {context.documentsOverlay}
    </>
  ),
  appointment_scheduler_workspace: ({ card, context }) => {
    const embedUrl = context.bookingAppointment?.bookingConfig?.embedUrl ?? context.bookingAppointment?.bookingUrl ?? null;
    const helperText = context.bookingAppointment?.bookingConfig?.helperText
      ?? card.summary
      ?? "Choose a time on the live calendar, then confirm it here so your matter ledger stays current.";

    return (
      <div className="page">
        <div className="hero" style={{ alignItems: "center" }}>
          <button className="btn" type="button" onClick={context.closePage}>
            <ChevronLeft size={13} strokeWidth={1.8} />
            Back
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 className="hero-name" style={{ marginBottom: 6 }}>{card.title}</h1>
            <p className="hero-role">{helperText}</p>
          </div>
        </div>

        <section className="case-sec" style={{ marginBottom: 20 }}>
          <div className="case-sec-h"><h2>Booking details</h2></div>
          <div className="case-kv-grid">
            <div className="case-kv">
              <span className="k">Provider</span>
              <span className="v">{context.formatLabel(context.bookingAppointment?.bookingConfig?.provider ?? "custom") ?? "Calendar"}</span>
            </div>
            <div className="case-kv">
              <span className="k">Current status</span>
              <span className="v">{context.formatLabel(context.bookingAppointment?.status) ?? "Pending"}</span>
            </div>
            <div className="case-kv">
              <span className="k">Scheduled time</span>
              <span className="v">{context.formatDate(context.bookingAppointment?.scheduledAt, "dateTime") ?? "Choose a time below"}</span>
            </div>
            <div className="case-kv">
              <span className="k">Host</span>
              <span className="v">{(context.bookingAppointment?.bookingConfig?.hostName ?? context.bookingHostName) || "Case team"}</span>
            </div>
          </div>
        </section>

        {embedUrl ? (
          <section className="case-sec" style={{ marginBottom: 20 }}>
            <div className="case-sec-h"><h2>Live calendar</h2></div>
            <iframe
              src={embedUrl}
              title="Booking calendar"
              style={{
                width: "100%",
                minHeight: 760,
                border: "0.5px solid var(--color-bfn-line-2)",
                borderRadius: 18,
                background: "#fff",
              }}
            />
          </section>
        ) : null}

        {!embedUrl && context.bookingAppointment?.bookingUrl ? (
          <section className="case-sec" style={{ marginBottom: 20 }}>
            <div className="case-sec-h"><h2>Open provider</h2></div>
            <a className="btn btn-primary" href={context.bookingAppointment.bookingUrl} rel="noreferrer" target="_blank">
              Open booking provider
            </a>
          </section>
        ) : null}

        <section className="case-sec">
          <div className="case-sec-h"><h2>Write back to your case</h2></div>
          <div className="case-kv-grid" style={{ marginBottom: 18 }}>
            <label className="iq-field">
              <span>Booked time</span>
              <input
                type="datetime-local"
                value={context.bookingStartsAt}
                onChange={(event) => context.setBookingStartsAt(event.currentTarget.value)}
              />
            </label>
            <label className="iq-field">
              <span>Location label</span>
              <input
                type="text"
                value={context.bookingLocationLabel}
                onChange={(event) => context.setBookingLocationLabel(event.currentTarget.value)}
                placeholder="Virtual, Zoom, Toronto office..."
              />
            </label>
            <label className="iq-field">
              <span>Host name</span>
              <input
                type="text"
                value={context.bookingHostName}
                onChange={(event) => context.setBookingHostName(event.currentTarget.value)}
                placeholder="Case coordinator"
              />
            </label>
          </div>
          <div className="iq-actions">
            <button
              className="btn btn-primary"
              type="button"
              disabled={context.pendingActionId === context.bookingCard?.id}
              onClick={() => void context.submitBookingAction("confirmed")}
            >
              Confirm booking
            </button>
            <button
              className="btn"
              type="button"
              disabled={context.pendingActionId === context.bookingCard?.id}
              onClick={() => void context.submitBookingAction("reschedule_requested")}
            >
              Request reschedule
            </button>
          </div>
        </section>
      </div>
    );
  },
};

function renderImmigrationDrillTarget(args: {
  target: ImmigrationWorkspaceDrillTarget;
  context: ImmigrationWorkspaceDrillRenderContext;
}) {
  const { target, context } = args;
  const title = target.title;
  const subtitle = target.subtitle ?? target.summary ?? "";
  const isMatterLayer = target.kind === "matter" || target.kind === "consultant_note" || target.layer === 1;

  return (
    <>
      {isMatterLayer ? (
        <>
          <div className="case-hero">
            <div className="case-logo">{(context.subjectPerson?.displayName ?? context.workspace.matter.displayName)
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part.charAt(0).toUpperCase())
              .join("") || "IW"}
            </div>
            <div className="case-hero-text">
              <div className="case-tag">
                <span>{context.snapshot.template.productConfig?.brandName ?? "Portal"}</span>
              </div>
              <h1 className="case-name">
                {title}
                <span className="stage-chip">
                  <span className="stage-dot" />
                  {context.workspace.stageSummary.activeLabel}
                </span>
              </h1>
              <p className="case-byline">{subtitle || context.workspace.matter.summary || "Case workspace"}</p>
            </div>
            <div className="case-hero-actions">
              <button className="btn" type="button" onClick={context.openMessages}>Messages</button>
              <button className="btn" type="button" onClick={context.openRequests}>Action items</button>
            </div>
          </div>

          {context.workspace.matter.deadlineAt ? (
            <div className="case-callout">
              <div className="case-callout-icon"><Clock3 size={14} strokeWidth={1.8} /></div>
              <div className="case-callout-text">
                <b>Deadline watch</b>
                eAPR due by <span className="countdown">{context.formatDate(context.workspace.matter.deadlineAt)}</span>. Keep requests and evidence moving so the case can stay ahead of review.
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <h1 className="l-title">{title}</h1>
          {subtitle ? <p className="l-sub">{subtitle}</p> : null}
        </>
      )}

      {target.stats.length > 0 ? (
        <section className="case-sec">
          <div className="case-sec-h"><h2>At a glance</h2></div>
          <div className="case-kv-grid">
            {target.stats.map((stat) => (
              <div className="case-kv" key={`${target.id}:${stat.label}`}>
                <span className="k">{stat.label}</span>
                <span className="v">{stat.value}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {target.rows.length > 0 ? (
        <section className="case-sec">
          <div className="case-sec-h"><h2>Details</h2></div>
          <div className="case-kv-grid">
            {target.rows.map((row) => (
              <div className="case-kv" key={`${target.id}:${row.label}`}>
                <span className="k">{row.label}</span>
                <span className="v">{row.value}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {target.children.length > 0 ? (
        <section className="case-sec">
          <div className="case-sec-h"><h2>Open next</h2></div>
          <div className="l-list">
            {target.children.map((child, index) => (
              <button className="l-row" key={child.id} type="button" onClick={() => context.openTarget(child.nextTargetId)}>
                <span className="l-row-num">{index + 1}</span>
                <span>
                  <span className="l-row-name">{child.label}</span>
                  {child.meta ? <span className="l-row-sub">{child.meta}</span> : null}
                </span>
                <span className="l-row-arrow">›</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {target.layer === 3 && context.activeRequest && !context.readOnly ? (
        <section className="case-sec">
          <div className="case-sec-h"><h2>Request action</h2></div>
          {context.activeRequest.surfaceType === "form" && context.activeRequest.questionnaireTemplate ? (
            <div className="iq-card">
              <div className="iq-head">
                <div className="iq-title">{context.activeRequest.questionnaireTemplate.title}</div>
                {context.activeRequest.questionnaireTemplate.description ? <div className="iq-sub">{context.activeRequest.questionnaireTemplate.description}</div> : null}
                {context.activeRequestPrefillSummary ? (
                  <div className="iq-summary-strip">
                    {context.activeRequestPrefillSummary.confirmedCount > 0 ? (
                      <span>{context.activeRequestPrefillSummary.confirmedCount} already confirmed</span>
                    ) : null}
                    {context.activeRequestPrefillSummary.suggestedCount > 0 ? (
                      <span>{context.activeRequestPrefillSummary.suggestedCount} suggested from documents</span>
                    ) : null}
                    {context.activeRequestPrefillSummary.conflictCount > 0 ? (
                      <span>{context.activeRequestPrefillSummary.conflictCount} need closer review</span>
                    ) : null}
                    <span>{context.activeRequestPrefillSummary.unansweredCount} still need answers</span>
                  </div>
                ) : null}
              </div>
              {context.renderQuestionFields(
                context.activeRequest,
                context.activeRequest.questionnaireTemplate,
                context.activeRequestQuestionnaireAnswers ?? context.buildQuestionInitialValue(context.activeRequest.questionnaireTemplate),
              )}
              <div className="iq-actions">
                <button className="btn" type="button" disabled={context.pendingActionId === context.activeRequest.id} onClick={() => void context.submitQuestionnaire(context.activeRequest!, "draft")}>
                  Save draft
                </button>
                <button className="btn btn-primary" type="button" disabled={context.pendingActionId === context.activeRequest.id} onClick={() => void context.submitQuestionnaire(context.activeRequest!, "submit")}>
                  Submit answers
                </button>
              </div>
            </div>
          ) : null}

          {context.activeRequest.surfaceType === "documents" ? (
            <div className="dlp-upload-panel">
              <div className="dlp-upload-head">
                <div>
                  <div className="dlp-eyebrow">Document layer</div>
                  <div className="dlp-title">{context.activeRequest.title}</div>
                  {context.activeRequest.description ? <div className="dlp-sub">{context.activeRequest.description}</div> : null}
                </div>
                <div className="dlp-status">Extracts to form fields</div>
              </div>
              {context.activeRequest.documentRequirement ? (
                <div className="dlp-meta-row">
                  <span>
                    {context.activeRequest.documentRequirement.acceptedTypes.length > 0
                      ? context.activeRequest.documentRequirement.acceptedTypes.join(", ").toUpperCase()
                      : "Supported upload"}
                  </span>
                  <span>{context.activeRequest.documentRequirement.maxFiles ?? "No"} file limit</span>
                </div>
              ) : null}
              <label
                className={`dlp-drop-zone${context.selectedUploadFile ? " has-file" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const file = event.dataTransfer.files?.[0] ?? null;
                  context.setUploadFile(context.activeRequest!.id, file);
                }}
              >
                <input
                  type="file"
                  className="dlp-file-input"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0] ?? null;
                    context.setUploadFile(context.activeRequest!.id, file);
                  }}
                />
                <span className="dlp-drop-icon"><FileUp size={18} strokeWidth={1.8} /></span>
                <span className="dlp-drop-copy">
                  <b>{context.selectedUploadFile ? context.selectedUploadFile.name : "Drop document here"}</b>
                  <span>{context.selectedUploadFile ? formatFileSize(context.selectedUploadFile.size) : "or select a file"}</span>
                </span>
              </label>
              <div className="dlp-flow-row">
                <span>Upload</span>
                <span>Extract</span>
                <span>Prefill</span>
                <span>Review</span>
              </div>
              <div className="iq-actions">
                <button className="btn btn-primary" type="button" disabled={context.pendingActionId === context.activeRequest.id} onClick={() => void context.uploadDocument(context.activeRequest!)}>
                  <FileUp size={13} strokeWidth={1.7} />
                  {context.pendingActionId === context.activeRequest.id ? "Processing..." : "Upload document"}
                </button>
              </div>
            </div>
          ) : null}

          {context.activeRequest.surfaceType === "info" ? (
            <div className="iq-card">
              <div className="iq-head">
                <div className="iq-title">{context.activeRequest.title}</div>
                <div className="iq-sub">
                  {context.activeRequest.infoRequest?.body ?? context.activeRequest.description ?? "Review this update and confirm you have received it."}
                </div>
              </div>
              {context.activeRequest.infoRequest?.attachments.length ? (
                <div className="l-list" style={{ marginBottom: 16 }}>
                  {context.activeRequest.infoRequest.attachments.map((attachment) => (
                    <a
                      className="l-row"
                      href={attachment.href ?? "#"}
                      key={attachment.id}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <span className="l-row-num"><FileText size={13} strokeWidth={1.7} /></span>
                      <span>
                        <span className="l-row-name">{attachment.label}</span>
                        {attachment.meta ? <span className="l-row-sub">{attachment.meta}</span> : null}
                      </span>
                      <span className="l-row-arrow">↗</span>
                    </a>
                  ))}
                </div>
              ) : null}
              <div className="iq-actions">
                {context.activeRequest.infoRequest?.acknowledgeRequired ? (
                  <button
                    className="btn btn-primary"
                    type="button"
                    disabled={context.pendingActionId === context.activeRequest.id || context.activeRequest.status === "done"}
                    onClick={() => void context.acknowledgeInfoRequest(context.activeRequest!)}
                  >
                    {context.activeRequest.status === "done"
                      ? "Acknowledged"
                      : context.activeRequest.infoRequest.acknowledgementLabel ?? "Acknowledge"}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {context.feedback ? (
        <section className="case-sec">
          <div className="update">
            <div className="update-body">{context.feedback}</div>
          </div>
        </section>
      ) : null}

      {!context.readOnly && context.latestChanges && context.latestChanges.length > 0 && target.layer === 1 ? (
        <section className="case-sec">
          <div className="case-sec-h"><h2>Recent updates</h2></div>
          <div className="case-log">
            {context.latestChanges.slice(0, 4).map((change, index) => (
              <div className="case-log-row" key={`${change}:${index}`}>
                <div className="case-log-date">Update</div>
                <div className="case-log-text">{change}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

const IMMIGRATION_WORKSPACE_BEHAVIOR_CONTRACT: PortalWorkspaceBehaviorContract = {
  shellRendererKey: "immigration_workspace",
  isPageRendererKey: isImmigrationWorkspacePageRendererKey,
  resolveCardActivation: ({ card, definition }) => {
    if (definition?.drillSurface === "page") {
      return { kind: "page", cardId: card.id };
    }

    if (card.drillTargetId) {
      return { kind: "drill", targetId: card.drillTargetId };
    }

    return { kind: "none" };
  },
  renderCard: ({ card, definition, context }) => {
    if (!definition) {
      return null;
    }

    const renderer = IMMIGRATION_CARD_WIDGET_RENDERERS[card.widgetType];
    if (!renderer) {
      return null;
    }

    return renderer({
      card,
      canDrill: definition.drillSurface !== "none" && Boolean(card.drillTargetId),
      Icon: widgetIcon(card.widgetType),
      context,
    });
  },
  renderPage: ({ card, pageRendererKey, context }) => {
    if (!isImmigrationWorkspacePageRendererKey(pageRendererKey)) {
      return null;
    }

    const renderer = IMMIGRATION_PAGE_RENDERERS[pageRendererKey];
    if (!renderer) {
      return null;
    }

    return renderer({
      card,
      context,
    });
  },
  renderDrillTarget: ({ target, context }) => renderImmigrationDrillTarget({ target, context }),
};

export function getPortalWorkspaceBehaviorContract(
  shellRendererKey: PortalShellRendererKey | null | undefined,
) {
  if (shellRendererKey === "immigration_workspace") {
    return IMMIGRATION_WORKSPACE_BEHAVIOR_CONTRACT;
  }

  return null;
}
