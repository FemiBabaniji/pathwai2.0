import { useEffect, useState } from "react";

type QuestionnaireInspectorEditableFieldProps = {
  description: string;
  label: string;
  multiline?: boolean;
  onCommit: (value: string) => void;
  placeholder?: string;
  value: string;
};

export function QuestionnaireInspectorEditableField({
  description,
  label,
  multiline = false,
  onCommit,
  placeholder,
  value,
}: QuestionnaireInspectorEditableFieldProps) {
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
  }, [value]);

  function commitDraft(nextValue: string) {
    if (nextValue === value) return;
    onCommit(nextValue);
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div>
        <div className="insp-row-l">{label}</div>
        <div className="insp-row-sub">{description}</div>
      </div>
      {multiline ? (
        <textarea
          aria-label={label}
          onBlur={(event) => commitDraft(event.currentTarget.value)}
          onChange={(event) => setDraftValue(event.target.value)}
          placeholder={placeholder}
          rows={4}
          value={draftValue}
        />
      ) : (
        <input
          aria-label={label}
          onBlur={(event) => commitDraft(event.currentTarget.value)}
          onChange={(event) => setDraftValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.currentTarget.blur();
          }}
          placeholder={placeholder}
          type="text"
          value={draftValue}
        />
      )}
    </div>
  );
}
