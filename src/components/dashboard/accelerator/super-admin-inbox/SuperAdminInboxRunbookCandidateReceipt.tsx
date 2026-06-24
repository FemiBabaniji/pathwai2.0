import { inboxClassNames } from "./SuperAdminInboxTokens";

export function CandidateReceipt({ candidate }: { candidate: Record<string, unknown> }) {
  const steps = readStringArray(candidate.draftSteps);
  const inputs = readStringArray(candidate.requiredInputs);
  const outputs = readStringArray(candidate.expectedOutputs);
  return (
    <div className={inboxClassNames.successReceipt}>
      <div className="coarray-type-mono">{readCandidateId(candidate)}</div>
      <CandidateList label="Steps" values={steps} />
      <CandidateList label="Inputs" values={inputs} />
      <CandidateList label="Outputs" values={outputs} />
    </div>
  );
}

function CandidateList({ label, values }: { label: string; values: readonly string[] }) {
  if (values.length === 0) return null;
  return (
    <div>
      <div className="font-medium">{label}</div>
      <ul className="mt-1 list-inside list-disc">
        {values.map((value) => <li key={value}>{value}</li>)}
      </ul>
    </div>
  );
}

function readCandidateId(candidate: Record<string, unknown>) {
  const value = candidate.candidateId;
  return typeof value === "string" ? value : "runbook candidate persisted";
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}
