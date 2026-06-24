"use client";

import { useState } from "react";
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import type {
  SuperAdminInboxMemberOption,
  SuperAdminInboxSourceKind,
  SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { inboxClassNames } from "./SuperAdminInboxTokens";

const SOURCE_OPTIONS: readonly { label: string; value: SuperAdminInboxSourceKind }[] = [
  { label: "Forwarded email", value: "email_forward" },
  { label: "Meeting notes", value: "meeting_notes" },
  { label: "Operator note", value: "operator_note" },
  { label: "Client upload", value: "client_upload" },
  { label: "Other", value: "other" },
] as const;

type CaptureFormState = {
  expectedArtifact: string;
  humanJudgmentNotes: string;
  managedObjectId: string;
  priority: "low" | "normal" | "high" | "urgent";
  requestedOutcome: string;
  sourceKind: SuperAdminInboxSourceKind;
  sourceText: string;
  title: string;
};

const EMPTY_FORM: CaptureFormState = {
  expectedArtifact: "",
  humanJudgmentNotes: "",
  managedObjectId: "",
  priority: "normal",
  requestedOutcome: "",
  sourceKind: "email_forward",
  sourceText: "",
  title: "",
};

export function CapturePanel({
  backendReady,
  defaultOpen = true,
  memberOptions,
  onCaptured,
  selectedTenant,
}: {
  backendReady: boolean;
  defaultOpen?: boolean;
  memberOptions: readonly SuperAdminInboxMemberOption[];
  onCaptured: (item: SuperAdminInboxWorkItem) => void;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const [form, setForm] = useState<CaptureFormState>(EMPTY_FORM);
  const [open, setOpen] = useState(defaultOpen);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedMember = memberOptions.find((member) => member.managedObjectId === form.managedObjectId) ?? null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!backendReady || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const workItem = await postWorkItem({ form, selectedMember, selectedTenant });
      onCaptured(workItem);
      setForm(EMPTY_FORM);
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to capture EA work item.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={inboxClassNames.panel}>
      <CaptureHeader onToggle={() => setOpen((current) => !current)} open={open} />
      {open ? (
        <form className="grid gap-4 px-5 py-5" onSubmit={submit}>
          <CaptureFields
            disabled={!backendReady || submitting}
            form={form}
            memberOptions={memberOptions}
            setForm={setForm}
          />
          {error ? <InlineError message={error} /> : null}
          <button
            className={`${inboxClassNames.primaryButton} h-10`}
            disabled={!backendReady || submitting}
            type="submit"
          >
            {submitting ? "Capturing..." : "Capture work item"}
          </button>
        </form>
      ) : (
        <div className={inboxClassNames.softBar}>
          Open this when new client work arrives. The queue stays focused on the selected item.
        </div>
      )}
    </section>
  );
}

function CaptureHeader({
  onToggle,
  open,
}: {
  onToggle: () => void;
  open: boolean;
}) {
  return (
    <button
      className={inboxClassNames.panelToggle}
      onClick={onToggle}
      type="button"
    >
      <span>
        <span className={inboxClassNames.titleSmall}>Capture work</span>
        <span className={`mt-1 block ${inboxClassNames.bodyText}`}>
          Persist the inbound request before automation exists.
        </span>
      </span>
      <span className={inboxClassNames.monoPill}>
        {open ? "Close" : "New"}
      </span>
    </button>
  );
}

function CaptureFields({
  disabled,
  form,
  memberOptions,
  setForm,
}: {
  disabled: boolean;
  form: CaptureFormState;
  memberOptions: readonly SuperAdminInboxMemberOption[];
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
}) {
  return (
    <>
      <TextField disabled={disabled} formKey="title" label="Title" placeholder="Prepare May board follow-up" setForm={setForm} value={form.title} />
      <div className="grid gap-3 sm:grid-cols-2">
        <SourceField disabled={disabled} setForm={setForm} value={form.sourceKind} />
        <PriorityField disabled={disabled} setForm={setForm} value={form.priority} />
      </div>
      <MemberField disabled={disabled} memberOptions={memberOptions} setForm={setForm} value={form.managedObjectId} />
      <TextField disabled={disabled} formKey="requestedOutcome" label="Requested outcome" placeholder="Client-ready summary, document, reply, or next action" setForm={setForm} value={form.requestedOutcome} />
      <TextField disabled={disabled} formKey="expectedArtifact" label="Expected artifact" placeholder="Reply draft, memo, deck update, spreadsheet, or client-visible note" setForm={setForm} value={form.expectedArtifact} />
      <TextField disabled={disabled} formKey="humanJudgmentNotes" label="Human judgment points" placeholder="What must the EA decide before this is safe to ship?" setForm={setForm} value={form.humanJudgmentNotes} />
      <SourceTextField disabled={disabled} setForm={setForm} value={form.sourceText} />
    </>
  );
}

function TextField({
  disabled,
  formKey,
  label,
  placeholder,
  setForm,
  value,
}: {
  disabled: boolean;
  formKey: "expectedArtifact" | "humanJudgmentNotes" | "requestedOutcome" | "title";
  label: string;
  placeholder: string;
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
  value: string;
}) {
  return (
    <Field label={label}>
      <input
        className={inputClassName}
        disabled={disabled}
        onChange={(event) => setForm((current) => ({ ...current, [formKey]: event.target.value }))}
        placeholder={placeholder}
        value={value}
      />
    </Field>
  );
}

function SourceField({
  disabled,
  setForm,
  value,
}: {
  disabled: boolean;
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
  value: SuperAdminInboxSourceKind;
}) {
  return (
    <Field label="Source">
      <select
        className={inputClassName}
        disabled={disabled}
        onChange={(event) => setForm((current) => ({ ...current, sourceKind: event.target.value as SuperAdminInboxSourceKind }))}
        value={value}
      >
        {SOURCE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </Field>
  );
}

function PriorityField({
  disabled,
  setForm,
  value,
}: {
  disabled: boolean;
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
  value: CaptureFormState["priority"];
}) {
  return (
    <Field label="Priority">
      <select
        className={inputClassName}
        disabled={disabled}
        onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as CaptureFormState["priority"] }))}
        value={value}
      >
        <option value="low">Low</option>
        <option value="normal">Normal</option>
        <option value="high">High</option>
        <option value="urgent">Urgent</option>
      </select>
    </Field>
  );
}

function MemberField({
  disabled,
  memberOptions,
  setForm,
  value,
}: {
  disabled: boolean;
  memberOptions: readonly SuperAdminInboxMemberOption[];
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
  value: string;
}) {
  return (
    <Field label="Member / managed object">
      <select
        className={inputClassName}
        disabled={disabled}
        onChange={(event) => setForm((current) => ({ ...current, managedObjectId: event.target.value }))}
        value={value}
      >
        <option value="">Tenant-wide work item</option>
        {memberOptions.map((member) => (
          <option key={member.managedObjectId} value={member.managedObjectId}>
            {member.companyName ? `${member.label} / ${member.companyName}` : member.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function SourceTextField({
  disabled,
  setForm,
  value,
}: {
  disabled: boolean;
  setForm: Dispatch<SetStateAction<CaptureFormState>>;
  value: string;
}) {
  return (
    <Field label="Inbound source text">
      <textarea
        className={`${inputClassName} min-h-[136px] resize-y py-2 leading-5`}
        disabled={disabled}
        onChange={(event) => setForm((current) => ({ ...current, sourceText: event.target.value }))}
        placeholder="Paste the email, meeting note, client ask, or operator note here."
        value={value}
      />
    </Field>
  );
}

async function postWorkItem(args: {
  form: CaptureFormState;
  selectedMember: SuperAdminInboxMemberOption | null;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const response = await fetch("/api/admin/accelerator/inbox/work-items", {
    body: JSON.stringify({
      managedObjectId: args.selectedMember?.managedObjectId ?? null,
      memberId: args.selectedMember?.memberId ?? null,
      expectedArtifact: args.form.expectedArtifact,
      humanJudgmentNotes: args.form.humanJudgmentNotes,
      priority: args.form.priority,
      requestedOutcome: args.form.requestedOutcome,
      sourceKind: args.form.sourceKind,
      sourceText: args.form.sourceText,
      tenantSlug: args.selectedTenant.tenantSlug,
      title: args.form.title,
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = await response.json() as { error?: string; workItem?: SuperAdminInboxWorkItem };
  if (!response.ok || !payload.workItem) {
    throw new Error(payload.error ?? "Failed to capture EA work item.");
  }
  return payload.workItem;
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className={inboxClassNames.field}>
      <span className={inboxClassNames.caption}>{label}</span>
      {children}
    </label>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className={inboxClassNames.error}>
      {message}
    </div>
  );
}

const inputClassName = inboxClassNames.formInput;
