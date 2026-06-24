import { Check, ExternalLink, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { workspaceReleaseReviewClassNames } from "./AcceleratorWorkspaceBuilderTokens";

export type AcceleratorWorkspaceReleaseReviewModel = {
  approvals: {
    meta: string;
    status: string;
    title: string;
  };
  diffHash: string;
  diffRows: readonly string[];
  readiness: {
    label: string;
    passed: boolean;
    sub: string;
  }[];
};

export type AcceleratorWorkspaceReleaseProvisioningFact = {
  label: string;
  value: string;
};

export type AcceleratorWorkspaceReleaseProvisioningModel = {
  appUrl: string;
  title: string;
  eyebrow: string;
  linkLabel: string;
  facts: readonly AcceleratorWorkspaceReleaseProvisioningFact[];
};

export type AcceleratorWorkspacePublishIntentFact = {
  label: string;
  value: string;
};

export function AcceleratorWorkspaceCommunitySelfServeIntentControl({
  checked,
  children,
  onCheckedChange,
}: {
  checked: boolean;
  children: ReactNode;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <section className={workspaceReleaseReviewClassNames.selfServePanel}>
      <label className={workspaceReleaseReviewClassNames.selfServeLabel}>
        <input
          checked={checked}
          className={workspaceReleaseReviewClassNames.selfServeCheckbox}
          onChange={(event) => onCheckedChange(event.target.checked)}
          type="checkbox"
        />
        <span>{children}</span>
      </label>
    </section>
  );
}

export function AcceleratorWorkspacePublishIntentEvidenceSurface({
  confirmationPhrase,
  connectorFacts,
  facts,
  onConfirmationPhraseChange,
  requiredPhrase,
}: {
  confirmationPhrase: string;
  connectorFacts: readonly AcceleratorWorkspacePublishIntentFact[];
  facts: readonly AcceleratorWorkspacePublishIntentFact[];
  onConfirmationPhraseChange: (value: string) => void;
  requiredPhrase: string;
}) {
  return (
    <section className={workspaceReleaseReviewClassNames.publishIntentPanel}>
      <div className={workspaceReleaseReviewClassNames.publishIntentSurface}>
        <div className={workspaceReleaseReviewClassNames.publishIntentFactGrid}>
          {facts.map((fact) => <AcceleratorWorkspacePublishIntentFactRow fact={fact} key={fact.label} />)}
        </div>
        <div className={workspaceReleaseReviewClassNames.publishIntentConnectorSurface}>
          <p className={workspaceReleaseReviewClassNames.publishIntentSectionLabel}>Connector bindings</p>
          <div className={workspaceReleaseReviewClassNames.publishIntentConnectorBody}>
            {connectorFacts.map((fact) => (
              <div className={workspaceReleaseReviewClassNames.publishIntentConnectorRow} key={fact.label}>
                <AcceleratorWorkspacePublishIntentFactRow fact={fact} />
              </div>
            ))}
          </div>
        </div>
        <label className={workspaceReleaseReviewClassNames.publishIntentInputLabel}>
          <span className={workspaceReleaseReviewClassNames.publishIntentSectionLabel}>Confirmation phrase</span>
          <input
            className={workspaceReleaseReviewClassNames.publishIntentInput}
            onChange={(event) => onConfirmationPhraseChange(event.target.value)}
            placeholder={requiredPhrase}
            value={confirmationPhrase}
          />
        </label>
      </div>
    </section>
  );
}

function AcceleratorWorkspacePublishIntentFactRow({
  fact,
}: {
  fact: AcceleratorWorkspacePublishIntentFact;
}) {
  return (
    <div className={workspaceReleaseReviewClassNames.publishIntentFact}>
      <p className={workspaceReleaseReviewClassNames.publishIntentFactLabel}>{fact.label}</p>
      <p className={workspaceReleaseReviewClassNames.publishIntentFactValue}>{fact.value}</p>
    </div>
  );
}

export function AcceleratorWorkspaceReleaseReviewSurface({
  model,
}: {
  model: AcceleratorWorkspaceReleaseReviewModel;
}) {
  const passed = model.readiness.filter((row) => row.passed).length;
  return (
    <main className={workspaceReleaseReviewClassNames.page}>
      <div className={workspaceReleaseReviewClassNames.grid}>
        <ReleaseCard meta={`${passed} of ${model.readiness.length} checks passing`} title="Readiness">
          <div className={workspaceReleaseReviewClassNames.checkList}>
            {model.readiness.map((row) => <ReleaseReadinessRow key={row.label} row={row} />)}
          </div>
        </ReleaseCard>
        <ReleaseCard meta="draft -> next release" title="Diff summary">
          <div className={workspaceReleaseReviewClassNames.diffList}>
            {model.diffRows.map((row) => <ReleaseDiffRow key={row} row={row} />)}
          </div>
          <div className={workspaceReleaseReviewClassNames.hash}>
            Hash: <span className={workspaceReleaseReviewClassNames.hashCode}>{model.diffHash}</span>
          </div>
        </ReleaseCard>
        <ReleaseCard className={workspaceReleaseReviewClassNames.spanFull} meta={model.approvals.meta} title="Approvals">
          <div className={workspaceReleaseReviewClassNames.approvalBody}>
            <div>
              <div className={workspaceReleaseReviewClassNames.checkLabel}>{model.approvals.title}</div>
              <div className={workspaceReleaseReviewClassNames.checkSub}>{model.approvals.status}</div>
            </div>
          </div>
        </ReleaseCard>
      </div>
    </main>
  );
}

function ReleaseCard({
  children,
  className = "",
  meta,
  title,
}: {
  children: ReactNode;
  className?: string;
  meta: string;
  title: string;
}) {
  return (
    <section className={`${workspaceReleaseReviewClassNames.card} ${className}`}>
      <div className={workspaceReleaseReviewClassNames.cardHeader}>
        <span className={workspaceReleaseReviewClassNames.cardTitle}>{title}</span>
        <span className={workspaceReleaseReviewClassNames.cardMeta}>{meta}</span>
      </div>
      {children}
    </section>
  );
}

function ReleaseReadinessRow({
  row,
}: {
  row: AcceleratorWorkspaceReleaseReviewModel["readiness"][number];
}) {
  return (
    <div className={workspaceReleaseReviewClassNames.checkRow}>
      <span className={`${workspaceReleaseReviewClassNames.checkIcon} ${row.passed ? workspaceReleaseReviewClassNames.checkIconPass : workspaceReleaseReviewClassNames.checkIconFail}`}>
        {row.passed ? <Check size={11} /> : <Minus size={11} />}
      </span>
      <div className={workspaceReleaseReviewClassNames.checkBody}>
        <div className={workspaceReleaseReviewClassNames.checkLabel}>{row.label}</div>
        <div className={workspaceReleaseReviewClassNames.checkSub}>{row.sub}</div>
      </div>
    </div>
  );
}

function ReleaseDiffRow({ row }: { row: string }) {
  return (
    <div className={workspaceReleaseReviewClassNames.diffRow}>
      <span className={workspaceReleaseReviewClassNames.diffSign}>+</span>
      <span className={workspaceReleaseReviewClassNames.diffText}>{row}</span>
    </div>
  );
}

export function AcceleratorWorkspaceReleaseProvisioningSurface({
  model,
}: {
  model: AcceleratorWorkspaceReleaseProvisioningModel;
}) {
  return (
    <section className={workspaceReleaseReviewClassNames.provisionPanel}>
      <div className={workspaceReleaseReviewClassNames.provisionHeader}>
        <div>
          <p className={workspaceReleaseReviewClassNames.provisionEyebrow}>{model.eyebrow}</p>
          <h2 className={workspaceReleaseReviewClassNames.provisionTitle}>{model.title}</h2>
        </div>
        <a className={workspaceReleaseReviewClassNames.provisionLink} href={model.appUrl} rel="noreferrer" target="_blank">
          <ExternalLink size={15} />
          {model.linkLabel}
        </a>
      </div>
      <div className={workspaceReleaseReviewClassNames.provisionGrid}>
        {model.facts.map((fact) => <AcceleratorWorkspaceReleaseProvisioningFactRow fact={fact} key={`${fact.label}:${fact.value}`} />)}
      </div>
    </section>
  );
}

function AcceleratorWorkspaceReleaseProvisioningFactRow({
  fact,
}: {
  fact: AcceleratorWorkspaceReleaseProvisioningFact;
}) {
  return (
    <div className={workspaceReleaseReviewClassNames.provisionFact}>
      <span className={workspaceReleaseReviewClassNames.provisionFactLabel}>{fact.label}</span>
      <code className={workspaceReleaseReviewClassNames.provisionFactValue}>{fact.value}</code>
    </div>
  );
}
