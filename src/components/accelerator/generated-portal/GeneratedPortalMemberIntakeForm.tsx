"use client";

import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import type { AcceleratorTenantPortalMemberInstantiationSourceIntake } from "@/lib/accelerator/state-engine";
import {
  GeneratedPortalMemberIntakeFieldControl,
  type MemberIntakeAnswer,
} from "./GeneratedPortalMemberIntakeFieldControl";

export function GeneratedPortalMemberIntakeForm({
  sourceIntake,
}: {
  sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake;
}) {
  const fields = useMemo(() => sourceIntake.plan.requestBlocks.flatMap((block) => (
    block.fields.map((field) => ({
      block,
      field,
      key: field.id,
    }))
  )), [sourceIntake]);
  const [answers, setAnswers] = useState<Record<string, MemberIntakeAnswer>>(() => Object.fromEntries(fields.map((item) => [item.key, ""])));
  const [status, setStatus] = useState<"idle" | "submitting" | "submitted" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setMessage(null);
    try {
      const response = await fetch(sourceIntake.submitRoute, {
        method: sourceIntake.submitMethod,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const payload = await response.json() as { error?: string; submissionCount?: number };
      if (!response.ok) throw new Error(payload.error ?? "Member intake submission failed.");
      setStatus("submitted");
      setMessage(`${payload.submissionCount ?? 0} source workflow${payload.submissionCount === 1 ? "" : "s"} started. Your portal data is being prepared.`);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Member intake submission failed.");
    }
  }

  return (
    <form onSubmit={submit} style={formStyle}>
      <div style={formHeaderStyle}>
        <p style={eyebrowStyle}>Member setup</p>
        <h2 style={headingStyle}>Complete portal intake</h2>
        <p style={bodyStyle}>
          These answers create the source event that activates your portal object and fills the widgets below.
        </p>
      </div>
      <div style={metaStyle}>
        <span>Plan {sourceIntake.intakePlanId}</span>
        <span>{sourceIntake.plan.contracts.length} source contracts</span>
        <span>{sourceIntake.businessFunctionIds.length} widget functions</span>
      </div>
      {sourceIntake.plan.requestBlocks.map((block) => (
        <section key={block.id} style={blockStyle}>
          <div style={blockHeaderStyle}>
            <h3 style={blockTitleStyle}>{block.title}</h3>
            <span style={pillStyle}>{block.fields.length} fields</span>
          </div>
          {block.description ? <p style={bodyStyle}>{block.description}</p> : null}
          <div style={fieldGridStyle}>
            {block.fields.map((field) => (
              <label key={field.id} style={fieldStyle}>
                <span style={labelStyle}>
                  {field.label}
                  {field.required ? <span style={requiredStyle}> required</span> : null}
                </span>
                <GeneratedPortalMemberIntakeFieldControl
                  field={field}
                  onChange={(value) => setAnswers((current) => ({ ...current, [field.id]: value }))}
                  value={answers[field.id] ?? ""}
                />
                {field.helpText ? <span style={helpStyle}>{field.helpText}</span> : null}
              </label>
            ))}
          </div>
        </section>
      ))}
      <div style={footerStyle}>
        <button disabled={status === "submitting" || status === "submitted"} style={buttonStyle} type="submit">
          {status === "submitting" ? "Submitting..." : status === "submitted" ? "Submitted" : "Submit intake"}
        </button>
        {message ? <p style={status === "error" ? errorStyle : successStyle}>{message}</p> : null}
      </div>
    </form>
  );
}

const formStyle = {
  maxWidth: 960,
  margin: "0 auto 18px",
  background: "#fff",
  border: "1px solid rgba(0,0,0,0.08)",
  borderRadius: 8,
  padding: 24,
} satisfies CSSProperties;

const formHeaderStyle = { marginBottom: 14 } satisfies CSSProperties;

const eyebrowStyle = {
  margin: "0 0 6px",
  color: "#6b6a65",
  fontSize: 12,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
} satisfies CSSProperties;

const headingStyle = { margin: "0 0 8px", fontSize: 22, lineHeight: 1.2 } satisfies CSSProperties;
const bodyStyle = { margin: 0, color: "#6b6a65", fontSize: 13, lineHeight: 1.55 } satisfies CSSProperties;

const metaStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  marginBottom: 16,
  color: "#6b6a65",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: 11,
} satisfies CSSProperties;

const blockStyle = {
  border: "1px solid rgba(0,0,0,0.08)",
  borderRadius: 8,
  padding: 16,
  marginTop: 12,
  background: "#fafaf8",
} satisfies CSSProperties;

const blockHeaderStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 } satisfies CSSProperties;
const blockTitleStyle = { margin: 0, fontSize: 15 } satisfies CSSProperties;
const pillStyle = { border: "1px solid rgba(0,0,0,0.08)", borderRadius: 999, padding: "3px 8px", fontSize: 11, color: "#6b6a65" } satisfies CSSProperties;

const fieldGridStyle = { display: "grid", gap: 12, marginTop: 14 } satisfies CSSProperties;
const fieldStyle = { display: "grid", gap: 6 } satisfies CSSProperties;
const labelStyle = { color: "#1a1a19", fontSize: 13, fontWeight: 600 } satisfies CSSProperties;
const requiredStyle = { color: "#a32d2d", fontSize: 11, fontWeight: 500 } satisfies CSSProperties;

const helpStyle = { color: "#6b6a65", fontSize: 12, lineHeight: 1.45 } satisfies CSSProperties;
const footerStyle = { display: "flex", alignItems: "center", gap: 12, marginTop: 18, flexWrap: "wrap" } satisfies CSSProperties;
const buttonStyle = { border: 0, borderRadius: 6, background: "#1a1a19", color: "#fff", padding: "10px 14px", fontWeight: 700, cursor: "pointer" } satisfies CSSProperties;
const successStyle = { ...bodyStyle, color: "#1d9e75" } satisfies CSSProperties;
const errorStyle = { ...bodyStyle, color: "#a32d2d" } satisfies CSSProperties;
