import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import { buildAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import { buildAcceleratorPresentation } from "@/lib/accelerator/projection/build-presentation";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization";
import { buildImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/published-snapshot";
import type { AcceleratorPacketOwnershipContext } from "@/lib/accelerator/packet/ownership";

type BuildAcceleratorPortalStateArgs = Parameters<typeof buildAcceleratorDataPack>[0] & {
  template: LoadedAcceleratorTemplate;
  publishedAt?: string | null;
  ownership?: AcceleratorPacketOwnershipContext | null;
};

export function buildAcceleratorPortalState(args: BuildAcceleratorPortalStateArgs) {
  const founderSurface = resolveFounderPortalSurfaceContract(args.template.productConfig ?? null);
  const resolvedTenantBranding = {
    tenantName: args.tenantBranding?.tenantName
      ?? args.template.productConfig?.brandName
      ?? null,
    accentColor: args.tenantBranding?.accentColor
      ?? args.template.productConfig?.defaultAiHighlightColor
      ?? null,
    logoUrl: args.tenantBranding?.logoUrl
      ?? args.template.productConfig?.brandLogoSrc
      ?? null,
  };

  if (founderSurface.shellRendererKey === "immigration_workspace") {
    const existingDataPack = (args.existingDataPack ?? {}) as {
      founder?: { email?: string | null; name?: string | null } | null;
      startup?: { name?: string | null } | null;
    };
    return buildImmigrationWorkspacePublishedDescriptor({
      template: args.template,
      publishedAt: args.publishedAt ?? new Date().toISOString(),
      claimEmail: existingDataPack.founder?.email ?? null,
      portalName: args.engagement.name,
      clientName: existingDataPack.startup?.name ?? args.client?.name ?? args.engagement.name,
      ownerName: existingDataPack.founder?.name ?? null,
    });
  }

  const acceleratorDataPack = buildAcceleratorDataPack({
    ...args,
    tenantBranding: resolvedTenantBranding,
  });
  const acceleratorPresentation = buildAcceleratorPresentation({
    template: args.template,
    dataPack: acceleratorDataPack,
  });
  const portalLedger = args.portfolioState ?? null;

  return {
    runtimeFamily: founderSurface.runtimeFamily,
    publishedAt: args.publishedAt ?? new Date().toISOString(),
    vertical: "accelerator" as const,
    template: {
      tenantId: args.template.tenantId,
      id: args.template.templateId,
      versionId: args.template.versionId,
      slug: args.template.slug,
      ref: args.template.ref,
      name: args.template.name,
      version: args.template.version,
      summary: args.template.summary,
      theme: args.template.draft.theme,
      widgetFamily: args.template.draft.widgetFamily,
      sections: args.template.draft.sections,
      productConfig: args.template.productConfig ?? null,
    },
    acceleratorDataPack,
    portalDataPack: acceleratorDataPack,
    acceleratorPresentation,
    portfolioState: portalLedger,
    portalLedger,
  };
}
