export {
  type FounderPortalActivitySnapshot as ImmigrationPortalActivitySnapshot,
  type FounderPortalEditingSession as ImmigrationPortalEditingSession,
  type FounderPortalEditingSessionResult as ImmigrationPortalEditingSessionResult,
} from "@/lib/portal-system/editing-session";
import { loadPortalEditingSession } from "@/lib/portal-system/editing-session";

export function loadImmigrationPortalEditingSession(
  ...args: Parameters<typeof loadPortalEditingSession>
) {
  const [input] = args;
  return loadPortalEditingSession({
    ...input,
    runtimeFamily: "immigration",
  });
}
