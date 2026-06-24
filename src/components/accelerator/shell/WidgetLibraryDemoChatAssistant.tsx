"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Bookmark,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  FileText,
  Globe2,
  Loader2,
  RefreshCw,
  Search,
  Send,
  SendHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { PortalControllerContext } from "@/lib/controller/types";
import { buildTenantPortalApiPath } from "@/lib/accelerator/portal-routes";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { PortalAssistantMode, PortalAssistantNextAction, PortalAssistantTransportResponse } from "@/lib/portal-ai/core/response";

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

type ChatResponse = PortalAssistantTransportResponse<{
  confidenceLabel?: "high" | "low" | "medium";
  evidenceCount?: number;
  founderName?: string;
  headline?: string | null;
  href?: string | null;
  portalSlug?: string | null;
  reasons?: string[];
  score?: number;
  startupName?: string;
  warningLabel?: string | null;
}, {
  founderName?: string;
  founderRole?: string | null;
  headline?: string | null;
  startupName?: string;
  score?: string;
  reasons?: string[];
}>;

type QuickAction = {
  id: string;
  label: string;
  prompt: string;
  question: string;
  summary: string;
};

type AssistantRuntimeFamily = "accelerator" | "immigration";

type ScopeKey = "packet" | "cohort" | "all";

type ScopeOption = {
  description: string;
  groundingName: string;
  key: ScopeKey;
  label: string;
  preview: boolean;
  subtitle: string;
};

type ThinkingStepTemplate = {
  durationLabel: string;
  id: string;
  label: string;
};

type ThinkingStep = ThinkingStepTemplate & {
  status: "active" | "done" | "pending";
};

type HistoryEntry = {
  askedAt: number;
  id: string;
  prompt: string;
  question: string;
};

type DisplaySource = {
  href: string | null;
  kind: "html" | "pdf" | "text" | "unsupported";
  synthetic?: boolean;
  title: string;
};

type DisplayConnectionSuggestion = {
  founderName: string;
  founderRole: string | null;
  headline: string | null;
  startupName: string;
  score: string;
  reasons: string[];
};

type DisplayMemberSuggestion = {
  confidenceLabel: "high" | "low" | "medium";
  evidenceCount: number;
  founderName: string;
  headline: string | null;
  href: string | null;
  reasons: string[];
  score: number;
  startupName: string;
  warningLabel: string | null;
};

const ASSISTANT_REQUEST_TIMEOUT_MS = 45_000;
const ASSISTANT_TIMEOUT_ERROR_MESSAGE = "The portal assistant timed out. Try again.";

const ASSISTANT_PANEL_TOKENS = {
  ...BFN_SETTINGS_TOKENS,
  "--color-bfn-magic": "#5B3FCC",
  "--color-bfn-magic-soft": "#F0EDFB",
} as CSSProperties;

function buildId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function getFounderFirstName(founderName: string) {
  return founderName.trim().split(/\s+/)[0] || "Founder";
}

function humanizeTenantLabel(value: string | null | undefined) {
  if (!value) return null;
  return value
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatRelativeTime(timestamp: number) {
  const deltaMinutes = Math.max(0, Math.round((Date.now() - timestamp) / (1000 * 60)));
  if (deltaMinutes < 1) return "Now";
  if (deltaMinutes < 60) return `${deltaMinutes}m`;
  const deltaHours = Math.round(deltaMinutes / 60);
  if (deltaHours < 24) return `${deltaHours}h`;
  const deltaDays = Math.round(deltaHours / 24);
  return `${deltaDays}d`;
}

function buildQuickActions(args: {
  runtimeFamily: AssistantRuntimeFamily;
  subjectFirstName: string;
}) : QuickAction[] {
  if (args.runtimeFamily === "immigration") {
    return [
      {
        id: "next-step",
        label: "Next step",
        summary: "Find the main blocker in the case and open the right request or checklist.",
        question: "What should I do next on my case?",
        prompt: "What should I do next on my case?",
      },
      {
        id: "why-this-request",
        label: "Why this request?",
        summary: "Explain why the current form or document ask is tied to this stage.",
        question: "Why are you asking me for this information right now?",
        prompt: "Why are you asking me for this information right now?",
      },
      {
        id: "document-read",
        label: "Document read",
        summary: "Check whether uploaded case documents already answer the question.",
        question: "What does my uploaded passport say?",
        prompt: "What does my uploaded passport say?",
      },
    ];
  }

  return [
    {
      id: "profile-read",
      label: "Profile read",
      summary: "Read the packet and explain the founder story, traction signal, and narrative gaps.",
      question: "Read the packet and explain the founder story, traction signal, and narrative gaps.",
      prompt: "Give me a concise profile read in 4 short bullets: founder, venture, traction, and narrative gaps.",
    },
    {
      id: "gap-scan",
      label: "Gap scan",
      summary: "Spot the missing proof, unclear claims, and places where the profile still feels thin.",
      question: "Spot the missing proof, unclear claims, and places where the profile still feels thin.",
      prompt: "Give me the 3 biggest missing proof points or thin spots in this founder profile, with one short sentence each.",
    },
    {
      id: "warm-intro",
      label: "Warm intro",
      summary: "Recommend the strongest next connection and explain why the fit makes sense now.",
      question: "Recommend the strongest next connection and explain why the fit makes sense now.",
      prompt: "Recommend the single strongest next connection for this founder, with 2 reasons and a short outreach angle.",
    },
  ];
}

function buildDefaultHistory(args: {
  runtimeFamily: AssistantRuntimeFamily;
  subjectFirstName: string;
}) : HistoryEntry[] {
  const now = Date.now();

  if (args.runtimeFamily === "immigration") {
    return [
      {
        id: buildId("history"),
        question: "What should I do next on my case?",
        prompt: "What should I do next on my case?",
        askedAt: now - 10 * 60 * 1000,
      },
      {
        id: buildId("history"),
        question: "Do you already have my proof of funds?",
        prompt: "Do you already have my proof of funds?",
        askedAt: now - 20 * 60 * 60 * 1000,
      },
      {
        id: buildId("history"),
        question: "Book a call with my case team",
        prompt: "Book a call with my case team",
        askedAt: now - 4 * 24 * 60 * 60 * 1000,
      },
    ];
  }

  return [
    {
      id: buildId("history"),
      question: `What are ${args.subjectFirstName}'s biggest narrative gaps?`,
      prompt: `What are ${args.subjectFirstName}'s biggest narrative gaps?`,
      askedAt: now - 12 * 60 * 1000,
    },
    {
      id: buildId("history"),
      question: `Which mentor should we match ${args.subjectFirstName} with?`,
      prompt: `Which mentor should we match ${args.subjectFirstName} with?`,
      askedAt: now - 2 * 24 * 60 * 60 * 1000,
    },
    {
      id: buildId("history"),
      question: `Compare ${args.subjectFirstName}'s traction to Cohort 7 average`,
      prompt: `Compare ${args.subjectFirstName}'s traction to Cohort 7 average`,
      askedAt: now - 7 * 24 * 60 * 60 * 1000,
    },
  ];
}

function buildScopeOptions(args: {
  runtimeFamily: AssistantRuntimeFamily;
  subjectFirstName: string;
  tenantLabel: string;
}) : ScopeOption[] {
  if (args.runtimeFamily === "immigration") {
    return [
      {
        key: "packet",
        label: "This case",
        subtitle: "Matter, requests, Smart Intake, documents, and activity",
        groundingName: "this case",
        description: "This case",
        preview: false,
      },
    ];
  }

  return [
    {
      key: "packet",
      label: "Founder packet only",
      subtitle: `Profile, deck, updates from ${args.subjectFirstName}`,
      groundingName: `${args.subjectFirstName}'s founder packet`,
      description: "Founder packet only",
      preview: false,
    },
    {
      key: "cohort",
      label: "Cohort 7",
      subtitle: "All 28 founders + program data",
      groundingName: "Founder packet + Cohort 7 preview",
      description: "Cohort 7",
      preview: true,
    },
    {
      key: "all",
      label: `All ${args.tenantLabel} data`,
      subtitle: "Across all cohorts and programs",
      groundingName: `Founder packet + all ${args.tenantLabel} data preview`,
      description: `All ${args.tenantLabel} data`,
      preview: true,
    },
  ];
}

function buildThinkingSteps(args: {
  runtimeFamily: AssistantRuntimeFamily;
  actionId: string | null;
  tenantLabel: string;
}) : ThinkingStepTemplate[] {
  if (args.runtimeFamily === "immigration") {
    switch (args.actionId) {
      case "next-step":
        return [
          { id: "load-case", label: "Loading the case graph", durationLabel: "2s" },
          { id: "rank-blockers", label: "Ranking blocking requests", durationLabel: "4s" },
          { id: "route-surface", label: "Preparing the right next action", durationLabel: "4s" },
        ];
      case "why-this-request":
        return [
          { id: "load-stage", label: "Loading stage and request context", durationLabel: "2s" },
          { id: "check-intake", label: "Checking Smart Intake field mappings", durationLabel: "4s" },
          { id: "draft-context", label: "Drafting a grounded explanation", durationLabel: "4s" },
        ];
      case "document-read":
        return [
          { id: "load-case", label: "Loading the case graph", durationLabel: "2s" },
          { id: "search-docs", label: "Searching processed document excerpts", durationLabel: "4s" },
          { id: "ground-answer", label: "Grounding the answer in uploaded evidence", durationLabel: "5s" },
        ];
      default:
        return [
          { id: "load-case", label: "Loading the case graph", durationLabel: "2s" },
          { id: "check-intake", label: "Checking Smart Intake and request context", durationLabel: "4s" },
          { id: "draft-answer", label: "Drafting a grounded case answer", durationLabel: "5s" },
        ];
    }
  }

  switch (args.actionId) {
    case "profile-read":
      return [
        { id: "load-packet", label: "Loading founder packet", durationLabel: "2s" },
        { id: "cross-check", label: "Cross-checking profile and assets", durationLabel: "4s" },
        { id: "synthesize", label: "Synthesizing operator readout", durationLabel: "6s" },
      ];
    case "gap-scan":
      return [
        { id: "scan-claims", label: "Scanning packet for major claims", durationLabel: "2s" },
        { id: "check-evidence", label: "Checking each against the current evidence", durationLabel: "5s" },
        { id: "rank-gaps", label: "Ranking the gaps by severity", durationLabel: "3s" },
      ];
    case "warm-intro":
      return [
        { id: "load-open-to", label: "Reading open-to signals and support asks", durationLabel: "2s" },
        { id: "compare-fit", label: `Checking current fit across ${args.tenantLabel} context`, durationLabel: "4s" },
        { id: "rank-intros", label: "Ranking the strongest next intro", durationLabel: "5s" },
      ];
    default:
      return [
        { id: "load-context", label: "Loading founder packet", durationLabel: "2s" },
        { id: "gather-support", label: "Gathering supporting context", durationLabel: "4s" },
        { id: "draft-answer", label: "Drafting grounded answer", durationLabel: "5s" },
      ];
  }
}

function buildFollowups(args: {
  runtimeFamily: AssistantRuntimeFamily;
  subjectFirstName: string;
  actionId: string | null;
  lastMode: PortalAssistantMode | null;
}) {
  if (args.runtimeFamily === "immigration") {
    switch (args.lastMode ?? args.actionId) {
      case "next_step":
      case "next-step":
        return [
          "Show me the related request",
          "What documents are still missing?",
          "Do I need consultant review for this?",
        ];
      case "smart_intake":
      case "why-this-request":
        return [
          "What fields are tied to my passport?",
          "Which family member is this request for?",
          "Show me the related form request",
        ];
      case "document_evidence":
      case "document-read":
        return [
          "Do you already have my proof of funds?",
          "Which documents are still missing?",
          "Open my documents page",
        ];
      case "booking":
        return [
          "Open the booking page",
          "What should I prepare before the call?",
          "What is blocking my case right now?",
        ];
      default:
        return [
          "What should I do next?",
          "Why are you asking for this?",
          "Book a call with my case team",
        ];
    }
  }

  switch (args.actionId) {
    case "profile-read":
      return [
        `What questions would investors ask ${args.subjectFirstName} first?`,
        "How does this compare to Cohort 7 averages?",
        "Draft a one-pager from the packet",
      ];
    case "gap-scan":
      return [
        "Suggest sources for the market sizing claim",
        `How should ${args.subjectFirstName} position the team story?`,
        "Generate a list of follow-up questions",
      ];
    case "warm-intro":
      return [
        "Draft an intro email",
        "Show me other strong-fit mentors",
        `What should ${args.subjectFirstName} prepare before the first meeting?`,
      ];
    default:
      return [
        "Show me the supporting evidence",
        "Compare this to Cohort 7 average",
        `What should ${args.subjectFirstName} prioritize next?`,
      ];
  }
}

function normalizeSourceKind(value: string | undefined): DisplaySource["kind"] {
  if (value === "html" || value === "pdf" || value === "text" || value === "unsupported") {
    return value;
  }
  return "text";
}

function buildDisplaySources(args: {
  runtimeFamily: AssistantRuntimeFamily;
  subjectName: string;
  sources: ChatResponse["sourcesUsed"];
}) : DisplaySource[] {
  const packetSource: DisplaySource = {
    title: args.runtimeFamily === "immigration"
      ? `${args.subjectName}'s case workspace`
      : `${args.subjectName}'s founder packet`,
    kind: "text",
    href: null,
    synthetic: true,
  };

  const normalized = (args.sources ?? [])
    .filter((source) => typeof source?.title === "string" && source.title.trim().length > 0)
    .map((source) => ({
      title: source?.title?.trim() || "Supporting source",
      kind: normalizeSourceKind(source?.kind),
      href: typeof source?.href === "string" && source.href.trim().length > 0 ? source.href.trim() : null,
    }));

  return [packetSource, ...normalized];
}

function splitAnswerIntoParagraphs(answer: string) {
  const normalized = answer.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length > 1) return blocks;

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.length > 1 ? lines : [normalized];
}

function buildParagraphCitationMap(paragraphCount: number, sourceCount: number) {
  const map = Array.from({ length: paragraphCount }, () => [] as number[]);
  if (paragraphCount === 0 || sourceCount === 0) return map;

  if (paragraphCount === 1) {
    return [Array.from({ length: sourceCount }, (_, index) => index)];
  }

  for (let sourceIndex = 0; sourceIndex < sourceCount; sourceIndex += 1) {
    const targetIndex = Math.min(sourceIndex, paragraphCount - 1);
    map[targetIndex]?.push(sourceIndex);
  }

  return map;
}

function buildSourceMeta(
  source: DisplaySource,
  agentLabel: string | null,
  runtimeFamily: AssistantRuntimeFamily,
) {
  const kind = source.kind === "pdf"
    ? "PDF"
    : source.kind === "html"
      ? "Website"
      : source.kind === "text"
        ? source.synthetic && runtimeFamily === "accelerator"
          ? "Packet"
          : "Workspace"
        : "Source";

  if (source.synthetic && agentLabel) {
    return `${kind} · ${agentLabel}`;
  }

  return agentLabel ? `${kind} · ${agentLabel}` : kind;
}

function buildSourceSummary(source: DisplaySource, runtimeFamily: AssistantRuntimeFamily) {
  if (source.synthetic) {
    return runtimeFamily === "immigration"
      ? "Matter status, stages, requests, Smart Intake mappings, appointments, activity, and client-safe consultant notes from the current case."
      : "Founder identity, venture summary, traction, program goals, networking asks, and linked assets from the current packet.";
  }

  if (source.kind === "pdf") {
    return "Document context used to support this answer.";
  }

  if (source.kind === "html") {
    return "Website context used to support this answer.";
  }

  return "Supporting context used to ground this answer.";
}

function normalizeConnectionSuggestions(suggestions: ChatResponse["connectionSuggestions"]) {
  return (suggestions ?? [])
    .map((suggestion) => {
      const founderName = typeof suggestion?.founderName === "string" ? suggestion.founderName.trim() : "";
      const startupName = typeof suggestion?.startupName === "string" ? suggestion.startupName.trim() : "";
      if (!founderName && !startupName) return null;

      return {
        founderName: founderName || "Suggested founder",
        founderRole: typeof suggestion?.founderRole === "string" ? suggestion.founderRole.trim() || null : null,
        headline: typeof suggestion?.headline === "string" ? suggestion.headline.trim() || null : null,
        startupName: startupName || "Startup",
        score: typeof suggestion?.score === "string" && suggestion.score.trim().length > 0
          ? suggestion.score.trim()
          : "Match",
        reasons: Array.isArray(suggestion?.reasons)
          ? suggestion.reasons.filter((reason) => typeof reason === "string" && reason.trim().length > 0).slice(0, 3)
          : [],
      } satisfies DisplayConnectionSuggestion;
    })
    .filter((suggestion): suggestion is DisplayConnectionSuggestion => Boolean(suggestion));
}

function normalizeMemberSuggestions(suggestions: ChatResponse["memberSuggestions"]) {
  return (suggestions ?? [])
    .map((suggestion) => {
      const founderName = typeof suggestion?.founderName === "string" ? suggestion.founderName.trim() : "";
      const startupName = typeof suggestion?.startupName === "string" ? suggestion.startupName.trim() : "";
      if (!founderName && !startupName) return null;

      return {
        founderName: founderName || "Suggested member",
        startupName: startupName || "Startup",
        headline: typeof suggestion?.headline === "string" ? suggestion.headline.trim() || null : null,
        href: typeof suggestion?.href === "string" && suggestion.href.trim().length > 0 ? suggestion.href.trim() : null,
        score: typeof suggestion?.score === "number" && Number.isFinite(suggestion.score)
          ? suggestion.score
          : 0,
        confidenceLabel: suggestion?.confidenceLabel === "high" || suggestion?.confidenceLabel === "medium" || suggestion?.confidenceLabel === "low"
          ? suggestion.confidenceLabel
          : "medium",
        evidenceCount: typeof suggestion?.evidenceCount === "number" && Number.isFinite(suggestion.evidenceCount)
          ? suggestion.evidenceCount
          : 0,
        warningLabel: typeof suggestion?.warningLabel === "string" ? suggestion.warningLabel.trim() || null : null,
        reasons: Array.isArray(suggestion?.reasons)
          ? suggestion.reasons.filter((reason) => typeof reason === "string" && reason.trim().length > 0).slice(0, 3)
          : [],
      } satisfies DisplayMemberSuggestion;
    })
    .filter((suggestion): suggestion is DisplayMemberSuggestion => Boolean(suggestion));
}

function buildConnectionBadgeLabel(index: number) {
  if (index === 0) return "Best fit";
  if (index === 1) return "Also strong";
  return "Worth a look";
}

function buildConnectionMeta(suggestion: DisplayConnectionSuggestion) {
  return [suggestion.startupName, suggestion.founderRole].filter(Boolean).join(" · ");
}

function buildMemberMeta(suggestion: DisplayMemberSuggestion) {
  const evidenceText = suggestion.evidenceCount > 0
    ? `${suggestion.evidenceCount} support${suggestion.evidenceCount === 1 ? " signal" : " signals"}`
    : null;
  const confidenceText = suggestion.confidenceLabel === "high"
    ? "High confidence"
    : suggestion.confidenceLabel === "medium"
      ? "Medium confidence"
      : "Lower confidence";

  return [suggestion.startupName, confidenceText, evidenceText].filter(Boolean).join(" · ");
}

function buildInitials(label: string) {
  return label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function isOpenableHref(href: string | null) {
  if (!href) return false;
  return href.startsWith("/") || /^https?:\/\//i.test(href);
}

const QUICK_ACTION_ICON: Record<QuickAction["id"], typeof BookOpenText> = {
  "profile-read": BookOpenText,
  "gap-scan": Search,
  "warm-intro": Users,
  "next-step": Sparkles,
  "why-this-request": FileText,
  "document-read": Search,
};

const SCOPE_ICON: Record<ScopeKey, typeof FileText> = {
  packet: FileText,
  cohort: Users,
  all: Globe2,
};

const SOURCE_ICON: Record<DisplaySource["kind"], typeof FileText> = {
  pdf: FileText,
  html: Globe2,
  text: FileText,
  unsupported: FileText,
};

function pause(duration: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, duration);
  });
}

export function buildAssistantRequestUrl(controllerContext?: PortalControllerContext | null) {
  if (!controllerContext?.portalSlug) {
    return "/api/widget-library-demo/chat";
  }
  return buildTenantPortalApiPath({
    slug: controllerContext.portalSlug,
    runtimeFamily: controllerContext.runtimeFamily === "immigration" ? "immigration" : "accelerator",
    token: controllerContext.token ?? null,
    invite: controllerContext.invite ?? null,
    suffix: "assistant",
  });
}

export function WidgetLibraryDemoChatAssistant({
  founderName,
  startupName,
  readinessScore: _readinessScore,
  controllerContext,
  assistantTenantLabel,
  onAssistantAction,
  onClose,
}: {
  founderName: string;
  startupName: string;
  readinessScore: number;
  controllerContext?: PortalControllerContext | null;
  assistantTenantLabel?: string | null;
  onAssistantAction?: ((action: PortalAssistantNextAction) => Promise<void> | void) | null;
  onClose?: (() => void) | null;
  variant?: "floating" | "rail";
}) {
  const founderFirstName = useMemo(() => getFounderFirstName(founderName), [founderName]);
  const runtimeFamily: AssistantRuntimeFamily = controllerContext?.runtimeFamily === "immigration"
    ? "immigration"
    : "accelerator";
  const resolvedAssistantTenantLabel = useMemo(
    () => humanizeTenantLabel(assistantTenantLabel) ?? humanizeTenantLabel(controllerContext?.tenantSlug) ?? "Portal",
    [assistantTenantLabel, controllerContext?.tenantSlug],
  );
  const quickActions = useMemo(
    () => buildQuickActions({
      runtimeFamily,
      subjectFirstName: founderFirstName,
    }),
    [founderFirstName, runtimeFamily],
  );
  const scopeOptions = useMemo(
    () => buildScopeOptions({
      runtimeFamily,
      subjectFirstName: founderFirstName,
      tenantLabel: resolvedAssistantTenantLabel,
    }),
    [founderFirstName, resolvedAssistantTenantLabel, runtimeFamily],
  );
  const defaultHistory = useMemo(
    () => buildDefaultHistory({
      runtimeFamily,
      subjectFirstName: founderFirstName,
    }),
    [founderFirstName, runtimeFamily],
  );
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const requestUrl = useMemo(() => buildAssistantRequestUrl(controllerContext), [controllerContext]);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const toastTimeoutRef = useRef<number | null>(null);

  const [view, setView] = useState<"answer" | "suggestions">("suggestions");
  const [pending, setPending] = useState(false);
  const [streamingAnswer, setStreamingAnswer] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [input, setInput] = useState("");
  const [agentLabel, setAgentLabel] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(defaultHistory);
  const [scope, setScope] = useState<ScopeOption>(scopeOptions[0]!);
  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const [latestActionId, setLatestActionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string | null>(null);
  const [answerParagraphs, setAnswerParagraphs] = useState<string[]>([]);
  const [displayedParagraphs, setDisplayedParagraphs] = useState<string[]>([]);
  const [memberSuggestionMessage, setMemberSuggestionMessage] = useState<string | null>(null);
  const [memberSuggestions, setMemberSuggestions] = useState<DisplayMemberSuggestion[]>([]);
  const [memberSuggestionStatus, setMemberSuggestionStatus] = useState<ChatResponse["memberSuggestionStatus"]>("not_requested");
  const [connectionSuggestions, setConnectionSuggestions] = useState<DisplayConnectionSuggestion[]>([]);
  const [sources, setSources] = useState<DisplaySource[]>([]);
  const [assistantMode, setAssistantMode] = useState<PortalAssistantMode | null>(null);
  const [requiresConsultantReview, setRequiresConsultantReview] = useState(false);
  const [nextAction, setNextAction] = useState<PortalAssistantNextAction | null>(null);
  const [pendingNextActionId, setPendingNextActionId] = useState<string | null>(null);
  const [expandedCitationIndex, setExpandedCitationIndex] = useState<number | null>(null);
  const [thinkingSteps, setThinkingSteps] = useState<ThinkingStep[]>([]);
  const [stepsCollapsed, setStepsCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  void startupName;
  void _readinessScore;

  useEffect(() => {
    abortRef.current?.abort();
    runIdRef.current += 1;
    setView("suggestions");
    setPending(false);
    setStreamingAnswer(false);
    setHistoryOpen(false);
    setScopeOpen(false);
    setInput("");
    setAgentLabel(null);
    setHistory(defaultHistory);
    setScope(scopeOptions[0]!);
    setConversation([]);
    setLatestActionId(null);
    setCurrentQuestion(null);
    setCurrentPrompt(null);
    setAnswerParagraphs([]);
    setDisplayedParagraphs([]);
    setMemberSuggestionMessage(null);
    setMemberSuggestions([]);
    setMemberSuggestionStatus("not_requested");
    setConnectionSuggestions([]);
    setSources([]);
    setAssistantMode(null);
    setRequiresConsultantReview(false);
    setNextAction(null);
    setPendingNextActionId(null);
    setExpandedCitationIndex(null);
    setThinkingSteps([]);
    setStepsCollapsed(false);
    setToast(null);
    setError(null);
  }, [defaultHistory, founderName, scopeOptions, startupName]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [connectionSuggestions, displayedParagraphs, error, expandedCitationIndex, memberSuggestionMessage, memberSuggestionStatus, memberSuggestions, thinkingSteps, view]);

  useEffect(() => () => {
    abortRef.current?.abort();
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 120)}px`;
  }, [input]);

  function closePopovers() {
    setHistoryOpen(false);
    setScopeOpen(false);
  }

  function showToast(message: string) {
    setToast(message);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, 2200);
  }

  function resetAnswerView() {
    abortRef.current?.abort();
    runIdRef.current += 1;
    setPending(false);
    setStreamingAnswer(false);
    setConversation([]);
    setCurrentQuestion(null);
    setCurrentPrompt(null);
    setAnswerParagraphs([]);
    setDisplayedParagraphs([]);
    setMemberSuggestionMessage(null);
    setMemberSuggestions([]);
    setMemberSuggestionStatus("not_requested");
    setConnectionSuggestions([]);
    setSources([]);
    setAssistantMode(null);
    setRequiresConsultantReview(false);
    setNextAction(null);
    setPendingNextActionId(null);
    setExpandedCitationIndex(null);
    setThinkingSteps([]);
    setStepsCollapsed(false);
    setError(null);
    setLatestActionId(null);
    setInput("");
    setView("suggestions");
    closePopovers();
  }

  function deleteHistoryEntry(entryId: string) {
    const entry = history.find((item) => item.id === entryId);
    if (!entry) return;

    if (!window.confirm(`Delete this chat?\n\n${entry.question}`)) {
      return;
    }

    setHistory((current) => current.filter((item) => item.id !== entryId));
    if (currentPrompt === entry.prompt && currentQuestion === entry.question) {
      resetAnswerView();
    }
    showToast("Chat deleted");
  }

  async function animateThinking(runId: number, templates: ThinkingStepTemplate[]) {
    setThinkingSteps(templates.map((step) => ({ ...step, status: "pending" as const })));
    setStepsCollapsed(false);

    for (let index = 0; index < templates.length; index += 1) {
      if (runId !== runIdRef.current) return;

      setThinkingSteps((current) => current.map((step, stepIndex) => {
        if (stepIndex < index) return { ...step, status: "done" };
        if (stepIndex === index) return { ...step, status: "active" };
        return { ...step, status: "pending" };
      }));

      await pause(900 + Math.random() * 500);
      if (runId !== runIdRef.current) return;

      setThinkingSteps((current) => current.map((step, stepIndex) => (
        stepIndex === index ? { ...step, status: "done" } : step
      )));
    }

    await pause(320);
    if (runId === runIdRef.current) {
      setStepsCollapsed(true);
    }
  }

  async function streamAnswer(runId: number, paragraphs: string[]) {
    setStreamingAnswer(true);
    setDisplayedParagraphs(paragraphs.map(() => ""));

    for (let paragraphIndex = 0; paragraphIndex < paragraphs.length; paragraphIndex += 1) {
      const words = paragraphs[paragraphIndex]!.split(/\s+/).filter(Boolean);
      let current = "";

      for (let wordIndex = 0; wordIndex < words.length; wordIndex += 1) {
        if (runId !== runIdRef.current) return;
        current = current.length > 0 ? `${current} ${words[wordIndex]}` : words[wordIndex]!;
        setDisplayedParagraphs((existing) => {
          const next = [...existing];
          next[paragraphIndex] = current;
          return next;
        });
        await pause(28 + Math.random() * 50);
      }

      await pause(120);
    }

    if (runId === runIdRef.current) {
      setStreamingAnswer(false);
    }
  }

  async function runQuestion(args: {
    actionId?: string | null;
    mode: "followup" | "new";
    prompt: string;
    question: string;
  }) {
    const trimmedPrompt = args.prompt.trim();
    const trimmedQuestion = args.question.trim();
    if (!trimmedPrompt || pending) return;

    closePopovers();
    abortRef.current?.abort();

    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    const controller = new AbortController();
    abortRef.current = controller;
    let didTimeout = false;
    const requestTimeout = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, ASSISTANT_REQUEST_TIMEOUT_MS);

    const baseConversation = args.mode === "followup" ? conversation : [];
    const nextConversation = [...baseConversation, { role: "user", content: trimmedPrompt } satisfies ChatMessage];

    setPending(true);
    setStreamingAnswer(false);
    setError(null);
    setView("answer");
    setInput("");
    setLatestActionId(args.actionId ?? null);
    setCurrentQuestion(trimmedQuestion);
    setCurrentPrompt(trimmedPrompt);
    setConversation(nextConversation);
    setAnswerParagraphs([]);
    setDisplayedParagraphs([]);
    setMemberSuggestionMessage(null);
    setMemberSuggestions([]);
    setMemberSuggestionStatus("not_requested");
    setConnectionSuggestions([]);
    setSources([]);
    setAssistantMode(null);
    setRequiresConsultantReview(false);
    setNextAction(null);
    setPendingNextActionId(null);
    setExpandedCitationIndex(null);

    setHistory((current) => [
      {
        id: buildId("history"),
        question: trimmedQuestion,
        prompt: trimmedPrompt,
        askedAt: Date.now(),
      },
      ...current.filter((entry) => entry.prompt !== trimmedPrompt).slice(0, 5),
    ]);

    const thinkingPromise = animateThinking(runId, buildThinkingSteps({
      runtimeFamily,
      actionId: args.actionId ?? null,
      tenantLabel: resolvedAssistantTenantLabel,
    }));

    try {
      const response = await fetch(requestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextConversation,
        }),
      });

      const payload = (await response.json().catch(() => null)) as ChatResponse | null;
      if (!response.ok || !payload?.answer) {
        throw new Error(payload?.error || "Failed to run portal assistant.");
      }

      await thinkingPromise;
      if (runId !== runIdRef.current) return;

      const nextMemberSuggestions = normalizeMemberSuggestions(payload.memberSuggestions);
      const nextSources = buildDisplaySources({
        runtimeFamily,
        subjectName: founderName,
        sources: payload.sourcesUsed,
      });
      const nextConnectionSuggestions = normalizeConnectionSuggestions(payload.connectionSuggestions);
      const paragraphs = splitAnswerIntoParagraphs(payload.answer);

      setAgentLabel([payload.provider, payload.model].filter(Boolean).join(" • ") || null);
      setMemberSuggestionMessage(typeof payload.memberSuggestionMessage === "string" ? payload.memberSuggestionMessage : null);
      setMemberSuggestions(nextMemberSuggestions);
      setMemberSuggestionStatus(payload.memberSuggestionStatus ?? "not_requested");
      setConnectionSuggestions(nextConnectionSuggestions);
      setSources(nextSources);
      setAssistantMode(payload.mode ?? null);
      setRequiresConsultantReview(Boolean(payload.requiresConsultantReview));
      setNextAction(payload.nextAction ?? null);
      setAnswerParagraphs(paragraphs);
      setConversation([...nextConversation, { role: "assistant", content: payload.answer }]);

      await streamAnswer(runId, paragraphs);
      if (runId !== runIdRef.current) return;
    } catch (assistantError) {
      if (controller.signal.aborted && !didTimeout) return;

      setError(
        didTimeout
          ? ASSISTANT_TIMEOUT_ERROR_MESSAGE
          : (assistantError instanceof Error ? assistantError.message : "Failed to run portal assistant."),
      );
      setStreamingAnswer(false);
      setDisplayedParagraphs([]);
      setAnswerParagraphs([]);
      setMemberSuggestionMessage(null);
      setMemberSuggestions([]);
      setMemberSuggestionStatus("not_requested");
      setConnectionSuggestions([]);
      setSources([]);
      setAssistantMode(null);
      setRequiresConsultantReview(false);
      setNextAction(null);
      setPendingNextActionId(null);
    } finally {
      window.clearTimeout(requestTimeout);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      if (runId === runIdRef.current) {
        setPending(false);
      }
    }
  }

  async function handleCopyAnswer() {
    const answerText = answerParagraphs.join("\n\n").trim();
    if (!answerText) return;

    try {
      await navigator.clipboard.writeText(answerText);
      showToast("Answer copied to clipboard");
    } catch {
      showToast("Unable to copy answer");
    }
  }

  async function handleRunAssistantAction() {
    if (!nextAction || !onAssistantAction || pendingNextActionId) {
      return;
    }

    setPendingNextActionId(nextAction.actionId);
    try {
      await onAssistantAction(nextAction);
      showToast(nextAction.kind === "acknowledge_info" ? "Request updated" : `${nextAction.label} ready`);
    } catch (actionError) {
      showToast(actionError instanceof Error ? actionError.message : "Unable to run that action");
    } finally {
      setPendingNextActionId(null);
    }
  }

  const canSend = input.trim().length > 0 && !pending;
  const followups = useMemo(() => buildFollowups({
    runtimeFamily,
    subjectFirstName: founderFirstName,
    actionId: latestActionId,
    lastMode: assistantMode,
  }), [assistantMode, founderFirstName, latestActionId, runtimeFamily]);
  const historyEntries = history.slice(0, 6);
  const paragraphCitations = useMemo(
    () => buildParagraphCitationMap(answerParagraphs.length, sources.length),
    [answerParagraphs.length, sources.length],
  );
  const composerHint = scope.preview
    ? "Preview scope only · replies still cite the founder packet"
    : runtimeFamily === "immigration"
      ? "Replies cite the case graph, Smart Intake, and uploaded documents · ↵ to send"
      : "Replies cite the packet · ↵ to send";
  const panelTitle = view === "answer" ? "Answer" : `Ask ${resolvedAssistantTenantLabel} AI`;

  return (
    <section
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[var(--color-bfn-bg)] text-[var(--color-bfn-ink)]"
      style={ASSISTANT_PANEL_TOKENS}
    >
      <div className="relative z-[5] flex items-start justify-between gap-3 border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-[18px] pb-3 pt-[14px]">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            onClick={resetAnswerView}
            disabled={pending || view !== "answer"}
            aria-label="Back"
            className={`mt-1 grid h-7 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)] ${view === "answer" ? "w-7 opacity-100" : "pointer-events-none w-0 border-transparent opacity-0"}`}
          >
            <ArrowLeft size={13} strokeWidth={1.8} />
          </button>

          <div className="min-w-0">
            <div className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
              <Sparkles size={11} strokeWidth={1.8} className="text-[var(--color-bfn-magic)]" />
              Portal assistant
            </div>
            <h2 className="m-0 text-[18px] font-medium tracking-[-0.014em] text-[var(--color-bfn-ink)]">
              {panelTitle}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="History"
            onClick={() => {
              setScopeOpen(false);
              setHistoryOpen((current) => !current);
            }}
            className="grid h-7 w-7 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
          >
            <Clock3 size={13} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onClose?.()}
            className="grid h-7 w-7 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
          >
            <X size={13} strokeWidth={1.8} />
          </button>
        </div>

      </div>

      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface-alt)] px-[18px] py-[10px] text-[12px] text-[var(--color-bfn-ink-2)]">
        <span className="grid h-[14px] w-[14px] place-items-center text-[var(--color-bfn-ok)]">
          <Check size={14} strokeWidth={1.8} />
        </span>
        <span>
          Grounded in{" "}
          <b className="font-medium text-[var(--color-bfn-ink)]">
            {scope.groundingName}
          </b>
        </span>
        <span className={`ml-auto inline-flex items-center gap-[5px] text-[11px] font-medium ${pending ? "text-[var(--color-bfn-magic)]" : "text-[var(--color-bfn-ok)]"}`}>
          <span className={`h-[5px] w-[5px] rounded-full ${pending ? "assistant-magic-dot bg-[var(--color-bfn-magic)]" : "assistant-live-dot bg-[var(--color-bfn-ok)]"}`} />
          {pending ? "Thinking..." : "Ready"}
        </span>
      </div>

      <div ref={bodyRef} className="assistant-scroll min-h-0 flex-1 overflow-y-auto px-[18px] pb-3 pt-[18px]">
        {view === "suggestions" ? (
          <div>
            <div className="mb-[10px] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
              Suggested actions
            </div>
            <div className="mb-[22px] overflow-hidden rounded-[8px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)]">
              {quickActions.map((action, index) => {
                const Icon = QUICK_ACTION_ICON[action.id];
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => {
                      void runQuestion({
                        actionId: action.id,
                        mode: "new",
                        prompt: action.prompt,
                        question: action.question,
                      });
                    }}
                    className={`grid w-full grid-cols-[28px_1fr_12px] items-start gap-2.5 px-3 py-3 text-left transition hover:bg-[var(--color-bfn-surface-alt)] ${index < quickActions.length - 1 ? "border-b border-[var(--color-bfn-line)]" : ""}`}
                  >
                    <span className="mt-[-1px] grid h-7 w-7 place-items-center rounded-[8px] bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-2)] transition group-hover:bg-[var(--color-bfn-magic-soft)]">
                      <Icon size={13} strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">{action.label}</span>
                      <span className="mt-0.5 block text-[12.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">{action.summary}</span>
                    </span>
                    <span className="self-center text-[var(--color-bfn-ink-4)]">
                      <ArrowRight size={13} strokeWidth={1.8} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            {currentQuestion ? (
              <div className="mb-4 border-b border-[var(--color-bfn-line)] pb-4">
                <div className="mb-[5px] text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
                  Your question
                </div>
                <p className="m-0 text-[16px] font-medium leading-[1.4] tracking-[-0.008em] text-[var(--color-bfn-ink)]">
                  {currentQuestion}
                </p>
              </div>
            ) : null}

            {thinkingSteps.length > 0 ? (
              <div className="mb-[18px] rounded-[8px] border border-[rgba(91,63,204,0.15)] bg-[var(--color-bfn-magic-soft)] px-3 py-[10px]">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-magic)]">
                  <Sparkles size={11} strokeWidth={1.5} className="assistant-orb-spin" />
                  Reasoning
                  <button
                    type="button"
                    onClick={() => setStepsCollapsed((current) => !current)}
                    className="ml-auto text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-magic)] transition hover:underline"
                  >
                    {stepsCollapsed ? "Show" : "Hide"}
                  </button>
                </div>

                {!stepsCollapsed ? (
                  <div>
                    {thinkingSteps.map((step) => (
                      <div key={step.id} className={`flex items-center gap-2 py-[3px] text-[12px] ${step.status === "pending" ? "opacity-45" : step.status === "active" ? "font-medium text-[var(--color-bfn-ink)]" : "text-[var(--color-bfn-ink-2)]"}`}>
                        <span className={`h-[7px] w-[7px] shrink-0 rounded-full border ${step.status === "done" ? "border-[var(--color-bfn-ok)] bg-[var(--color-bfn-ok)]" : step.status === "active" ? "assistant-magic-dot border-[var(--color-bfn-magic)] bg-[var(--color-bfn-magic)]" : "border-[var(--color-bfn-line-3)] bg-[var(--color-bfn-surface)]"}`} />
                        <span>{step.label}</span>
                        <span className="ml-auto text-[10.5px] tabular-nums text-[var(--color-bfn-ink-4)]">
                          {step.status === "done" ? step.durationLabel : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {error ? (
              <div className="mb-4 rounded-[8px] border border-[#E7D1CA] bg-[#FFF6F2] px-3 py-3 text-[12.5px] leading-[1.55] text-[#944A3A]">
                {error}
              </div>
            ) : null}

            {memberSuggestionStatus === "insufficient" && memberSuggestionMessage ? (
              <div className="mb-[18px] rounded-[8px] border border-[#E9D9B6] bg-[#FBF3DF] px-3 py-3 text-[12.5px] leading-[1.55] text-[#7A5B18]">
                {memberSuggestionMessage}
              </div>
            ) : null}

            {memberSuggestions.length > 0 ? (
              <div className="mb-[18px]">
                <div className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
                  Suggested members
                </div>
                <div className="grid gap-2.5">
                  {memberSuggestions.map((suggestion, index) => {
                    const meta = buildMemberMeta(suggestion);

                    return (
                      <div
                        key={`${suggestion.founderName}:${suggestion.startupName}:${index}`}
                        className={`rounded-[10px] border px-3 py-3 ${index === 0 ? "border-[rgba(91,63,204,0.18)] bg-[var(--color-bfn-magic-soft)]" : "border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)]"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${index === 0 ? "bg-white text-[var(--color-bfn-magic)]" : "bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-2)]"}`}>
                            {buildInitials(suggestion.founderName)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              <div className="truncate text-[13.5px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">
                                {suggestion.founderName}
                              </div>
                              <span className={`inline-flex h-5 items-center rounded-full px-[8px] text-[10.5px] font-medium ${index === 0 ? "bg-white text-[var(--color-bfn-magic)]" : "bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-3)]"}`}>
                                {buildConnectionBadgeLabel(index)}
                              </span>
                            </div>

                            {meta ? (
                              <div className="text-[11.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">
                                {meta}
                              </div>
                            ) : null}

                            {suggestion.headline ? (
                              <div className="mt-1 text-[12px] leading-[1.5] text-[var(--color-bfn-ink-2)]">
                                {suggestion.headline}
                              </div>
                            ) : null}

                            {suggestion.reasons.length > 0 ? (
                              <div className="mt-2 grid gap-1.5">
                                {suggestion.reasons.map((reason, reasonIndex) => (
                                  <div
                                    key={`${suggestion.founderName}:reason:${reasonIndex}`}
                                    className={`grid grid-cols-[18px_1fr] items-start gap-2 rounded-[8px] px-[10px] py-[8px] ${index === 0 ? "bg-white/80" : "bg-[var(--color-bfn-surface-alt)]"}`}
                                  >
                                    <span className={`grid h-[18px] w-[18px] place-items-center rounded-full text-[10px] font-medium ${index === 0 ? "bg-[var(--color-bfn-magic-soft)] text-[var(--color-bfn-magic)]" : "bg-white text-[var(--color-bfn-ink-3)]"}`}>
                                      {reasonIndex + 1}
                                    </span>
                                    <span className="text-[11.5px] leading-[1.5] text-[var(--color-bfn-ink-2)]">
                                      {reason}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : null}

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              {suggestion.warningLabel ? (
                                <span className={`inline-flex h-5 items-center rounded-full px-[8px] text-[10.5px] font-medium ${index === 0 ? "bg-white text-[#8A6414]" : "bg-[var(--color-bfn-surface-alt)] text-[#8A6414]"}`}>
                                  {suggestion.warningLabel}
                                </span>
                              ) : null}
                              {isOpenableHref(suggestion.href) ? (
                                <a
                                  href={suggestion.href ?? "#"}
                                  className={`inline-flex h-5 items-center rounded-full border px-[8px] text-[10.5px] font-medium transition ${index === 0 ? "border-white bg-white text-[var(--color-bfn-magic)] hover:bg-white/90" : "border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] text-[var(--color-bfn-ink-2)] hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"}`}
                                >
                                  Open member
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {memberSuggestions.length === 0 && connectionSuggestions.length > 0 ? (
              <div className="mb-[18px]">
                <div className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
                  Suggested members
                </div>
                <div className="grid gap-2.5">
                  {connectionSuggestions.map((suggestion, index) => {
                    const meta = buildConnectionMeta(suggestion);

                    return (
                      <div
                        key={`${suggestion.founderName}:${suggestion.startupName}:${index}`}
                        className={`rounded-[10px] border px-3 py-3 ${index === 0 ? "border-[rgba(91,63,204,0.18)] bg-[var(--color-bfn-magic-soft)]" : "border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)]"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${index === 0 ? "bg-white text-[var(--color-bfn-magic)]" : "bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-2)]"}`}>
                            {buildInitials(suggestion.founderName)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              <div className="truncate text-[13.5px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">
                                {suggestion.founderName}
                              </div>
                              <span className={`inline-flex h-5 items-center rounded-full px-[8px] text-[10.5px] font-medium ${index === 0 ? "bg-white text-[var(--color-bfn-magic)]" : "bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-3)]"}`}>
                                {buildConnectionBadgeLabel(index)}
                              </span>
                            </div>

                            {meta ? (
                              <div className="text-[11.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">
                                {meta}
                              </div>
                            ) : null}

                            {suggestion.headline ? (
                              <div className="mt-1 text-[12px] leading-[1.5] text-[var(--color-bfn-ink-2)]">
                                {suggestion.headline}
                              </div>
                            ) : null}

                            {suggestion.reasons.length > 0 ? (
                              <div className="mt-2 grid gap-1.5">
                                {suggestion.reasons.map((reason, reasonIndex) => (
                                  <div
                                    key={`${suggestion.founderName}:reason:${reasonIndex}`}
                                    className={`grid grid-cols-[18px_1fr] items-start gap-2 rounded-[8px] px-[10px] py-[8px] ${index === 0 ? "bg-white/80" : "bg-[var(--color-bfn-surface-alt)]"}`}
                                  >
                                    <span className={`grid h-[18px] w-[18px] place-items-center rounded-full text-[10px] font-medium ${index === 0 ? "bg-[var(--color-bfn-magic-soft)] text-[var(--color-bfn-magic)]" : "bg-white text-[var(--color-bfn-ink-3)]"}`}>
                                      {reasonIndex + 1}
                                    </span>
                                    <span className="text-[11.5px] leading-[1.5] text-[var(--color-bfn-ink-2)]">
                                      {reason}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {answerParagraphs.length > 0 ? (
              <div>
                {answerParagraphs.map((_, paragraphIndex) => {
                  const visibleParagraph = displayedParagraphs[paragraphIndex] ?? "";
                  const showCursor = streamingAnswer
                    && paragraphIndex === displayedParagraphs.findIndex((item, index) => (
                      index === displayedParagraphs.length - 1 ? item !== answerParagraphs[index] : displayedParagraphs[index + 1] === ""
                    ));
                  const citationIndices = paragraphCitations[paragraphIndex] ?? [];

                  if (!visibleParagraph && !showCursor) return null;

                  return (
                    <div key={`paragraph:${paragraphIndex}`} className="mb-4">
                      <p className="m-0 text-[14.5px] leading-[1.65] text-[var(--color-bfn-ink)]">
                        {visibleParagraph}
                        {citationIndices.map((citationIndex) => (
                          <button
                            key={`cite:${citationIndex}`}
                            type="button"
                            onClick={() => {
                              setExpandedCitationIndex((current) => current === citationIndex ? null : citationIndex);
                            }}
                            className={`ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border px-[5px] text-[10.5px] font-medium tabular-nums transition ${expandedCitationIndex === citationIndex ? "border-[var(--color-bfn-magic)] bg-[var(--color-bfn-magic)] text-white" : "border-[rgba(91,63,204,0.15)] bg-[var(--color-bfn-magic-soft)] text-[var(--color-bfn-magic)] hover:border-[var(--color-bfn-magic)] hover:bg-[var(--color-bfn-magic)] hover:text-white"}`}
                          >
                            {citationIndex + 1}
                          </button>
                        ))}
                        {showCursor ? <span className="assistant-cursor ml-[2px] inline-block align-[-2px]" /> : null}
                      </p>

                      {citationIndices.map((citationIndex) => {
                        const source = sources[citationIndex];
                        if (!source || expandedCitationIndex !== citationIndex) return null;
                        const Icon = SOURCE_ICON[source.kind];

                        return (
                          <div key={`source:${citationIndex}`} className="mt-2 rounded-r-[6px] border border-[var(--color-bfn-line)] border-l-[2px] border-l-[var(--color-bfn-magic)] bg-[var(--color-bfn-surface)] px-3 py-[10px] text-[12.5px] leading-[1.5] text-[var(--color-bfn-ink-2)]">
                            <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.03em] text-[var(--color-bfn-ink-3)]">
                              <Icon size={10} strokeWidth={1.6} />
                              {source.title}
                            </div>
                            <div className="italic text-[var(--color-bfn-ink)]">
                              {buildSourceSummary(source, runtimeFamily)}
                            </div>
                            <div className="mt-1.5 text-[11px] text-[var(--color-bfn-ink-3)]">
                              {buildSourceMeta(source, agentLabel, runtimeFamily)}
                              {isOpenableHref(source.href) ? (
                                <>
                                  {" · "}
                                  <a
                                    href={source.href ?? "#"}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="underline decoration-[var(--color-bfn-line-2)] underline-offset-2"
                                  >
                                    Open source
                                  </a>
                                </>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {!pending && !error && answerParagraphs.length > 0 ? (
              <>
                <div className="mt-[14px] flex flex-wrap gap-[6px] border-t border-[var(--color-bfn-line)] pt-[14px]">
                  {requiresConsultantReview ? (
                    <div className="mb-2 w-full rounded-[8px] border border-[#E9D9B6] bg-[#FBF3DF] px-3 py-3 text-[12.5px] leading-[1.55] text-[#7A5B18]">
                      Consultant review is still required before eligibility, legal advice, or filing signoff is final.
                    </div>
                  ) : null}
                  {nextAction && onAssistantAction ? (
                    <button
                      type="button"
                      onClick={() => {
                        void handleRunAssistantAction();
                      }}
                      disabled={pendingNextActionId === nextAction.actionId}
                      className="inline-flex h-[30px] items-center gap-[6px] rounded-full bg-[var(--color-bfn-magic)] px-[12px] text-[11.5px] font-medium text-white transition hover:bg-[#4A31A8] disabled:cursor-not-allowed disabled:bg-[rgba(91,63,204,0.45)]"
                    >
                      {pendingNextActionId === nextAction.actionId ? (
                        <Loader2 size={11} strokeWidth={1.8} className="assistant-orb-spin" />
                      ) : (
                        <Sparkles size={11} strokeWidth={1.8} />
                      )}
                      {nextAction.label}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyAnswer();
                    }}
                    className="inline-flex h-[26px] items-center gap-[5px] rounded-full border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-[10px] text-[11.5px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                  >
                    <Copy size={10} strokeWidth={1.8} />
                    Copy
                  </button>
                  {runtimeFamily !== "immigration" ? (
                    <button
                      type="button"
                      onClick={() => showToast("Send to founder is not wired yet")}
                      className="inline-flex h-[26px] items-center gap-[5px] rounded-full border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-[10px] text-[11.5px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                    >
                      <SendHorizontal size={10} strokeWidth={1.8} />
                      Send to founder
                    </button>
                  ) : null}
                  {runtimeFamily !== "immigration" ? (
                    <button
                      type="button"
                      onClick={() => showToast("Save to notes is not wired yet")}
                      className="inline-flex h-[26px] items-center gap-[5px] rounded-full border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-[10px] text-[11.5px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                    >
                      <Bookmark size={10} strokeWidth={1.8} />
                      Save to notes
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentPrompt || !currentQuestion) return;
                      void runQuestion({
                        actionId: latestActionId,
                        mode: "new",
                        prompt: currentPrompt,
                        question: currentQuestion,
                      });
                    }}
                    className="inline-flex h-[26px] items-center gap-[5px] rounded-full border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-[10px] text-[11.5px] font-[450] text-[var(--color-bfn-ink-2)] transition hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                  >
                    <RefreshCw size={10} strokeWidth={1.8} />
                    Regenerate
                  </button>
                </div>

                <div className="mt-[18px]">
                  <div className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
                    Suggested follow-ups
                  </div>
                  {followups.map((followup) => (
                    <button
                      key={followup}
                      type="button"
                      onClick={() => {
                        void runQuestion({
                          mode: "followup",
                          prompt: followup,
                          question: followup,
                        });
                      }}
                      className="mb-[6px] grid w-full grid-cols-[14px_1fr_14px] items-center gap-2 rounded-full border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-3 py-[9px] text-left text-[12.5px] text-[var(--color-bfn-ink-2)] transition hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
                    >
                      <span className="grid place-items-center text-[var(--color-bfn-magic)]">
                        <Sparkles size={11} strokeWidth={1.8} />
                      </span>
                      <span>{followup}</span>
                      <span className="text-[var(--color-bfn-ink-4)]">
                        <ArrowRight size={11} strokeWidth={1.8} />
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>

      <div className="relative shrink-0 border-t border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-[18px] pb-4 pt-3">
        <div className="relative mb-[10px] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setHistoryOpen(false);
              setScopeOpen((current) => !current);
            }}
            className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-[10px] text-[11.5px] font-[450] transition ${scopeOpen ? "border-[var(--color-bfn-ink)] bg-[var(--color-bfn-ink)] text-white" : "border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] text-[var(--color-bfn-ink-2)] hover:border-[var(--color-bfn-line-3)] hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"}`}
          >
            <FileText size={10} strokeWidth={1.8} />
            <span>{scope.label}</span>
            <ChevronDown size={10} strokeWidth={1.8} className={scopeOpen ? "text-white/70" : "text-[var(--color-bfn-ink-4)]"} />
          </button>

          {scopeOpen ? (
            <div className="absolute bottom-[calc(100%+4px)] left-0 z-30 min-w-[240px] rounded-[8px] border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08),0_2px_6px_rgba(0,0,0,0.04)]">
              {scopeOptions.map((option) => {
                const Icon = SCOPE_ICON[option.key];
                const selected = option.key === scope.key;

                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => {
                      setScope(option);
                      setScopeOpen(false);
                      showToast(option.preview ? `${option.label} is preview-only for now` : `Scope changed to ${option.description}`);
                    }}
                    className="grid w-full grid-cols-[16px_1fr_14px] items-center gap-[9px] rounded-[6px] px-[10px] py-2 text-left transition hover:bg-[var(--color-bfn-surface-hover)]"
                  >
                    <span className="grid place-items-center text-[var(--color-bfn-ink-3)]">
                      <Icon size={12} strokeWidth={1.6} />
                    </span>
                    <span>
                      <span className="block text-[12.5px] font-medium text-[var(--color-bfn-ink)]">
                        {option.label}
                      </span>
                      <span className="mt-[1px] block text-[11px] text-[var(--color-bfn-ink-3)]">
                        {option.subtitle}
                      </span>
                    </span>
                    <span className={`text-[var(--color-bfn-magic)] ${selected ? "opacity-100" : "opacity-0"}`}>
                      <Check size={12} strokeWidth={2.2} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="rounded-[12px] border border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface)] px-[14px] py-[6px] shadow-[0_1px_2px_rgba(27,27,24,0.02)] focus-within:border-[var(--color-bfn-ink-3)] focus-within:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]">
          <div className="flex items-end gap-[6px]">
            <textarea
              ref={inputRef}
              value={input}
              disabled={pending}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (!canSend) return;
                  void runQuestion({
                    mode: view === "answer" && conversation.length > 0 ? "followup" : "new",
                    prompt: input,
                    question: input,
                  });
                }
              }}
              rows={1}
              className="min-h-6 max-h-[120px] flex-1 resize-none bg-transparent py-[6px] text-[14px] leading-[1.5] text-[var(--color-bfn-ink)] outline-none placeholder:text-[var(--color-bfn-ink-4)] disabled:text-[var(--color-bfn-ink-3)]"
              placeholder={view === "answer"
                ? "Ask a follow-up..."
                : runtimeFamily === "immigration"
                  ? "Ask about your case, requests, forms, uploaded documents, or booking..."
                  : `Ask about ${founderFirstName}'s story, gaps, fit, or next intro...`}
            />
            <button
              type="button"
              onClick={() => {
                if (!canSend) return;
                void runQuestion({
                  mode: view === "answer" && conversation.length > 0 ? "followup" : "new",
                  prompt: input,
                  question: input,
                });
              }}
              disabled={!canSend}
              aria-label="Send"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition ${pending ? "bg-[var(--color-bfn-magic-soft)] text-[var(--color-bfn-magic)]" : canSend ? "bg-[var(--color-bfn-magic)] text-white hover:bg-[#4A31A8]" : "bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-4)]"}`}
            >
              {pending ? (
                <Loader2 size={13} strokeWidth={1.8} className="assistant-orb-spin" />
              ) : (
                <Send size={13} strokeWidth={1.8} className="-rotate-45 -translate-x-[1px]" />
              )}
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--color-bfn-ink-4)]">
          <Sparkles size={10} strokeWidth={1.8} className="text-[var(--color-bfn-magic)]" />
          <span>{composerHint}</span>
        </div>
      </div>

      {historyOpen ? (
        <aside className="absolute inset-y-0 right-0 z-30 flex w-[292px] max-w-[calc(100%-28px)] flex-col border-l border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] shadow-[-14px_0_32px_rgba(0,0,0,0.08)]">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-bfn-line)] px-4 pb-3 pt-[14px]">
            <div className="min-w-0">
              <div className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
                <Clock3 size={11} strokeWidth={1.8} />
                History
              </div>
              <div className="text-[16px] font-medium tracking-[-0.01em] text-[var(--color-bfn-ink)]">
                Recent chats
              </div>
            </div>
            <button
              type="button"
              aria-label="Close history"
              onClick={() => setHistoryOpen(false)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]"
            >
              <X size={13} strokeWidth={1.8} />
            </button>
          </div>

          <div className="border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface-alt)] px-4 py-2 text-[11.5px] text-[var(--color-bfn-ink-3)]">
            Reopen a recent prompt without crowding the main assistant view.
          </div>

          <div className="assistant-scroll flex-1 overflow-y-auto px-2 py-2">
            {historyEntries.length === 0 ? (
              <div className="rounded-[8px] border border-dashed border-[var(--color-bfn-line-2)] bg-[var(--color-bfn-surface-alt)] px-3 py-4 text-[12.5px] leading-[1.5] text-[var(--color-bfn-ink-3)]">
                No recent chats yet.
              </div>
            ) : historyEntries.map((entry) => {
              const active = currentPrompt === entry.prompt && currentQuestion === entry.question && view === "answer";
              return (
                <div key={entry.id} className="mb-1.5 flex items-start gap-2 rounded-[8px]">
                  <button
                    type="button"
                    onClick={() => {
                      void runQuestion({
                        mode: "new",
                        prompt: entry.prompt,
                        question: entry.question,
                      });
                    }}
                    className={`flex min-w-0 flex-1 items-start gap-3 rounded-[8px] px-3 py-3 text-left transition ${
                      active
                        ? "bg-[var(--color-bfn-surface-alt)]"
                        : "hover:bg-[var(--color-bfn-surface-alt)]"
                    }`}
                  >
                    <span className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--color-bfn-surface-alt)] text-[var(--color-bfn-ink-3)]">
                      <Clock3 size={10} strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] leading-[1.45] text-[var(--color-bfn-ink)]">
                        {entry.question}
                      </span>
                      <span suppressHydrationWarning className="mt-1 block text-[10.5px] text-[var(--color-bfn-ink-3)]">
                        {formatRelativeTime(entry.askedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete chat: ${entry.question}`}
                    onClick={() => {
                      deleteHistoryEntry(entry.id);
                    }}
                    className="mt-[6px] grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-[var(--color-bfn-ink-3)] transition hover:bg-[#F6E4E3] hover:text-[#B5302E]"
                  >
                    <Trash2 size={12} strokeWidth={1.8} />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      ) : null}

      {(historyOpen || scopeOpen) ? (
        <button
          type="button"
          aria-label="Close popovers"
          className="absolute inset-0 z-20 cursor-default bg-transparent"
          onClick={closePopovers}
        />
      ) : null}

      {toast ? (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-[8px] bg-[var(--color-bfn-ink)] px-[14px] py-[9px] text-[12.5px] text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
          <Check size={12} strokeWidth={2.4} className="text-[var(--color-bfn-ok)]" />
          <span>{toast}</span>
        </div>
      ) : null}

      <style jsx>{`
        .assistant-live-dot {
          animation: assistant-dot-breathe 2.6s ease-in-out infinite;
        }

        .assistant-magic-dot {
          animation: assistant-magic-pulse 1.4s ease-in-out infinite;
        }

        .assistant-orb-spin {
          animation: assistant-orb-spin 4s linear infinite;
        }

        .assistant-cursor {
          width: 2px;
          height: 0.95em;
          background: var(--color-bfn-magic);
          animation: assistant-cursor-blink 1s step-end infinite;
        }

        .assistant-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(27, 27, 24, 0.18) transparent;
        }

        .assistant-scroll::-webkit-scrollbar {
          width: 8px;
        }

        .assistant-scroll::-webkit-scrollbar-track {
          background: transparent;
        }

        .assistant-scroll::-webkit-scrollbar-thumb {
          background: rgba(27, 27, 24, 0.16);
          border-radius: 999px;
        }

        @keyframes assistant-dot-breathe {
          0%, 100% { box-shadow: 0 0 0 0 rgba(31, 122, 77, 0.45); }
          50% { box-shadow: 0 0 0 4px rgba(31, 122, 77, 0); }
        }

        @keyframes assistant-magic-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(91, 63, 204, 0.5); }
          50% { box-shadow: 0 0 0 5px rgba(91, 63, 204, 0); }
        }

        @keyframes assistant-orb-spin {
          to { transform: rotate(360deg); }
        }

        @keyframes assistant-cursor-blink {
          50% { opacity: 0; }
        }
      `}</style>
    </section>
  );
}
