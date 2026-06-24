import { Plug, RefreshCcw, SquareStack } from "lucide-react";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceDialogField,
  AcceleratorWorkspaceDialogInput,
  AcceleratorWorkspaceDialogNotice,
  AcceleratorWorkspaceSelectDropdown,
  AcceleratorWorkspaceSelectOption,
  AcceleratorWorkspaceSelectShell,
  AcceleratorWorkspaceSelectWrap,
  AcceleratorWorkspaceTemplateCard,
  AcceleratorWorkspaceTemplateGrid,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  AcceleratorWorkspaceTableIconTile,
  AcceleratorWorkspaceTableInitialsBadge,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable";
import {
  buildCreateSolutionDialogModel,
  slugifySuperAdminSolutionTitle,
  type SuperAdminSolutionsIconId,
  type SuperAdminSolutionTemplateId,
  type SuperAdminSolutionsTenantOption,
} from "@/lib/accelerator/platform/super-admin-solutions-ui-model";

export function TenantField({
  busy,
  error,
  menuOpen,
  model,
  onCreateDemoTenant,
  onSelect,
  onVerifyDomain,
  setMenuOpen,
  verifyingDomainHostname,
}: {
  busy: boolean;
  error: string | null;
  menuOpen: boolean;
  model: ReturnType<typeof buildCreateSolutionDialogModel>["tenantField"];
  onCreateDemoTenant: () => void;
  onSelect: (option: SuperAdminSolutionsTenantOption) => void;
  onVerifyDomain: (hostname: string) => void;
  setMenuOpen: (value: boolean) => void;
  verifyingDomainHostname: string | null;
}) {
  return (
    <AcceleratorWorkspaceDialogField label={model.label}>
      <AcceleratorWorkspaceSelectWrap>
        <div onClick={() => setMenuOpen(!menuOpen)}>
          <AcceleratorWorkspaceSelectShell
            icon={<AcceleratorWorkspaceTableInitialsBadge tone="default">{model.initials}</AcceleratorWorkspaceTableInitialsBadge>}
            label={model.value}
          />
        </div>
        {menuOpen ? (
          <AcceleratorWorkspaceSelectDropdown>
            {model.options.map((option) => (
              <AcceleratorWorkspaceSelectOption key={option.tenantSlug} onClick={() => onSelect(option)}>
                <AcceleratorWorkspaceTableInitialsBadge tone="default">{option.initials}</AcceleratorWorkspaceTableInitialsBadge>
                {option.tenantEnvironment === "demo" ? `${option.tenantName} (Demo)` : option.tenantName}
              </AcceleratorWorkspaceSelectOption>
            ))}
            <AcceleratorWorkspaceSelectOption action onClick={onCreateDemoTenant}>
              {busy ? "Creating demo tenant..." : model.createDemoLabel}
            </AcceleratorWorkspaceSelectOption>
          </AcceleratorWorkspaceSelectDropdown>
        ) : null}
      </AcceleratorWorkspaceSelectWrap>
      {error ? <AcceleratorWorkspaceDialogNotice>{error}</AcceleratorWorkspaceDialogNotice> : null}
      <TenantDomainInstructions
        domains={model.domains}
        onVerifyDomain={onVerifyDomain}
        verifyingDomainHostname={verifyingDomainHostname}
      />
    </AcceleratorWorkspaceDialogField>
  );
}

function TenantDomainInstructions({
  domains,
  onVerifyDomain,
  verifyingDomainHostname,
}: {
  domains: ReturnType<typeof buildCreateSolutionDialogModel>["tenantField"]["domains"];
  onVerifyDomain: (hostname: string) => void;
  verifyingDomainHostname: string | null;
}) {
  const pending = domains.filter((domain) => domain.kind === "custom" && domain.sslStatus !== "active");
  if (pending.length === 0) return null;
  return (
    <AcceleratorWorkspaceDialogNotice>
      <div className="space-y-2">
        {pending.map((domain) => (
          <div className="flex min-w-0 flex-wrap items-center gap-2" key={domain.hostname}>
            <span className="min-w-0 break-words">
              {domain.hostname}: CNAME {domain.dnsTarget ?? "pending target"}; TXT {domain.verificationToken ?? "pending token"}
            </span>
            <AcceleratorWorkspaceActionButton
              disabled={verifyingDomainHostname === domain.hostname}
              onClick={() => onVerifyDomain(domain.hostname)}
            >
              <RefreshCcw size={13} />
              {verifyingDomainHostname === domain.hostname ? "Checking" : "Verify"}
            </AcceleratorWorkspaceActionButton>
          </div>
        ))}
      </div>
    </AcceleratorWorkspaceDialogNotice>
  );
}

export function TenantProvisioningFields({
  additionalHostnames,
  name,
  primaryHostname,
  setAdditionalHostnames,
  setName,
  setPrimaryHostname,
  setSlug,
  slug,
}: {
  additionalHostnames: string;
  name: string;
  primaryHostname: string;
  setAdditionalHostnames: (value: string) => void;
  setName: (value: string) => void;
  setPrimaryHostname: (value: string) => void;
  setSlug: (value: string) => void;
  slug: string;
}) {
  return (
    <>
      <AcceleratorWorkspaceDialogField label="New demo tenant name">
        <AcceleratorWorkspaceDialogInput
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
      </AcceleratorWorkspaceDialogField>
      <AcceleratorWorkspaceDialogField label="Demo tenant slug">
        <AcceleratorWorkspaceDialogInput
          onChange={(event) => setSlug(event.target.value)}
          placeholder="auto-generated when blank"
          value={slug}
        />
      </AcceleratorWorkspaceDialogField>
      <AcceleratorWorkspaceDialogField label="Demo primary hostname">
        <AcceleratorWorkspaceDialogInput
          onChange={(event) => setPrimaryHostname(event.target.value)}
          placeholder="slug.coarray.com"
          value={primaryHostname}
        />
      </AcceleratorWorkspaceDialogField>
      <AcceleratorWorkspaceDialogField label="Demo additional hostnames">
        <AcceleratorWorkspaceDialogInput
          onChange={(event) => setAdditionalHostnames(event.target.value)}
          placeholder="one.coarray.com, custom.example.com"
          value={additionalHostnames}
        />
      </AcceleratorWorkspaceDialogField>
    </>
  );
}

export function NameField({
  label,
  setSolutionSlug,
  setTitle,
  title,
}: {
  label: string;
  setSolutionSlug: (value: string) => void;
  setTitle: (value: string) => void;
  title: string;
}) {
  return (
    <AcceleratorWorkspaceDialogField label={label}>
      <AcceleratorWorkspaceDialogInput
        autoFocus
        onChange={(event) => {
          setTitle(event.target.value);
          setSolutionSlug(slugifySuperAdminSolutionTitle(event.target.value));
        }}
        value={title}
      />
    </AcceleratorWorkspaceDialogField>
  );
}

export function TemplateGrid({
  model,
  setSelectedTemplateId,
}: {
  model: ReturnType<typeof buildCreateSolutionDialogModel>["templateGrid"];
  setSelectedTemplateId: (value: SuperAdminSolutionTemplateId) => void;
}) {
  return (
    <AcceleratorWorkspaceTemplateGrid label={model.label}>
      {model.options.map((template) => (
        <AcceleratorWorkspaceTemplateCard
          active={template.id === model.selectedTemplateId}
          description={template.description}
          icon={<TemplateIcon iconId={template.iconId} tone={template.iconTone} />}
          key={template.id}
          onClick={() => setSelectedTemplateId(template.id)}
          title={template.label}
        />
      ))}
    </AcceleratorWorkspaceTemplateGrid>
  );
}

function TemplateIcon({
  iconId,
  tone,
}: {
  iconId: SuperAdminSolutionsIconId;
  tone: "accent" | "default" | "success" | "info";
}) {
  return (
    <AcceleratorWorkspaceTableIconTile tone={tone}>
      {iconId === "plug" ? <Plug size={17} /> : <SquareStack size={18} />}
    </AcceleratorWorkspaceTableIconTile>
  );
}

export function CreateDialogFooter({
  busy,
  canCreate,
  labels,
  onClose,
}: {
  busy: boolean;
  canCreate: boolean;
  labels: ReturnType<typeof buildCreateSolutionDialogModel>["footerActions"];
  onClose: () => void;
}) {
  return (
    <>
      <AcceleratorWorkspaceActionButton disabled={busy} onClick={onClose} size="page">
        {labels.cancel}
      </AcceleratorWorkspaceActionButton>
      <AcceleratorWorkspaceActionButton
        disabled={busy || !canCreate}
        size="page"
        type="submit"
        variant="primary"
      >
        {labels.create}
      </AcceleratorWorkspaceActionButton>
    </>
  );
}
