"use client";

import { ArrowUpRight, FileText, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SettingsBadge } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { CampaignQuestionnaireOption } from "./campaign-questionnaire-options";

type Props = {
  onClose: () => void;
  onCreateNew: () => void;
  onSelect: (option: CampaignQuestionnaireOption) => void;
  options: readonly CampaignQuestionnaireOption[];
};

const STATUS_LABEL: Record<CampaignQuestionnaireOption["status"], string> = {
  live: "Live",
  draft: "Draft",
  archived: "Archived",
};

const STATUS_TONE: Record<CampaignQuestionnaireOption["status"], "success" | "neutral" | "warning"> = {
  live: "success",
  draft: "warning",
  archived: "neutral",
};

export default function CampaignQuestionnairePicker({
  onClose,
  onCreateNew,
  onSelect,
  options,
}: Props) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((option) => {
      const haystack = [option.title, option.description ?? "", option.questionnaireSlug].join(" ").toLowerCase();
      return haystack.includes(normalized);
    });
  }, [options, query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 py-10 sm:py-16"
      style={{ background: "rgba(15, 17, 21, 0.42)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Pick questionnaire"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-[640px] flex-col overflow-hidden rounded-[14px] border shadow-xl"
        style={{
          background: "var(--color-bfn-surface)",
          borderColor: "var(--color-bfn-line)",
          maxHeight: "calc(100vh - 64px)",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--color-bfn-line)" }}
        >
          <div className="min-w-0">
            <div
              className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.05em]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              <FileText size={12} strokeWidth={1.7} />
              Pick a questionnaire
            </div>
            <div className="mt-1 text-[15px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              Which questionnaire should this campaign send?
            </div>
            <div className="mt-1 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Pick an existing questionnaire or build a new one — you’ll continue in the campaign configurer next.
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
            style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
          >
            <X size={14} strokeWidth={1.8} />
          </button>
        </div>

        <div
          className="border-b px-5 py-3"
          style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-bg)" }}
        >
          <button
            type="button"
            onClick={onCreateNew}
            className="flex w-full items-start gap-3 rounded-[10px] border px-3 py-3 text-left transition"
            style={{
              background: "var(--color-bfn-surface)",
              borderColor: "var(--color-bfn-line-2)",
              borderStyle: "dashed",
            }}
          >
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
              style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
            >
              <Plus size={15} strokeWidth={1.8} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                Create new questionnaire
              </span>
              <span className="mt-0.5 block text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Build the questions, then return here to configure the campaign.
              </span>
            </span>
          </button>
        </div>

        {options.length > 0 ? (
          <div
            className="border-b px-5 py-3"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search questionnaires…"
              className="h-9 w-full rounded-[8px] border px-3 text-[13px] outline-none"
              style={{
                background: "var(--color-bfn-bg)",
                borderColor: "var(--color-bfn-line)",
                color: "var(--color-bfn-ink)",
              }}
              autoFocus
            />
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {options.length === 0 ? (
            <div
              className="rounded-[10px] border px-4 py-5 text-[13px]"
              style={{
                background: "var(--color-bfn-bg)",
                borderColor: "var(--color-bfn-line)",
                color: "var(--color-bfn-ink-3)",
              }}
            >
              No questionnaires yet. Create one to start a questionnaire-based campaign.
            </div>
          ) : filtered.length === 0 ? (
            <div
              className="rounded-[10px] border px-4 py-5 text-[13px]"
              style={{
                background: "var(--color-bfn-bg)",
                borderColor: "var(--color-bfn-line)",
                color: "var(--color-bfn-ink-3)",
              }}
            >
              No questionnaires match “{query}”.
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {filtered.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(option)}
                    className="flex w-full items-start gap-3 rounded-[10px] border px-3 py-3 text-left transition"
                    style={{
                      background: "var(--color-bfn-bg)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
                      style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
                    >
                      <FileText size={14} strokeWidth={1.7} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                          {option.title}
                        </span>
                        <SettingsBadge tone={STATUS_TONE[option.status]} value={STATUS_LABEL[option.status]} />
                      </span>
                      {option.description ? (
                        <span className="mt-1 block text-[12px] leading-5" style={{ color: "var(--color-bfn-ink-3)" }}>
                          {option.description}
                        </span>
                      ) : null}
                      <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                        <span>{option.questionCount.toLocaleString("en-US")} questions</span>
                        {option.responseSummaryLabel ? (
                          <>
                            <span>·</span>
                            <span>{option.responseSummaryLabel}</span>
                          </>
                        ) : null}
                        <span>·</span>
                        <span>{option.questionnaireSlug}</span>
                      </span>
                    </span>
                    <ArrowUpRight size={14} strokeWidth={1.7} style={{ color: "var(--color-bfn-ink-3)" }} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
