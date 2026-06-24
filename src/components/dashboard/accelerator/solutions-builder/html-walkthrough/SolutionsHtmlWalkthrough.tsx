import type { ReactNode } from "react";

import { WalkthroughChrome, WalkthroughStep } from "./primitives";
import { solutionsWalkthroughSteps, type SolutionsWalkthroughStep } from "./walkthrough-steps";

export function SolutionsHtmlWalkthrough({ style }: { style: string }) {
  return (
    <SolutionsHtmlWalkthroughShell style={style}>
      {solutionsWalkthroughSteps.map((step) => (
        <WalkthroughStep
          annotation={step.annotation}
          description={step.description}
          key={step.slug}
          number={step.number}
          title={step.title}
        >
          {step.screen}
        </WalkthroughStep>
      ))}
    </SolutionsHtmlWalkthroughShell>
  );
}

export function SolutionsHtmlSinglePage({
  step,
  style,
}: {
  step: SolutionsWalkthroughStep;
  style: string;
}) {
  return (
    <SolutionsHtmlWalkthroughShell style={style}>
      <WalkthroughStep annotation={step.annotation} description={step.description} number={step.number} title={step.title}>
        {step.screen}
      </WalkthroughStep>
    </SolutionsHtmlWalkthroughShell>
  );
}

function SolutionsHtmlWalkthroughShell({
  children,
  style,
}: {
  children: ReactNode;
  style: string;
}) {
  return (
    <>
      <link
        href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css"
        rel="stylesheet"
      />
      <style dangerouslySetInnerHTML={{ __html: style }} />
      <WalkthroughChrome
        subtitle="From draft to instantiated tenant portal. Superadmin internal flow → Temporal workflow → tenant runtime."
        title="Solutions builder walkthrough"
      >
        {children}
      </WalkthroughChrome>
    </>
  );
}
