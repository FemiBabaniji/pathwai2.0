import type {
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import {
  pickPortalBannerName,
  pickStartupDisplayName,
  readFounderDisplayString,
} from "@/lib/accelerator/display";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";

export function resolveFounderProfileMutationStartupName(args: {
  profile: FounderProfileDraft;
  context: AcceleratorPortalContext;
}) {
  return pickStartupDisplayName(args.profile.startupName)
    ?? pickStartupDisplayName(args.context.snapshot.acceleratorDataPack.startup.name)
    ?? readFounderDisplayString(args.profile.founderName)
    ?? pickPortalBannerName({
      portalName: args.context.portal.name,
      founderName: args.context.snapshot.acceleratorDataPack.founder.name,
      startupName: args.context.snapshot.acceleratorDataPack.startup.name,
    });
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
