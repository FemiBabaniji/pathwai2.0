"use client";

import { Suspense, use } from "react";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import { AcceleratorRequestsFrame } from "./AcceleratorRequestsFrame";
import {
  type RequestsWorkspaceTransport,
} from "./requests-client";
import { useAcceleratorRequestsController } from "./useAcceleratorRequestsController";

const DEFAULT_TRANSPORT = {
  requestBasePath: "/api/accelerator/requests",
} satisfies RequestsWorkspaceTransport;

const DEFAULT_UI_CONFIG = {
  ask: {
    assistantName: "Ask",
    processingDescription: "Ask is reviewing the latest operator snapshot, checking bounded evidence, and composing a grounded response.",
    workingLabel: "Ask is working",
    workingPlaceholder: "Ask is working on your answer...",
  },
  questionnaire: {
    aiGenerationDescription: "Drafts questions tailored to your accelerator data model and cohort goals.",
    dataSourceBaseLabel: "Operations workspace",
    dataSourceWorkspaceFallback: "Founder pipeline",
    fieldLabel: "Workspace field",
  },
  requests: {
    defaultDescription: "Structured founder request.",
    frameTitle: "Accelerator requests workspace",
    sourceReference: "accelerator_recurring_request_workspace_reference",
  },
  workspaceLabel: "Accelerator workspace",
  workspaceSublabel: null,
} satisfies AcceleratorTenantWorkspaceUiConfig;

type RequestWorkspacePayload = {
  founders: readonly AcceleratorRequestFounderOption[];
  requests: readonly AcceleratorRequestWorkspaceItem[];
};

export function AcceleratorRequestsWorkspace({
  founders = [],
  initialRequests = [],
  requestWorkspacePromise,
  initialFocusCycleKey = null,
  initialFocusRequestSlug = null,
  questionnairesHref,
  referenceHtml = "",
  referenceHtmlPromise,
  transport = DEFAULT_TRANSPORT,
  uiConfig = DEFAULT_UI_CONFIG,
}: {
  founders?: readonly AcceleratorRequestFounderOption[];
  initialRequests?: readonly AcceleratorRequestWorkspaceItem[];
  requestWorkspacePromise?: Promise<RequestWorkspacePayload>;
  initialFocusCycleKey?: string | null;
  initialFocusRequestSlug?: string | null;
  questionnairesHref?: string | null;
  referenceHtml?: string;
  referenceHtmlPromise?: Promise<string>;
  transport?: RequestsWorkspaceTransport;
  uiConfig?: AcceleratorTenantWorkspaceUiConfig;
}) {
  return (
    <div className="h-full min-h-0 overflow-hidden bg-[#FBFBFA]">
      <Suspense fallback={<RequestsWorkspaceLoading />}>
        <AcceleratorRequestsWorkspaceContent
          founders={founders}
          initialFocusCycleKey={initialFocusCycleKey}
          initialFocusRequestSlug={initialFocusRequestSlug}
          initialRequests={initialRequests}
          questionnairesHref={questionnairesHref}
          referenceHtml={referenceHtml}
          referenceHtmlPromise={referenceHtmlPromise}
          requestWorkspacePromise={requestWorkspacePromise}
          transport={transport}
          uiConfig={uiConfig}
        />
      </Suspense>
    </div>
  );
}

function AcceleratorRequestsWorkspaceContent({
  founders = [],
  initialRequests = [],
  requestWorkspacePromise,
  initialFocusCycleKey,
  initialFocusRequestSlug,
  questionnairesHref,
  referenceHtml,
  referenceHtmlPromise,
  transport,
  uiConfig,
}: {
  founders?: readonly AcceleratorRequestFounderOption[];
  initialRequests?: readonly AcceleratorRequestWorkspaceItem[];
  requestWorkspacePromise?: Promise<RequestWorkspacePayload>;
  initialFocusCycleKey: string | null;
  initialFocusRequestSlug: string | null;
  questionnairesHref?: string | null;
  referenceHtml: string;
  referenceHtmlPromise?: Promise<string>;
  transport: RequestsWorkspaceTransport;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  const requestWorkspace = requestWorkspacePromise
    ? use(requestWorkspacePromise)
    : {
        founders,
        requests: initialRequests,
      };
  const resolvedReferenceHtml = referenceHtmlPromise
    ? use(referenceHtmlPromise)
    : referenceHtml;
  const { handleFrameReady } = useAcceleratorRequestsController({
    defaultDescription: uiConfig.requests.defaultDescription,
    founders: requestWorkspace.founders,
    initialFocusCycleKey,
    initialFocusRequestSlug,
    initialRequests: requestWorkspace.requests,
    questionnairesHref,
    sourceReference: uiConfig.requests.sourceReference,
    transport,
  });

  return (
    <AcceleratorRequestsFrame
      onFrameReady={handleFrameReady}
      referenceHtml={resolvedReferenceHtml}
      title={uiConfig.requests.frameTitle}
    />
  );
}

function RequestsWorkspaceLoading() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4 px-6 py-6">
      <div className="space-y-3">
        <div className="h-4 w-28 animate-pulse rounded-full bg-[#ECE8DF]" />
        <div className="h-9 w-56 animate-pulse rounded-full bg-[#EFECE4]" />
      </div>
      <div className="flex-1 rounded-[24px] border border-[#E8E4DA] bg-white/90 p-4 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
        <div className="h-full min-h-[420px] animate-pulse rounded-[18px] bg-[#F5F2EA]" />
      </div>
    </div>
  );
}
