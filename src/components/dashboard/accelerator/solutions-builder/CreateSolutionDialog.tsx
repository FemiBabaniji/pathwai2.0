import { useMemo, useState, type FormEvent } from "react";
import {
  AcceleratorWorkspaceDialogField,
  AcceleratorWorkspaceDialogStack,
  AcceleratorWorkspaceOverlayCard,
  AcceleratorWorkspaceScreenReaderOnly,
  AcceleratorWorkspaceSelectShell,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  AcceleratorSolutionsWorkspacePageData,
  AcceleratorTenantDomainProvisioningSummary,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  buildCreateSolutionDialogModel,
  buildCreateSolutionDialogSeed,
  slugifySuperAdminSolutionTitle,
  type CreateSolutionFormState,
  type SuperAdminSolutionTemplateId,
  type SuperAdminSolutionsTenantOption,
} from "@/lib/accelerator/platform/super-admin-solutions-ui-model";
import {
  CreateDialogFooter,
  NameField,
  TemplateGrid,
  TenantField,
  TenantProvisioningFields,
} from "./CreateSolutionDialogParts";
type CreateDemoTenantInput = { additionalHostnames: string; name: string; primaryHostname: string; slug: string };
type VerifyTenantDomainInput = { hostname: string; tenantId: string; tenantSlug: string };

type CreateSolutionDialogProps = {
  availableSourceKinds: readonly string[];
  availableWidgets: AcceleratorSolutionsWorkspacePageData["clientPortal"]["availableWidgets"];
  busy: boolean;
  onClose: () => void;
  onCreateDemoTenant: (input: CreateDemoTenantInput) => Promise<SuperAdminSolutionsTenantOption>;
  onCreate: (input: CreateSolutionFormState) => Promise<void>;
  onVerifyTenantDomain: (input: VerifyTenantDomainInput) => Promise<AcceleratorTenantDomainProvisioningSummary>;
  tenantName: string;
  tenantOptions: readonly SuperAdminSolutionsTenantOption[];
  tenantSlug: string;
};

export function CreateSolutionDialog(props: CreateSolutionDialogProps) {
  const controller = useCreateSolutionDialogController(props);
  return (
    <CreateSolutionDialogForm
      busy={props.busy}
      controller={controller}
      onClose={props.onClose}
    />
  );
}

function useCreateSolutionDialogController({
  availableSourceKinds,
  availableWidgets,
  onCreate,
  onCreateDemoTenant,
  onVerifyTenantDomain,
  tenantName,
  tenantOptions,
  tenantSlug,
}: CreateSolutionDialogProps) {
  const seed = useMemo(() => buildCreateSolutionDialogSeed(tenantName), [tenantName]);
  const [title, setTitle] = useState(seed.title);
  const [solutionSlug, setSolutionSlug] = useState(seed.solutionSlug);
  const [selectedTemplateId, setSelectedTemplateId] = useState<SuperAdminSolutionTemplateId>(seed.selectedTemplateId);
  const [selectedTenantSlug, setSelectedTenantSlug] = useState(tenantSlug);
  const provisioning = useTenantProvisioningState();
  const [tenantMenuOpen, setTenantMenuOpen] = useState(false);
  const model = buildCreateSolutionDialogModel({
    availableSourceKinds,
    availableWidgets,
    selectedTemplateId,
    selectedTenantSlug,
    solutionSlug,
    tenantOptions,
    tenantName,
    title,
  });
  const domainVerification = useTenantDomainVerificationController({
    model,
    onVerifyTenantDomain,
    provisioning,
  });
  const demoTenantCreation = useDemoTenantCreationController({
    onCreateDemoTenant,
    provisioning,
    selectTenant,
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onCreate(buildCreateSolutionInput({ model, solutionSlug, title }));
  }

  function selectTenant(option: SuperAdminSolutionsTenantOption) {
    setSelectedTenantSlug(option.tenantSlug);
    setTenantMenuOpen(false);
    provisioning.setTenantError(null);
    if (title === seed.title) {
      const nextTitle = `${option.tenantName} portal app`;
      setTitle(nextTitle);
      setSolutionSlug(slugifySuperAdminSolutionTitle(nextTitle));
    }
  }

  return {
    model,
    selectTenant,
    setSelectedTemplateId,
    setSolutionSlug,
    setTenantMenuOpen,
    setTitle,
    submit,
    tenantMenuOpen,
    title,
    ...demoTenantCreation,
    ...domainVerification,
    ...provisioning,
  };
}

function useDemoTenantCreationController({
  onCreateDemoTenant,
  provisioning,
  selectTenant,
}: {
  onCreateDemoTenant: (input: CreateDemoTenantInput) => Promise<SuperAdminSolutionsTenantOption>;
  provisioning: ReturnType<typeof useTenantProvisioningState>;
  selectTenant: (option: SuperAdminSolutionsTenantOption) => void;
}) {
  async function createDemoTenant() {
    if (!provisioning.newTenantName.trim()) {
      provisioning.setTenantError("Tenant name is required before provisioning a demo tenant.");
      return;
    }
    provisioning.setTenantBusy(true);
    provisioning.setTenantError(null);
    try {
      selectTenant(await onCreateDemoTenant({
        additionalHostnames: provisioning.newTenantAdditionalHostnames,
        name: provisioning.newTenantName.trim(),
        primaryHostname: provisioning.newTenantPrimaryHostname.trim(),
        slug: provisioning.newTenantSlug.trim(),
      }));
    } catch (error) {
      provisioning.setTenantError(error instanceof Error ? error.message : "Failed to create demo tenant.");
    } finally {
      provisioning.setTenantBusy(false);
    }
  }

  return { createDemoTenant };
}

function useTenantDomainVerificationController({
  model,
  onVerifyTenantDomain,
  provisioning,
}: {
  model: ReturnType<typeof buildCreateSolutionDialogModel>;
  onVerifyTenantDomain: (input: VerifyTenantDomainInput) => Promise<AcceleratorTenantDomainProvisioningSummary>;
  provisioning: ReturnType<typeof useTenantProvisioningState>;
}) {
  const [verifyingDomainHostname, setVerifyingDomainHostname] = useState<string | null>(null);

  async function verifyDomain(hostname: string) {
    const tenantId = model.tenantField.selectedTenantId;
    const tenantSlug = model.tenantField.selectedTenantSlug;
    if (!tenantId || !tenantSlug) {
      provisioning.setTenantError("Select a tenant before verifying a custom domain.");
      return;
    }
    setVerifyingDomainHostname(hostname);
    provisioning.setTenantError(null);
    try {
      await onVerifyTenantDomain({ hostname, tenantId, tenantSlug });
    } catch (error) {
      provisioning.setTenantError(error instanceof Error ? error.message : "DNS verification is still pending.");
    } finally {
      setVerifyingDomainHostname(null);
    }
  }

  return { verifyDomain, verifyingDomainHostname };
}

function buildCreateSolutionInput(args: {
  model: ReturnType<typeof buildCreateSolutionDialogModel>;
  solutionSlug: string;
  title: string;
}): CreateSolutionFormState {
  return {
    selectedWidgetIds: args.model.selectedWidgetIds,
    solutionSlug: args.solutionSlug,
    sourceKinds: args.model.sourceKinds,
    tenantSlug: args.model.tenantField.selectedTenantSlug,
    templateIntent: args.model.templateGrid.selectedTemplateId,
    title: args.title,
  };
}

function useTenantProvisioningState() {
  const [newTenantAdditionalHostnames, setNewTenantAdditionalHostnames] = useState("");
  const [newTenantName, setNewTenantName] = useState("New Tenant");
  const [newTenantPrimaryHostname, setNewTenantPrimaryHostname] = useState("");
  const [newTenantSlug, setNewTenantSlug] = useState("");
  const [tenantBusy, setTenantBusy] = useState(false);
  const [tenantError, setTenantError] = useState<string | null>(null);

  return {
    newTenantAdditionalHostnames,
    newTenantName,
    newTenantPrimaryHostname,
    newTenantSlug,
    setNewTenantAdditionalHostnames,
    setNewTenantName,
    setNewTenantPrimaryHostname,
    setNewTenantSlug,
    setTenantBusy,
    setTenantError,
    tenantBusy,
    tenantError,
  };
}

function CreateSolutionDialogForm({
  busy,
  controller,
  onClose,
}: {
  busy: boolean;
  controller: ReturnType<typeof useCreateSolutionDialogController>;
  onClose: () => void;
}) {
  const { model } = controller;
  return (
    <form onSubmit={controller.submit}>
      <AcceleratorWorkspaceOverlayCard
        description={model.description}
        footer={<CreateDialogFooter busy={busy} canCreate={model.validation.canCreate} labels={model.footerActions} onClose={onClose} />}
        onClose={onClose}
        title={model.title}
      >
        <AcceleratorWorkspaceDialogStack>
          <NameField label={model.nameField.label} setSolutionSlug={controller.setSolutionSlug} setTitle={controller.setTitle} title={controller.title} />
          <TemplateGrid model={model.templateGrid} setSelectedTemplateId={controller.setSelectedTemplateId} />
          <TenantField
            busy={controller.tenantBusy}
            error={controller.tenantError}
            menuOpen={controller.tenantMenuOpen}
            model={model.tenantField}
            onCreateDemoTenant={controller.createDemoTenant}
            onSelect={controller.selectTenant}
            onVerifyDomain={controller.verifyDomain}
            setMenuOpen={controller.setTenantMenuOpen}
            verifyingDomainHostname={controller.verifyingDomainHostname}
          />
          <TenantProvisioningFields
            additionalHostnames={controller.newTenantAdditionalHostnames}
            name={controller.newTenantName}
            primaryHostname={controller.newTenantPrimaryHostname}
            setAdditionalHostnames={controller.setNewTenantAdditionalHostnames}
            setName={controller.setNewTenantName}
            setPrimaryHostname={controller.setNewTenantPrimaryHostname}
            setSlug={controller.setNewTenantSlug}
            slug={controller.newTenantSlug}
          />
          <AcceleratorWorkspaceDialogField label={model.clientClassField.label}>
            <AcceleratorWorkspaceSelectShell label={model.clientClassField.value} />
          </AcceleratorWorkspaceDialogField>
          <AcceleratorWorkspaceScreenReaderOnly>
            <span>{model.validation.solutionSlug}</span>
            <span>{model.selectedWidgetIds.join(",") || "blank"}</span>
          </AcceleratorWorkspaceScreenReaderOnly>
        </AcceleratorWorkspaceDialogStack>
      </AcceleratorWorkspaceOverlayCard>
    </form>
  );
}
