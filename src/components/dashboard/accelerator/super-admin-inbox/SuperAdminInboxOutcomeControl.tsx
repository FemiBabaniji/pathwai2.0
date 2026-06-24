"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { SuperAdminInboxWorkItem } from "@/lib/accelerator/platform/super-admin-inbox";
import { inboxClassNames } from "./SuperAdminInboxTokens";

export type OutcomeInput = {
  artifactLabel: string;
  artifactUrl: string;
  outcomeNotes: string;
};

export function OutcomeControl({
  item,
  onRecordOutcome,
  submitting,
}: {
  item: SuperAdminInboxWorkItem;
  onRecordOutcome: (item: SuperAdminInboxWorkItem, input: OutcomeInput) => void;
  submitting: boolean;
}) {
  const [input, setInput] = useState<OutcomeInput>({ artifactLabel: "", artifactUrl: "", outcomeNotes: "" });
  const alreadyRecorded = Boolean(item.triage.manualOutcomeNotes);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || alreadyRecorded) return;
    onRecordOutcome(item, input);
  }

  return (
    <form className={`${inboxClassNames.sectionSurface} grid gap-3 p-4`} onSubmit={submit}>
      <div className={inboxClassNames.caption}>Manual outcome</div>
      {alreadyRecorded ? (
        <div className="coarray-type-note coarray-ws-text-ink">{item.triage.manualOutcomeNotes}</div>
      ) : (
        <OutcomeFields input={input} setInput={setInput} submitting={submitting} />
      )}
      <button
        className={`${inboxClassNames.primaryButton} h-8 w-fit`}
        disabled={submitting || alreadyRecorded}
        type="submit"
      >
        {alreadyRecorded ? "Outcome recorded" : submitting ? "Recording..." : "Record outcome"}
      </button>
    </form>
  );
}

function OutcomeFields({
  input,
  setInput,
  submitting,
}: {
  input: OutcomeInput;
  setInput: (input: OutcomeInput) => void;
  submitting: boolean;
}) {
  return (
    <>
      <textarea
        className={`${outcomeInputClassName} min-h-[72px] resize-y py-2`}
        disabled={submitting}
        onChange={(event) => setInput({ ...input, outcomeNotes: event.target.value })}
        placeholder="What did the EA actually ship or decide?"
        value={input.outcomeNotes}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          className={outcomeInputClassName}
          disabled={submitting}
          onChange={(event) => setInput({ ...input, artifactLabel: event.target.value })}
          placeholder="Artifact label"
          value={input.artifactLabel}
        />
        <input
          className={outcomeInputClassName}
          disabled={submitting}
          onChange={(event) => setInput({ ...input, artifactUrl: event.target.value })}
          placeholder="Artifact URL or path"
          value={input.artifactUrl}
        />
      </div>
    </>
  );
}

const outcomeInputClassName = "h-9 w-full rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 coarray-type-note coarray-ws-text-ink outline-none transition coarray-ws-placeholder-faint coarray-ws-focus coarray-ws-input-disabled disabled:cursor-not-allowed disabled:opacity-70";
