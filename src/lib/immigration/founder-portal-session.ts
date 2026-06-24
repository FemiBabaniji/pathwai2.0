export {
  type FounderPortalActivitySnapshot,
  type FounderPortalEditingSession,
  type FounderPortalEditingSessionResult,
} from "@/lib/portal-system/editing-session";
import {
  loadPortalEditingSession,
} from "@/lib/portal-system/editing-session";

export function loadFounderPortalEditingSession(
  ...args: Parameters<typeof loadPortalEditingSession>
) {
  const [input] = args;
  return loadPortalEditingSession({
    ...input,
    runtimeFamily: "immigration",
  });
}
