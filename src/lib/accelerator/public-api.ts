import type { NextRequest } from "next/server";
import { postAcceleratorPortalAssistantRoute } from "@/lib/portal-ai/runtime/accelerator/assistant-route";
import type { PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import type { Params } from "./public-api-shared";

export {
  getAcceleratorPortalData,
  preloadAcceleratorPortalPageEngagement,
} from "./public-api-engagement";
export { getAcceleratorPortalAccess } from "./public-api-access";

export async function postAcceleratorPortalAssistant(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  return postAcceleratorPortalAssistantRoute(args);
}
