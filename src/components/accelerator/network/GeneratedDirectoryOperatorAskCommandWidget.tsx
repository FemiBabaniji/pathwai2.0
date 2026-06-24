"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";

type AskState =
  | { status: "idle"; answer: string | null; meta: string | null; error: string | null }
  | { status: "running"; answer: string | null; meta: string | null; error: string | null }
  | { status: "succeeded"; answer: string; meta: string | null; error: null }
  | { status: "failed"; answer: string | null; meta: string | null; error: string };

const GENERATED_DIRECTORY_ASK_PROMPTS = [
  "Which members should I prioritize for introductions, and why?",
  "Who looks strongest for mentor matching this week?",
  "Generate a concise operator brief for the top three founders.",
] as const;

export function OperatorAskCommandWidget({
  profileCount,
  tenantName,
  tenantSlug,
}: {
  profileCount: number;
  tenantName: string;
  tenantSlug: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [askState, setAskState] = useState<AskState>({ status: "idle", answer: null, meta: null, error: null });
  const askHref = `/api/accelerator/generated-directory/ask?tenantSlug=${encodeURIComponent(tenantSlug)}&questionText=${encodeURIComponent(questionText)}`;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  async function submitAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = questionText.trim();
    if (!question) return;

    if (typeof window.fetch !== "function") {
      window.location.href = askHref;
      return;
    }

    setAskState((current) => ({ status: "running", answer: current.answer, meta: current.meta, error: null }));
    setAskState(await submitGeneratedDirectoryAsk({ questionText: question, tenantSlug }));
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-end justify-end">
      {!open ? (
        <AskFloatingButton onOpen={() => setOpen(true)} />
      ) : (
        <AskCommandPanel
          askHref={askHref}
          askState={askState}
          inputRef={inputRef}
          profileCount={profileCount}
          questionText={questionText}
          tenantName={tenantName}
          onClose={() => setOpen(false)}
          onQuestionTextChange={setQuestionText}
          onSubmit={submitAsk}
        />
      )}
    </div>
  );
}

function AskFloatingButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex h-[38px] items-center gap-[8px] rounded-full border border-[#1B1B18] bg-[#1B1B18] px-[15px] text-[12.5px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_4px_14px_rgba(27,27,24,0.18)] transition hover:-translate-y-[1px]"
    >
      <Sparkles className="h-3 w-3 text-[#B8A4F0]" strokeWidth={1.8} />
      Ask
      <span className="inline-flex h-[16px] items-center rounded-[4px] bg-white/10 px-[5px] font-mono text-[10px] text-white/75">
        ⌘K
      </span>
    </button>
  );
}

function AskCommandPanel({
  askHref,
  askState,
  inputRef,
  profileCount,
  questionText,
  tenantName,
  onClose,
  onQuestionTextChange,
  onSubmit,
}: {
  askHref: string;
  askState: AskState;
  inputRef: RefObject<HTMLInputElement | null>;
  profileCount: number;
  questionText: string;
  tenantName: string;
  onClose: () => void;
  onQuestionTextChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="flex max-h-[min(72vh,680px)] w-[min(460px,calc(100vw-32px))] flex-col overflow-hidden rounded-[14px] border border-[rgba(27,27,24,0.10)] bg-white shadow-[0_1px_2px_rgba(27,27,24,0.04),0_6px_16px_rgba(27,27,24,0.06),0_24px_48px_rgba(27,27,24,0.09)]">
      <AskCommandHeader profileCount={profileCount} tenantName={tenantName} onClose={onClose} />
      <AskCommandBody askState={askState} onQuestionTextChange={onQuestionTextChange} />
      <AskCommandForm
        askHref={askHref}
        askState={askState}
        inputRef={inputRef}
        questionText={questionText}
        onQuestionTextChange={onQuestionTextChange}
        onSubmit={onSubmit}
      />
    </div>
  );
}

function AskCommandHeader({
  onClose,
  profileCount,
  tenantName,
}: {
  onClose: () => void;
  profileCount: number;
  tenantName: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.06)] px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-[22px] w-[22px] place-items-center text-[#5B3FCC]">
          <Sparkles className="h-[15px] w-[15px]" strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-[#1B1B18]">Ask directory</div>
          <div className="mt-[1px] truncate font-mono text-[10.5px] text-[#87857C]">
            {profileCount} profiles · {tenantName} · generated artifact
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label="Close Ask"
        onClick={onClose}
        className="grid h-6 w-6 place-items-center rounded-[5px] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
      >
        <X className="h-3 w-3" strokeWidth={1.8} />
      </button>
    </div>
  );
}

function AskCommandBody({
  askState,
  onQuestionTextChange,
}: {
  askState: AskState;
  onQuestionTextChange: (value: string) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      {askState.error ? <AskErrorMessage message={askState.error} /> : null}
      {askState.answer ? (
        <AskAnswerResult answer={askState.answer} meta={askState.meta} />
      ) : (
        <AskSuggestedPrompts onSelect={onQuestionTextChange} />
      )}
    </div>
  );
}

function AskErrorMessage({ message }: { message: string }) {
  return (
    <div className="mb-3 rounded-[10px] border border-[rgba(176,115,0,0.24)] bg-[#FBF3DF] px-3 py-2 text-[12.5px] leading-5 text-[#7A5A00]">
      {message}
    </div>
  );
}

function AskAnswerResult({ answer, meta }: { answer: string; meta: string | null }) {
  return (
    <div className="rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] p-3">
      {meta ? <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.05em] text-[#9C9C98]">{meta}</div> : null}
      <div className="whitespace-pre-wrap text-[12.5px] leading-5 text-[#1B1B18]">{answer}</div>
    </div>
  );
}

function AskSuggestedPrompts({ onSelect }: { onSelect: (value: string) => void }) {
  return (
    <div>
      <div className="mb-3 text-[12.5px] leading-[1.55] text-[#87857C]">
        Ask against the generated directory artifact. Answers use the saved tenant directory data, not a generic chat context.
      </div>
      <div className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
        Suggested
      </div>
      {GENERATED_DIRECTORY_ASK_PROMPTS.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="block w-full border-b border-[rgba(27,27,24,0.06)] py-[10px] text-left text-[13px] text-[#1B1B18] transition hover:pl-1 hover:opacity-60 last:border-b-0"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}

function AskCommandForm({
  askHref,
  askState,
  inputRef,
  questionText,
  onQuestionTextChange,
  onSubmit,
}: {
  askHref: string;
  askState: AskState;
  inputRef: RefObject<HTMLInputElement | null>;
  questionText: string;
  onQuestionTextChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const hasQuestion = questionText.trim().length > 0;

  return (
    <form className="border-t border-[rgba(27,27,24,0.06)] px-4 py-3" onSubmit={onSubmit}>
      <input
        ref={inputRef}
        className="block w-full min-w-0 border-0 bg-transparent text-[13px] text-[#1B1B18] outline-none placeholder:text-[#87857C]"
        onChange={(event) => onQuestionTextChange(event.target.value)}
        placeholder={askState.answer ? "Ask a follow-up about this directory..." : "Ask about members, intros, mentors, or documents..."}
        value={questionText}
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          disabled={!hasQuestion || askState.status === "running"}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] bg-[#5B3FCC] text-white transition disabled:cursor-not-allowed disabled:bg-[#D5D3CB]"
        >
          {askState.status === "running" ? <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} /> : <Send className="h-3 w-3" strokeWidth={2} />}
        </button>
        <div className="min-w-0 text-[11.5px] text-[#87857C]">Answers stay in this floating command bar.</div>
        {hasQuestion ? <a className="ml-auto shrink-0 text-[11.5px] font-medium text-[#5B3FCC]" href={askHref}>Open</a> : null}
      </div>
    </form>
  );
}

async function submitGeneratedDirectoryAsk(args: { questionText: string; tenantSlug: string }): Promise<AskState> {
  try {
    const response = await fetch("/api/accelerator/generated-directory/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw new Error(readPayloadString(payload.error) ?? `Ask failed with HTTP ${response.status}.`);
    const answer = readPayloadString(payload.answer);
    if (!answer) throw new Error("Ask returned no answer text.");
    return {
      status: "succeeded",
      answer,
      meta: [readPayloadString(payload.provider), readPayloadString(payload.model)].filter(Boolean).join(" / ") || null,
      error: null,
    };
  } catch (error) {
    return {
      status: "failed",
      answer: null,
      meta: null,
      error: error instanceof Error ? error.message : "Ask failed.",
    };
  }
}

function readPayloadString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
