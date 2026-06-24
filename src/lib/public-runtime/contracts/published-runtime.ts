import type { AcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type { ImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/types";
import type { PublishedPortalSnapshot } from "@/lib/portal/published-portal-snapshot";

type PublishedWorkspacePortalInstance = {
  id: string;
  tenantId: string;
  engagementId: string;
  lifecycleRecordId: string;
  portalTemplateVersionId: string;
  status: string;
  currentVersion: number;
  snapshot: PublishedPortalSnapshot | AcceleratorPublishedSnapshot | ImmigrationWorkspacePublishedDescriptor;
  lastProjectedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type PublishedFounderPortalRuntime<
  TRuntimeFamily extends AcceleratorPublishedSnapshot["runtimeFamily"] = AcceleratorPublishedSnapshot["runtimeFamily"],
> = {
  runtimeFamily: TRuntimeFamily;
  portalInstance: PublishedWorkspacePortalInstance;
  lifecycleRecord: null;
  rawSnapshot: AcceleratorPublishedSnapshot & { runtimeFamily: TRuntimeFamily };
  publishedSnapshot: AcceleratorPublishedSnapshot & { runtimeFamily: TRuntimeFamily };
  publishedRooms: null;
};

export type PublishedImmigrationWorkspaceRuntime = {
  runtimeFamily: "immigration";
  portalInstance: PublishedWorkspacePortalInstance;
  lifecycleRecord: null;
  rawSnapshot: ImmigrationWorkspacePublishedDescriptor;
  publishedSnapshot: ImmigrationWorkspacePublishedDescriptor;
  publishedRooms: null;
};

export type PublishedPortalRuntime =
  | PublishedFounderPortalRuntime
  | PublishedImmigrationWorkspaceRuntime;

export function isPublishedFounderPortalRuntime(
  value: PublishedPortalRuntime | null | undefined,
): value is PublishedFounderPortalRuntime {
  return value?.runtimeFamily === "accelerator"
    || (
      value?.runtimeFamily === "immigration"
      && "rawSnapshot" in value
      && (value as PublishedFounderPortalRuntime).rawSnapshot?.vertical === "accelerator"
    );
}
