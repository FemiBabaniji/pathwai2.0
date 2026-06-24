"use client";

import { FileText, Plus, Search, Wrench } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { MatterFormGenerationSetupError } from "@/components/immigration/smart-intakes/MatterFormGenerationDrawer";
import { SmartIntakeSourceTag } from "@/components/immigration/smart-intakes/SmartIntakeSurfacePrimitives";
import type { SmartIntakeMatterFormReadinessSummary } from "@/lib/immigration/smart-intakes/types";

function computeCoveragePercent(form: SmartIntakeMatterFormReadinessSummary) {
  const total = Math.max(
    1,
    form.resolvedCount + form.missingCount + form.conflictCount + form.unmappedCount,
  );
  return Math.round((form.resolvedCount / total) * 100);
}

function inferFormCategory(form: SmartIntakeMatterFormReadinessSummary) {
  const title = `${form.officialFormCode} ${form.title}`.toLowerCase();
  if (title.includes("family") || title.includes("spouse") || title.includes("dependent")) {
    return "Family forms";
  }
  if (title.includes("representative") || title.includes("authorization")) {
    return "Authorization";
  }
  return "Core PR forms";
}

function formSourceLabel(form: SmartIntakeMatterFormReadinessSummary) {
  return form.officialFormCode.startsWith("IMM") || form.officialFormCode.startsWith("Schedule")
    ? "IRCC"
    : "MAPLE";
}

export function MatterFormGenerationTrigger(props: {
  forms: readonly SmartIntakeMatterFormReadinessSummary[];
  loading?: boolean;
  disabled?: boolean;
  setupError?: MatterFormGenerationSetupError | null;
  onSelectForm: (formTemplateVersionId: string) => void | Promise<void>;
  onOpenSetup?: (() => void | Promise<void>) | null;
  onOpen?: (() => void | Promise<void>) | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const buttonId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const groupedForms = useMemo(() => {
    const filtered = props.forms.filter((form) => {
      if (!query.trim()) {
        return true;
      }
      const haystack = `${form.officialFormCode} ${form.title} ${form.sourceRequests.map((request) => request.title).join(" ")}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });

    const groups = new Map<string, SmartIntakeMatterFormReadinessSummary[]>();
    filtered.forEach((form) => {
      const category = inferFormCategory(form);
      const entries = groups.get(category) ?? [];
      entries.push(form);
      groups.set(category, entries);
    });
    return [...groups.entries()];
  }, [props.forms, query]);

  const hasVisibleForms = groupedForms.some(([, entries]) => entries.length > 0);

  async function handleToggle() {
    if (props.disabled) {
      return;
    }
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      await props.onOpen?.();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        id={buttonId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => void handleToggle()}
        disabled={props.disabled}
        className="inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium"
        style={{
          background: open ? "var(--color-bfn-surface-alt)" : "var(--color-bfn-surface)",
          borderColor: open ? "var(--color-bfn-line-3)" : "var(--color-bfn-line-2)",
          color: "var(--color-bfn-ink)",
          opacity: props.disabled ? 0.6 : 1,
          boxShadow: open
            ? "0 1px 0 rgba(255,255,255,0.7) inset, 0 1px 2px rgba(27,27,24,0.06)"
            : "0 1px 0 rgba(255,255,255,0.7) inset, 0 1px 2px rgba(27,27,24,0.04)",
        }}
      >
        <Plus size={12} strokeWidth={2.2} />
        {props.loading ? "Loading forms..." : "Generate document"}
        <span
          className="inline-flex h-4 items-center rounded-[4px] px-1.5 text-[10px]"
          style={{
            background: open ? "var(--color-bfn-surface)" : "var(--color-bfn-surface-alt)",
            color: "var(--color-bfn-ink-3)",
            border: "0.5px solid var(--color-bfn-line)",
          }}
        >
          G
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-labelledby={buttonId}
          className="absolute left-0 top-[calc(100%+6px)] z-30 w-[min(440px,calc(100vw-48px))] overflow-hidden rounded-[10px] border"
          style={{
            background: "var(--color-bfn-surface)",
            borderColor: "var(--color-bfn-line-2)",
            boxShadow: "0 1px 2px rgba(27,27,24,0.04), 0 6px 16px rgba(27,27,24,0.06), 0 24px 48px rgba(27,27,24,0.08)",
          }}
        >
          <div
            className="flex items-center gap-2 border-b px-3 py-2.5"
            style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface)" }}
          >
            <Search size={13} strokeWidth={1.8} style={{ color: "var(--color-bfn-ink-3)" }} />
            <input
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search forms…"
              className="h-7 flex-1 bg-transparent text-[13px] outline-none"
              style={{ color: "var(--color-bfn-ink)" }}
            />
          </div>

          <div className="max-h-[480px] overflow-y-auto p-1.5">
            {props.setupError && props.forms.length === 0 ? (
              <div className="grid gap-3 rounded-[8px] p-3" style={{ background: "var(--color-bfn-surface-alt)" }}>
                <div>
                  <div className="text-[12px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                    Finish the Smart Intake document stack
                  </div>
                  <div className="mt-1 text-[12px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {props.setupError.code === "schema_missing"
                      ? "This matter-bank generation surface is ready, but the environment still needs the Smart Intake/XFA schema rollout or bank bootstrap before form readiness can load."
                      : props.setupError.message}
                  </div>
                </div>
                {props.setupError.missingTables.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {props.setupError.missingTables.map((table) => (
                      <span
                        key={table}
                        className="rounded-full border px-2 py-1 text-[10.5px]"
                        style={{
                          background: "var(--color-bfn-surface)",
                          borderColor: "var(--color-bfn-line)",
                          color: "var(--color-bfn-ink-2)",
                        }}
                      >
                        public.{table}
                      </span>
                    ))}
                  </div>
                ) : null}
                {props.onOpenSetup ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void props.onOpenSetup?.();
                    }}
                    className="inline-flex h-8 items-center justify-center gap-2 rounded-[8px] border px-3 text-[12px] font-medium"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line-2)",
                      color: "var(--color-bfn-ink)",
                    }}
                  >
                    <Wrench size={13} strokeWidth={1.8} />
                    View setup details
                  </button>
                ) : null}
              </div>
            ) : null}

            {!props.setupError && !hasVisibleForms ? (
              <div className="px-4 py-8 text-center text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                {props.loading ? "Loading Smart Intake forms…" : query ? `No forms match "${query}".` : "No Smart Intake-backed forms are attached to this matter yet."}
              </div>
            ) : null}

            {groupedForms.map(([category, forms]) => (
              forms.length > 0 ? (
                <div key={category} className="pb-1">
                  <div className="px-2.5 pb-1.5 pt-2 text-[10.5px] font-medium uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {category}
                  </div>
                  {forms.map((form) => {
                    const coverage = computeCoveragePercent(form);
                    const coverageTone = coverage >= 80 ? "success" : coverage >= 50 ? "warning" : "neutral";

                    return (
                      <button
                        key={form.formTemplateVersionId}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          void props.onSelectForm(form.formTemplateVersionId);
                        }}
                        className="grid w-full grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-2.5 py-2 text-left transition"
                        style={{ background: "transparent" }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.background = "var(--color-bfn-surface-alt)";
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.background = "transparent";
                        }}
                      >
                        <span
                          className="grid h-[26px] w-[26px] place-items-center rounded-[6px] border"
                          style={{
                            background: "var(--color-bfn-surface-alt)",
                            borderColor: "var(--color-bfn-line)",
                            color: "var(--color-bfn-ink-2)",
                          }}
                        >
                          <FileText size={11} strokeWidth={1.8} />
                        </span>
                        <span className="min-w-0">
                          <span className="mb-0.5 flex flex-wrap items-center gap-2">
                            <span
                              className="font-mono text-[10px] uppercase tracking-[0.02em]"
                              style={{ color: "var(--color-bfn-ink-3)" }}
                            >
                              {form.officialFormCode}
                            </span>
                            <SmartIntakeSourceTag label={formSourceLabel(form)} />
                          </span>
                          <span className="block truncate text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                            {form.title}
                          </span>
                        </span>
                        <span
                          className="inline-flex rounded-[5px] border px-2 py-1 text-[10.5px] font-medium"
                          style={{
                            background: coverageTone === "success"
                              ? "var(--color-bfn-ok-soft)"
                              : coverageTone === "warning"
                                ? "var(--color-bfn-warn-soft)"
                                : "var(--color-bfn-surface-alt)",
                            borderColor: coverageTone === "success"
                              ? "rgba(31,122,77,0.12)"
                              : coverageTone === "warning"
                                ? "rgba(176,115,0,0.15)"
                                : "var(--color-bfn-line)",
                            color: coverageTone === "success"
                              ? "var(--color-bfn-ok)"
                              : coverageTone === "warning"
                                ? "var(--color-bfn-warn)"
                                : "var(--color-bfn-ink-3)",
                          }}
                        >
                          {coverage}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
