"use client";

import { useDeferredValue, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, Clock3, Mailbox, Plus, Search, SendHorizontal, X } from "lucide-react";
import { DeterminateProgressCard } from "@/components/accelerator/loading";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { PortalDropdown, PortalDropdownContent, PortalDropdownSection, PortalDropdownTrigger } from "@/components/portal-system/PortalDropdownPrimitives";
import type { FounderQuestionnaireSubmissionLogEntry, PortfolioFounderRequest } from "@/lib/accelerator/portfolio";
import { cn } from "@/lib/utils";
import { RequestInboxRequestCard } from "./RequestInboxRequestCard";
import type { PathwaiAwaitingRequestEntry } from "./types";
import {
  buildRequestCards,
  countSubmittedThisWeek,
  filterAndSortRequestCards,
  formatInboxCount,
  REQUEST_FILTER_OPTIONS,
  REQUEST_SORT_OPTIONS,
  type RequestFilterValue,
  type RequestSortValue,
} from "./request-inbox-model";
import { formatUploadSize } from "./utils";

type UploadProgress = {
  fileName: string;
  loaded: number;
  percent: number;
  total: number;
} | null;

const REQUEST_PANEL_TOKENS = {
  ...BFN_SETTINGS_TOKENS,
  "--color-bfn-magic": "#5B3FCC",
  "--color-bfn-magic-soft": "#F0EDFB",
} as CSSProperties;

function InboxActionRow(props: {
  icon: ReactNode;
  onClick: () => void;
  subtitle: string;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="group grid w-full grid-cols-[26px_1fr_12px] items-center gap-2.5 rounded-[8px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] px-3 py-2.5 text-left transition hover:border-[var(--color-bfn-line-2)] hover:bg-[var(--color-bfn-surface-alt)]"
    >
      <span className="grid h-[26px] w-[26px] place-items-center rounded-[7px] bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-2)] transition group-hover:bg-[var(--color-bfn-magic-soft)] group-hover:text-[var(--color-bfn-magic)]">
        {props.icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">{props.title}</span>
        <span className="mt-px block truncate text-[11.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">{props.subtitle}</span>
      </span>
      <span className="self-center text-[var(--color-bfn-ink-4)] transition group-hover:text-[var(--color-bfn-magic)]">
        <ArrowRight size={13} strokeWidth={1.8} />
      </span>
    </button>
  );
}

export type RequestInboxSidebarProps = {
  mode: "requests";
  onClose: () => void;
  onOpenAddContent: () => void;
  onOpenRequestComposer: (request: PortfolioFounderRequest) => void;
  onOpenSubmissionLog: () => void;
  pathwaiAwaitingRequests: readonly PathwaiAwaitingRequestEntry[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  requestedSnapshotCount: number;
  uploadProgress: UploadProgress;
};

function RequestFilterButton(props: {
  label: string;
  onSelect: (value: string) => void;
  options: ReadonlyArray<{
    description: string;
    label: string;
    value: string;
  }>;
  prefix: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <PortalDropdown open={open} onOpenChange={setOpen}>
      <PortalDropdownTrigger className="h-8 w-full min-w-0 justify-between rounded-[7px] border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] px-2.5 text-[12px] font-[450] text-[var(--color-bfn-ink-2)] shadow-none transition hover:border-[var(--color-bfn-line-2)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]">
        {props.prefix ? `${props.prefix} ${props.label}` : props.label}
      </PortalDropdownTrigger>
      <PortalDropdownContent align="end" className="w-[220px] rounded-[12px] border-[var(--color-bfn-line)] p-0">
        <PortalDropdownSection className="gap-1.5 p-2">
          {props.options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                props.onSelect(option.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-start gap-3 rounded-[8px] px-3 py-2.5 text-left transition hover:bg-[var(--color-bfn-surface-hover)]",
                option.label === props.label && "bg-[var(--color-bfn-surface-hover)]",
              )}
            >
              <span className="mt-[2px] text-[var(--color-bfn-magic)]">
                {option.label === props.label ? <Check size={14} strokeWidth={2.2} /> : <span className="block h-[14px] w-[14px]" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-[var(--color-bfn-ink)]">{option.label}</span>
                <span className="mt-0.5 block text-[11.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">{option.description}</span>
              </span>
            </button>
          ))}
        </PortalDropdownSection>
      </PortalDropdownContent>
    </PortalDropdown>
  );
}

export function RequestInboxSidebar(props: RequestInboxSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestFilterValue>("requested");
  const [sortValue, setSortValue] = useState<RequestSortValue>("due_date");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const requestCards = useMemo(
    () => buildRequestCards(props.pathwaiAwaitingRequests),
    [props.pathwaiAwaitingRequests],
  );
  const visibleRequests = useMemo(() => filterAndSortRequestCards({
    cards: requestCards,
    searchQuery: deferredSearchQuery,
    sortValue,
    statusFilter,
  }), [deferredSearchQuery, requestCards, sortValue, statusFilter]);
  const submittedThisWeekCount = useMemo(
    () => countSubmittedThisWeek(props.questionnaireSubmissionLog),
    [props.questionnaireSubmissionLog],
  );

  const totalArchiveCount = props.questionnaireSubmissionLog.length;
  const waitingLabel = props.pathwaiAwaitingRequests.length === 0
    ? "No requests waiting"
    : `${formatInboxCount(props.pathwaiAwaitingRequests.length, "request", "requests")} waiting`;
  const statusFilterLabel = REQUEST_FILTER_OPTIONS.find((option) => option.value === statusFilter)?.label ?? "Awaiting";
  const sortLabel = REQUEST_SORT_OPTIONS.find((option) => option.value === sortValue)?.label ?? "Due date";

  return (
    <section
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[var(--color-bfn-bg)] text-[var(--color-bfn-ink)]"
      style={REQUEST_PANEL_TOKENS}
    >
      <div className="relative z-[5] border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-4 pb-3 pt-[14px]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <span className="mt-[2px] grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-[rgba(91,63,204,0.14)] bg-[rgba(91,63,204,0.07)] text-[var(--color-bfn-magic)]">
              <Mailbox size={13} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[17px] font-medium tracking-[-0.012em] text-[var(--color-bfn-ink)]">
                Founder requests
              </h2>
              <p className="m-0 mt-0.5 truncate text-[12px] leading-[1.45] text-[var(--color-bfn-ink-3)]">
                {waitingLabel} · {formatInboxCount(submittedThisWeekCount, "submitted this week", "submitted this week")}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close founder inbox"
            onClick={props.onClose}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
          >
            <X size={13} strokeWidth={1.8} />
          </button>
        </div>

        <div className="mt-3 grid gap-2">
          <label className="flex h-9 items-center gap-2 rounded-[8px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] px-3 transition focus-within:border-[var(--color-bfn-ink-3)] focus-within:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]">
            <Search size={14} strokeWidth={1.9} className="text-[var(--color-bfn-ink-4)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search requests"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--color-bfn-ink)] outline-none placeholder:text-[var(--color-bfn-ink-4)]"
              aria-label="Search requests"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <RequestFilterButton
              prefix=""
              label={statusFilterLabel}
              options={REQUEST_FILTER_OPTIONS}
              onSelect={(value) => setStatusFilter(value as RequestFilterValue)}
            />
            <RequestFilterButton
              prefix="Sort"
              label={sortLabel}
              options={REQUEST_SORT_OPTIONS}
              onSelect={(value) => setSortValue(value as RequestSortValue)}
            />
          </div>
        </div>
      </div>

      <div className="request-inbox-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">

        {props.uploadProgress ? (
          <div className="mb-4">
            <DeterminateProgressCard
              title="Uploading founder document"
              subtitle={props.uploadProgress.fileName}
              percent={props.uploadProgress.percent}
              status={props.uploadProgress.percent >= 100 ? "Upload complete" : "Uploading to the founder portal…"}
              metaLeft={`${formatUploadSize(props.uploadProgress.loaded)} of ${formatUploadSize(props.uploadProgress.total)}`}
              tone={props.uploadProgress.percent >= 100 ? "success" : "magic"}
            />
          </div>
        ) : null}

        <div className="mb-2 flex items-center justify-between gap-3 text-[12px] text-[var(--color-bfn-ink-3)]">
          <span className="font-medium text-[var(--color-bfn-ink-2)]">Inbox</span>
          <span>{formatInboxCount(visibleRequests.length, "open item", "open items")}</span>
        </div>

        {visibleRequests.length > 0 ? (
          <div className="space-y-2">
            {visibleRequests.map((entry) => (
              <RequestInboxRequestCard
                key={entry.request.id}
                entry={entry}
                onOpen={props.onOpenRequestComposer}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[8px] border border-dashed border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] px-4 py-6 text-[13px] leading-[1.6] text-[var(--color-bfn-ink-3)]">
            {props.pathwaiAwaitingRequests.length === 0
              ? "No open requests right now. You can still add fresh context anytime."
              : "No requests match this search yet. Try a different keyword or reset the filters."}
          </div>
        )}
      </div>

      <div className="relative grid shrink-0 gap-2 border-t border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-4 pb-4 pt-3">
        <InboxActionRow
          title="Submission log"
          subtitle={`${formatInboxCount(totalArchiveCount, "past submission", "past submissions")} archived`}
          icon={<Clock3 size={14} strokeWidth={1.8} />}
          onClick={props.onOpenSubmissionLog}
        />
        <button
          type="button"
          onClick={props.onOpenAddContent}
          className="group grid w-full grid-cols-[26px_1fr_30px] items-center gap-2.5 rounded-[8px] border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-3 py-2.5 text-left transition hover:border-[rgba(91,63,204,0.24)] hover:bg-[var(--color-bfn-surface-hover)]"
        >
          <span className="grid h-[26px] w-[26px] place-items-center rounded-[7px] bg-[var(--color-bfn-magic-soft)] text-[var(--color-bfn-magic)]">
            <Plus size={14} strokeWidth={1.8} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">Send something new</span>
            <span className="mt-px block truncate text-[11.5px] text-[var(--color-bfn-ink-3)]">Share context or files.</span>
          </span>
          <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-[var(--color-bfn-magic)] text-white transition group-hover:bg-[#4A31A8]">
            <SendHorizontal size={13} strokeWidth={1.8} />
          </span>
        </button>
      </div>

      <style jsx>{`
        .request-inbox-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(27, 27, 24, 0.18) transparent;
        }

        .request-inbox-scroll::-webkit-scrollbar {
          width: 8px;
        }

        .request-inbox-scroll::-webkit-scrollbar-track {
          background: transparent;
        }

        .request-inbox-scroll::-webkit-scrollbar-thumb {
          background: rgba(27, 27, 24, 0.16);
          border-radius: 999px;
        }
      `}</style>
    </section>
  );
}
