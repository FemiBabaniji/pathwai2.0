"use client";

import { AlertTriangle, PackageCheck } from "lucide-react";
import {
  AcceleratorWorkspaceEntityDataTable,
  AcceleratorWorkspacePageHeader,
  AcceleratorWorkspaceStatusPill,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  buildSuperAdminGeneratedArtifactsTableModel,
  type SuperAdminGeneratedArtifactIconId,
  type SuperAdminGeneratedArtifactStatus,
} from "@/lib/accelerator/platform/super-admin-solutions-ui-model";
import type { AcceleratorGeneratedAppArtifactSummary } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export function SuperAdminGeneratedAppArtifactsSurface({
  artifacts,
}: {
  artifacts: readonly AcceleratorGeneratedAppArtifactSummary[];
}) {
  const model = buildSuperAdminGeneratedArtifactsTableModel(artifacts);
  return (
    <>
      <AcceleratorWorkspacePageHeader
        description="Directory app outputs persisted by primitive execution, including routes, operator access, run evidence, and failures."
        eyebrow="Generated outputs"
        title="App artifacts"
      />
      <AcceleratorWorkspaceEntityDataTable
        iconForId={renderArtifactIcon}
        model={model}
        renderStatus={renderArtifactStatus}
      />
    </>
  );
}

function renderArtifactIcon(iconId: SuperAdminGeneratedArtifactIconId) {
  if (iconId === "warning") return <AlertTriangle size={18} />;
  return <PackageCheck size={18} />;
}

function renderArtifactStatus(status: SuperAdminGeneratedArtifactStatus) {
  return (
    <AcceleratorWorkspaceStatusPill size="table" tone={artifactStatusTone(status)}>
      {status}
    </AcceleratorWorkspaceStatusPill>
  );
}

function artifactStatusTone(status: SuperAdminGeneratedArtifactStatus) {
  if (status === "failed") return "danger";
  if (status === "started") return "warning";
  if (status === "generated" || status === "published" || status === "succeeded") return "success";
  return "default";
}
