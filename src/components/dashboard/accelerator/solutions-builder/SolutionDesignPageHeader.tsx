import { ArrowRight, Eye, Route } from "lucide-react";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceActionLink,
  AcceleratorWorkspaceBuilderHeader,
  AcceleratorWorkspaceStatusPill,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";

export function SolutionDesignPageHeader({
  contractsHref,
  onPreview,
  previewActive = false,
  solutionStatus,
  solutionTitle,
}: {
  contractsHref: string;
  onPreview: () => void;
  previewActive?: boolean;
  solutionStatus: string;
  solutionTitle: string;
}) {
  return (
    <AcceleratorWorkspaceBuilderHeader
      actions={(
        <>
          <AcceleratorWorkspaceActionButton
            aria-controls="member-preview"
            aria-expanded={previewActive}
            onClick={onPreview}
            size="page"
          >
            <Eye size={20} />
            Preview
          </AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionLink href={contractsHref} size="page" variant="primary">
            Continue
            <ArrowRight size={20} />
            Contracts
          </AcceleratorWorkspaceActionLink>
        </>
      )}
      breadcrumbs={["Questionnaires", solutionTitle]}
      scopeIcon={<Route size={16} />}
      scopeLabel="Portal builder"
      status={<AcceleratorWorkspaceStatusPill size="table">{statusLabel(solutionStatus)}</AcceleratorWorkspaceStatusPill>}
      title="Build member intake questionnaire"
    />
  );
}

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
