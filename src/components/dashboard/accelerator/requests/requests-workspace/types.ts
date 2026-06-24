import type {
  AcceleratorRequestCycle,
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import type { AcceleratorQuestionnaireBlockMetadata } from "@/lib/accelerator/questionnaire-templates";

export type BuilderBlockType =
  | "text"
  | "long-text"
  | "metric"
  | "property"
  | "select"
  | "multi"
  | "scale"
  | "file"
  | "date"
  | "yesno";

export type BuilderBlock = {
  id: string;
  type: BuilderBlockType;
  q: string;
  help: string;
  required: boolean;
  field: string | null;
  options?: readonly BuilderBlockOption[];
  metadata?: AcceleratorQuestionnaireBlockMetadata | null;
};

export type BuilderBlockOption = {
  id: string;
  label: string;
};

export type BuilderReminder = {
  id: string;
  label: string;
  subject: string;
  body: string;
  enabled: boolean;
};

export type FrameBuilderState = {
  editingRequestId?: string | null;
  requestType: "one_time" | "recurring";
  title: string;
  description: string;
  cadence: "weekly" | "monthly" | "quarterly" | "one_time";
  repeatEvery: number;
  repeatUnit: "weeks" | "months";
  dueDay: number;
  sendTime: string;
  weekdaysOnly: boolean;
  launchMode: "send_now" | "next_scheduled_cycle" | "schedule_at";
  contactTarget: "primary" | "all" | "custom";
  targetPortalIds: string[];
  reminders: BuilderReminder[];
  blocks: BuilderBlock[];
  automationFlags: {
    operatorPreflightReminder: boolean;
    deliverabilityAlerts: boolean;
    aiResponseSummary: boolean;
  };
};

export type ReferenceRequestStatus = "live" | "draft" | "paused" | "closed";
export type ReferenceRecipientStatus = "submitted" | "in-progress" | "opened" | "sent" | "not-sent" | "overdue";

export type ReferenceFounder = {
  id: string;
  name: string;
  venture: string;
  av: string;
  avAlt: number;
  status: ReferenceRecipientStatus;
  lastActivity: string;
  reminders: number;
  submitted: string;
};

export type ReferenceCycle = {
  id: string;
  label: string;
  sub: string;
  state: "in-flight" | "closed";
  responded: number;
  total: number;
  mix: {
    submitted: number;
    "in-progress": number;
    opened: number;
    sent: number;
    overdue: number;
  };
  current?: boolean;
  windowLabel: string;
  windowMeta: string;
  detailWindowLabel: string | null;
};

export type ReferenceRequest = {
  id: string;
  name: string;
  desc: string;
  status: ReferenceRequestStatus;
  cadence: string;
  cadenceDetail: string;
  questionsCt: number;
  questionsRequired: number;
  recipientCt: number;
  nextSend: string;
  nextSendMeta: string;
  icon: "note" | "pulse" | "match";
  cycles: ReferenceCycle[];
};

export type ReferenceCompany = {
  id: string;
  name: string;
  venture: string;
  segment: string;
  stage: "pilot" | "live" | "idea";
  av: string;
  avAlt: "" | "alt-1" | "alt-2" | "alt-3" | "alt-4";
};

export type ReferenceRequestStats = {
  filterCounts: {
    all: number;
    live: number;
    draft: number;
    paused: number;
    closed: number;
  };
  activeCount: number;
  activeMeta: string;
  awaitingCount: number;
  awaitingMeta: string;
  averageRate: string;
  averageRateMeta: string;
  nextSendDate: string;
  nextSendMeta: string;
};

export type ReferenceRequestDetail = {
  id: string;
  status: ReferenceRequestStatus;
  requestType: "one_time" | "recurring";
  title: string;
  description: string;
  cadence: "weekly" | "monthly" | "quarterly" | "one_time";
  repeatEvery: number;
  repeatUnit: "weeks" | "months";
  dueDay: number;
  sendTime: string;
  weekdaysOnly: boolean;
  launchMode: "send_now" | "next_scheduled_cycle" | "schedule_at";
  contactTarget: "primary" | "all" | "custom";
  targetPortalIds: string[];
  reminders: BuilderReminder[];
  blocks: BuilderBlock[];
  automationFlags: {
    operatorPreflightReminder: boolean;
    deliverabilityAlerts: boolean;
    aiResponseSummary: boolean;
  };
};

export type RequestsWorkspaceMutationResult = {
  ok: boolean;
  slug?: string;
  error?: string;
};

export type RequestsWorkspaceParentBridge = {
  publishRequest: (state: FrameBuilderState) => Promise<RequestsWorkspaceMutationResult>;
  saveDraft: (state: FrameBuilderState) => Promise<RequestsWorkspaceMutationResult>;
  sendManualRequest: (slug: string) => Promise<{ ok: boolean; error?: string }>;
  openLegacyEditor: (slug: string) => void;
  afterMutation: () => void;
};

export type FrameWindow = Window & typeof globalThis & {
  eval: (code: string) => unknown;
  __seedRequests?: ReferenceRequest[];
  __seedCompanies?: ReferenceCompany[];
  __requestStats?: ReferenceRequestStats;
  __requestDetailsById?: Record<string, ReferenceRequestDetail>;
  __cycleFoundersById?: Record<string, ReferenceFounder[]>;
  __pendingFocusSlug?: string | null;
  __pendingFocusCycle?: string | null;
  __requestsBridgePatched?: boolean;
  __parentBridge?: RequestsWorkspaceParentBridge;
};

export type RequestsWorkspacePresentationModel = {
  cycleFoundersById: Record<string, ReferenceFounder[]>;
  mappedCompanies: ReferenceCompany[];
  mappedRequests: ReferenceRequest[];
  requestDetailsById: Record<string, ReferenceRequestDetail>;
  requestStats: ReferenceRequestStats;
};

export type {
  AcceleratorRequestCycle,
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
};
