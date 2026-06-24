"use client";

import type { CSSProperties } from "react";
import { readQuestionnaireQuestionContractMetadata } from "@/lib/accelerator/questionnaire-block-metadata";
import type { FounderQuestionnaireFieldTemplate } from "@/lib/accelerator/portfolio/schema";

type MemberIntakeFileRef = {
  lastModified: number;
  name: string;
  size: number;
  type: string;
};
type MemberIntakeSeriesValue = Record<string, string>;
export type MemberIntakeAnswer = MemberIntakeSeriesValue | readonly MemberIntakeFileRef[] | readonly string[] | string;

export function GeneratedPortalMemberIntakeFieldControl({
  field,
  onChange,
  value,
}: {
  field: FounderQuestionnaireFieldTemplate;
  onChange: (value: MemberIntakeAnswer) => void;
  value: MemberIntakeAnswer;
}) {
  const contract = readQuestionnaireQuestionContractMetadata(field.metadata?.questionContract);
  const contractType = contract?.questionType;
  const scalar = answerToInputValue(value);

  if (contractType === "image_upload" || contractType === "file_upload") {
    return (
      <input
        accept={contractType === "image_upload" ? "image/*" : undefined}
        data-question-contract-type={contractType}
        onChange={(event) => onChange(fileRefs(event.currentTarget.files))}
        required={field.required}
        style={inputStyle}
        type="file"
      />
    );
  }
  if (contractType === "multi_select" || contractType === "tag_picker" || field.type === "multi_select") {
    return field.options.length > 0 ? (
      <select
        data-question-contract-type={contractType ?? field.type}
        multiple
        onChange={(event) => onChange([...event.currentTarget.selectedOptions].map((option) => option.value))}
        required={field.required}
        style={inputStyle}
        value={answerToStringList(value)}
      >
        {field.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    ) : (
      <textarea
        data-question-contract-type={contractType ?? field.type}
        onChange={(event) => onChange(splitDelimitedValues(event.currentTarget.value))}
        placeholder="Enter values separated by commas"
        required={field.required}
        rows={3}
        style={inputStyle}
        value={answerToStringList(value).join(", ")}
      />
    );
  }
  if (contractType === "select" || field.type === "single_select") {
    return (
      <select
        data-question-contract-type={contractType ?? field.type}
        onChange={(event) => onChange(event.currentTarget.value)}
        required={field.required}
        style={inputStyle}
        value={scalar}
      >
        <option value="">Choose one</option>
        {field.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    );
  }
  if (contractType === "url_list") {
    return (
      <textarea
        data-question-contract-type={contractType}
        onChange={(event) => onChange(splitLines(event.currentTarget.value))}
        placeholder="https://example.com"
        required={field.required}
        rows={3}
        style={inputStyle}
        value={answerToStringList(value).join("\n")}
      />
    );
  }
  if (contractType === "time_series") {
    return <TimeSeriesControl onChange={onChange} required={field.required} value={answerToSeriesValue(value)} />;
  }
  if (contractType === "repeating") {
    return (
      <textarea
        data-question-contract-type={contractType}
        onChange={(event) => onChange(splitLines(event.currentTarget.value))}
        placeholder="One entry per line"
        required={field.required}
        rows={6}
        style={inputStyle}
        value={answerToStringList(value).join("\n")}
      />
    );
  }
  if (contractType === "long_text" || field.type === "textarea") {
    return (
      <textarea
        data-question-contract-type={contractType ?? field.type}
        onChange={(event) => onChange(event.currentTarget.value)}
        required={field.required}
        rows={4}
        style={inputStyle}
        value={scalar}
      />
    );
  }
  return (
    <input
      data-question-contract-type={contractType ?? field.type}
      onChange={(event) => onChange(event.currentTarget.value)}
      required={field.required}
      style={inputStyle}
      type={inputTypeForField(field, contractType)}
      value={scalar}
    />
  );
}

const timeSeriesPeriods = [
  ["m5", "M-5"],
  ["m4", "M-4"],
  ["m3", "M-3"],
  ["m2", "M-2"],
  ["m1", "M-1"],
  ["current", "Now"],
] as const;

function TimeSeriesControl({
  onChange,
  required,
  value,
}: {
  onChange: (value: MemberIntakeAnswer) => void;
  required: boolean;
  value: MemberIntakeSeriesValue;
}) {
  return (
    <div data-question-contract-type="time_series" style={timeSeriesStyle}>
      {timeSeriesPeriods.map(([key, label]) => (
        <label key={key} style={seriesFieldStyle}>
          <span style={seriesLabelStyle}>{label}</span>
          <input
            onChange={(event) => onChange({ ...value, [key]: event.currentTarget.value })}
            required={required}
            style={inputStyle}
            type="number"
            value={value[key] ?? ""}
          />
        </label>
      ))}
    </div>
  );
}

function answerToInputValue(value: MemberIntakeAnswer) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return answerToStringList(value).join(", ");
  return "";
}

function answerToSeriesValue(value: MemberIntakeAnswer): MemberIntakeSeriesValue {
  return isSeriesValue(value) ? value : {};
}

function isSeriesValue(value: MemberIntakeAnswer): value is MemberIntakeSeriesValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function answerToStringList(value: MemberIntakeAnswer): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value !== "string") return [];
  return splitLines(value);
}

function fileRefs(files: FileList | null): MemberIntakeFileRef[] {
  return Array.from(files ?? []).map((file) => ({
    lastModified: file.lastModified,
    name: file.name,
    size: file.size,
    type: file.type,
  }));
}

function splitDelimitedValues(value: string) {
  return value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
}

function splitLines(value: string) {
  return value.split(/\n/).map((item) => item.trim()).filter(Boolean);
}

function inputTypeForField(field: FounderQuestionnaireFieldTemplate, contractType: string | null | undefined) {
  if (contractType === "number" || field.type === "number") return "number";
  if (field.validation?.format === "url") return "url";
  if (field.validation?.format === "email") return "email";
  return "text";
}

const inputStyle = {
  width: "100%",
  border: "1px solid rgba(0,0,0,0.12)",
  borderRadius: 6,
  padding: "10px 11px",
  font: "inherit",
  color: "#1a1a19",
  background: "#fff",
} satisfies CSSProperties;

const timeSeriesStyle = { display: "grid", gap: 8, gridTemplateColumns: "repeat(6, minmax(0, 1fr))" } satisfies CSSProperties;
const seriesFieldStyle = { display: "grid", gap: 4 } satisfies CSSProperties;
const seriesLabelStyle = { color: "#6b6a65", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 10 } satisfies CSSProperties;
