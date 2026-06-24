import type {
  BrowserExtensionAssistantRequest,
  BrowserExtensionSessionContext,
  IrccConfirmFieldRequest,
  IrccFillEventRequest,
  IrccResolvePageResponse,
  IrccResolvedFieldSuggestion,
} from "@/lib/immigration/browser-extension/types";
import type { ImmigrationWorkspaceAssistantResult } from "@/lib/immigration/assistant/workspace-assistant";
import { isAllowedIrccPageUrl } from "@/lib/immigration/browser-extension/registry";
import type {
  BrowserExtensionRuntimeMessage,
  IrccPageFillResult,
  IrccPageInspectionResult,
} from "./messages";
import { getChromeApi } from "./chrome-api";
import { queryActiveBrowserTab, sendRuntimeMessageToTab } from "./live-tab";
import {
  clearStoredBrowserExtensionSession,
  loadStoredBrowserExtensionSession,
  saveStoredBrowserExtensionSession,
  type StoredBrowserExtensionSession,
} from "./session-store";

const chromeApi = getChromeApi();
let livePageRefreshTimer: number | null = null;

type AssistantSource = {
  title: string;
  href: string | null;
  kind: "html" | "pdf" | "text" | "unsupported";
};

type AssistantConversationMessage = {
  role: "assistant" | "user";
  content: string;
};

type HistoryEntry = {
  id: string;
  prompt: string;
  question: string;
  askedAt: number;
};

type QuickAction = {
  id: string;
  label: string;
  prompt: string;
  question: string;
  summary: string;
};

type ScopeOption = {
  description: string;
  groundingName: string;
  key: string;
  label: string;
  personId: string;
  preview: boolean;
  subtitle: string;
};

type ThinkingTemplate = {
  id: string;
  label: string;
  durationLabel?: string;
};

type ThinkingStep = ThinkingTemplate & {
  status: "done" | "pending" | "running";
};

type ScanPhase = "idle_unarmed" | "scanning" | "review_ready" | "scan_error";

type ReviewRowState =
  | "actionable_ready"
  | "actionable_review"
  | "needs_input"
  | "already_filled";

type ReviewRowModel = {
  actionLabel: string;
  actionDisabled: boolean;
  currentValueLabel: string | null;
  fieldKey: string;
  label: string;
  meta: string;
  reasonLabel: string | null;
  state: ReviewRowState;
  statusLabel: string;
  suggestion: IrccResolvedFieldSuggestion | null;
  valueLabel: string | null;
};

type PanelState = {
  loading: boolean;
  pairingError: string | null;
  actionError: string | null;
  appOriginInput: string;
  pairingInput: string;
  session: StoredBrowserExtensionSession | null;
  context: BrowserExtensionSessionContext | null;
  selectedPersonId: string | null;
  activeTabUrl: string | null;
  activeTabTitle: string | null;
  activePageSupported: boolean;
  inspection: IrccPageInspectionResult | null;
  preview: IrccResolvePageResponse | null;
  liveReadArmed: boolean;
  scanPhase: ScanPhase;
  scanStageLabel: string;
  fillBusy: boolean;
  activeFieldActionKeys: string[];
  fillPanelExpanded: boolean;
  assistantDraft: string;
  assistantPending: boolean;
  assistantError: string | null;
  currentQuestion: string | null;
  currentPrompt: string | null;
  answerParagraphs: string[];
  displayedParagraphs: string[];
  streamingAnswer: boolean;
  sources: AssistantSource[];
  requiresConsultantReview: boolean;
  conversation: AssistantConversationMessage[];
  historyEntries: HistoryEntry[];
  assistantMode: string | null;
  answerStartedAt: number | null;
  answerFinishedAt: number | null;
  expandedCitationIndex: number | null;
  thinkingPhase: "idle" | "orb" | "steps";
  thinkingStageLabel: string;
  thinkingSteps: ThinkingStep[];
  stepsCollapsed: boolean;
  sideSheetOpen: boolean;
  moreSheetOpen: boolean;
  toast: string | null;
};

const state: PanelState = {
  loading: true,
  pairingError: null,
  actionError: null,
  appOriginInput: "",
  pairingInput: "",
  session: null,
  context: null,
  selectedPersonId: null,
  activeTabUrl: null,
  activeTabTitle: null,
  activePageSupported: false,
  inspection: null,
  preview: null,
  liveReadArmed: false,
  scanPhase: "idle_unarmed",
  scanStageLabel: "Read this page to enable live form context",
  fillBusy: false,
  activeFieldActionKeys: [],
  fillPanelExpanded: false,
  assistantDraft: "",
  assistantPending: false,
  assistantError: null,
  currentQuestion: null,
  currentPrompt: null,
  answerParagraphs: [],
  displayedParagraphs: [],
  streamingAnswer: false,
  sources: [],
  requiresConsultantReview: false,
  conversation: [],
  historyEntries: [],
  assistantMode: null,
  answerStartedAt: null,
  answerFinishedAt: null,
  expandedCitationIndex: null,
  thinkingPhase: "idle",
  thinkingStageLabel: "Reading the case",
  thinkingSteps: [],
  stepsCollapsed: false,
  sideSheetOpen: false,
  moreSheetOpen: false,
  toast: null,
};

let assistantRunId = 0;
let scanRunId = 0;
let toastTimeoutId: number | null = null;

const STYLES = `
  :root {
    --bg: #FBFBFA;
    --bg-translucent: rgba(251, 251, 250, 0.72);
    --surface: #FFFFFF;
    --surface-alt: #F6F5F2;
    --surface-hover: #F1F0EC;
    --ink: #1B1B18;
    --ink-2: #46443E;
    --ink-3: #87857C;
    --ink-4: #B6B3A8;
    --line: rgba(27, 27, 24, 0.08);
    --line-2: rgba(27, 27, 24, 0.14);
    --line-3: rgba(27, 27, 24, 0.22);
    --ok: #1F7A4D;
    --ok-soft: #E5F1EA;
    --warn: #B07300;
    --warn-soft: #FBF3DF;
    --danger: #B5302E;
    --danger-soft: rgba(181, 48, 46, 0.08);
    --magic: #5B3FCC;
    --magic-soft: #F0EDFB;
    --magic-2: #7B5BE0;
    --radius: 10px;
    --radius-md: 14px;
    --radius-lg: 18px;
    --safe-top: env(safe-area-inset-top, 0px);
    --safe-bot: env(safe-area-inset-bottom, 0px);
    --spring: cubic-bezier(0.32, 0.72, 0, 1);
    --spring-soft: cubic-bezier(0.34, 1.56, 0.64, 1);
    --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  }

  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; overscroll-behavior-y: none; }
  body {
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    background: var(--bg);
    color: var(--ink);
    font-size: 14px;
    line-height: 1.55;
    letter-spacing: -0.005em;
  }
  button, a, input, textarea, select { font: inherit; }
  button { border: 0; background: none; color: inherit; cursor: pointer; }
  a { text-decoration: none; color: inherit; }
  input:focus, textarea:focus, select:focus { outline: none; }

  .app {
    min-height: 100vh;
    background: var(--bg);
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    background: var(--bg-translucent);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    padding: calc(var(--safe-top) + 10px) 16px 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: border-color 0.2s ease;
    border-bottom: 0.5px solid transparent;
  }
  .topbar.scrolled { border-bottom-color: var(--line); }
  .menu-btn, .icon-btn-top {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: var(--radius);
    color: var(--ink-2);
    transition: transform 0.18s var(--spring), background-color 0.15s ease;
  }
  .menu-btn { margin-left: -6px; }
  .menu-btn:active, .icon-btn-top:active { background: var(--surface-hover); transform: scale(0.92); }
  .menu-btn svg, .icon-btn-top svg { width: 18px; height: 18px; stroke-width: 1.7; }
  .icon-btn-top:disabled { opacity: 0.35; cursor: default; }

  .topbar-title { flex: 1; min-width: 0; }
  .topbar-eyebrow {
    font-size: 11px;
    color: var(--ink-3);
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 1px;
  }
  .magic-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 6px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 3px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }
  .magic-tag svg { width: 9px; height: 9px; }
  .topbar-h {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.012em;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .thread {
    padding: 18px 16px 200px;
  }

  .empty-state {
    min-height: calc(100vh - 220px);
    min-height: calc(100dvh - 220px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 24px 0 40px;
    transition: opacity 0.32s var(--spring), transform 0.32s var(--spring);
  }
  .empty-state.gone {
    opacity: 0;
    transform: translateY(-16px);
    pointer-events: none;
    position: absolute;
  }
  .empty-spark {
    width: 36px;
    height: 36px;
    color: var(--magic);
    margin-bottom: 16px;
    animation: spark-float 4s ease-in-out infinite;
  }
  @keyframes spark-float {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-4px) rotate(8deg); }
  }
  .empty-h {
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin: 0 0 6px;
    line-height: 1.25;
  }
  .empty-sub {
    font-size: 13.5px;
    color: var(--ink-3);
    margin: 0 0 24px;
    max-width: 36ch;
    line-height: 1.55;
  }
  .empty-suggest {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
  }
  .empty-suggest-h {
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 4px;
    text-align: left;
  }
  .sug-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    text-align: left;
    color: var(--ink);
    font-size: 13.5px;
    width: 100%;
    transition: transform 0.18s var(--spring), background-color 0.15s ease;
  }
  .sug-card:active {
    background: var(--surface-alt);
    transform: scale(0.985);
  }
  .sug-card .icon-wrap {
    width: 28px;
    height: 28px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 7px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }
  .sug-card .icon-wrap svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .sug-card .text { min-width: 0; flex: 1; }
  .sug-card .arrow { color: var(--ink-4); font-size: 16px; flex-shrink: 0; }

  .answer-canvas { display: none; }
  .answer-canvas.show { display: block; }

  .q-h {
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.018em;
    margin: 0 0 6px;
    color: var(--ink);
    line-height: 1.3;
    opacity: 0;
    transform: translateY(8px);
    animation: fade-up 0.4s var(--spring) forwards;
  }
  @keyframes fade-up { to { opacity: 1; transform: translateY(0); } }

  .q-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11.5px;
    color: var(--ink-3);
    margin-bottom: 18px;
    flex-wrap: wrap;
    opacity: 0;
    animation: fade-up 0.4s var(--spring) 0.1s forwards;
  }
  .q-meta .sep { color: var(--ink-4); }
  .q-meta strong { color: var(--ink-2); font-weight: 500; }
  .q-meta .conf {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: 999px;
    font-size: 11px;
  }
  .q-meta .conf-bars {
    display: inline-flex;
    gap: 1.5px;
    align-items: end;
    height: 8px;
  }
  .q-meta .conf-bars i {
    width: 2px;
    background: var(--ok);
    border-radius: 0.5px;
  }
  .q-meta .conf-bars i:nth-child(1) { height: 30%; }
  .q-meta .conf-bars i:nth-child(2) { height: 60%; }
  .q-meta .conf-bars i:nth-child(3) { height: 100%; }
  .dot { width: 5px; height: 5px; border-radius: 50%; display: inline-block; }
  .dot-ok { background: var(--ok); }

  .thinking-card {
    background: linear-gradient(135deg, rgba(91,63,204,0.06), rgba(199,125,255,0.04));
    border: 0.5px solid rgba(91,63,204,0.15);
    border-radius: var(--radius-md);
    padding: 14px 16px;
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    gap: 12px;
    animation: dropDown 0.32s var(--spring-soft);
  }
  @keyframes dropDown {
    from { transform: translateY(-8px) scaleY(0.92); opacity: 0; }
    to { transform: translateY(0) scaleY(1); opacity: 1; }
  }
  .thinking-orb {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    position: relative;
  }
  .thinking-orb::before, .thinking-orb::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: radial-gradient(circle at 30% 30%, var(--magic-2), var(--magic));
  }
  .thinking-orb::before {
    animation: orbPulse 1.6s var(--ease-out) infinite;
    filter: blur(6px);
    opacity: 0.6;
  }
  .thinking-orb::after {
    animation: orbBreathe 1.6s var(--ease-out) infinite;
  }
  @keyframes orbPulse {
    0%, 100% { transform: scale(0.8); opacity: 0.4; }
    50% { transform: scale(1.4); opacity: 0.7; }
  }
  @keyframes orbBreathe {
    0%, 100% { transform: scale(0.9); }
    50% { transform: scale(1.05); }
  }
  .thinking-text {
    font-size: 13px;
    color: var(--ink-2);
    flex: 1;
    min-width: 0;
  }
  .thinking-text .label {
    font-weight: 600;
    color: var(--magic);
  }
  .thinking-stage {
    color: var(--ink-3);
    font-size: 12px;
    margin-top: 2px;
  }

  .steps {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    margin-bottom: 18px;
    overflow: hidden;
    animation: dropDown 0.32s var(--spring-soft);
  }
  .steps-h {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 11px 14px;
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 600;
    text-align: left;
    transition: background 0.15s ease;
  }
  .steps-h:active { background: var(--surface-alt); }
  .steps-h .caret {
    margin-left: auto;
    transition: transform 0.2s var(--spring);
    width: 11px;
    height: 11px;
  }
  .steps.collapsed .steps-h .caret { transform: rotate(-90deg); }
  .steps.collapsed .steps-list { display: none; }
  .steps-list {
    border-top: 0.5px solid var(--line);
    padding: 10px 14px 12px;
  }
  .step {
    position: relative;
    padding: 7px 0 7px 20px;
    font-size: 12.5px;
    color: var(--ink-2);
    display: flex;
    align-items: flex-start;
    gap: 10px;
    flex-wrap: wrap;
  }
  .step::before {
    content: "";
    position: absolute;
    left: 0;
    top: 12px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--surface);
    border: 1px solid var(--line-3);
    transition: background 0.2s ease, border-color 0.2s ease;
  }
  .step.done::before {
    background: var(--ok);
    border-color: var(--ok);
  }
  .step.running::before {
    background: var(--magic);
    border-color: var(--magic);
    animation: stepPulse 1.4s ease-in-out infinite;
  }
  @keyframes stepPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.45); }
    50% { box-shadow: 0 0 0 5px rgba(91,63,204,0); }
  }
  .step:not(:last-child)::after {
    content: "";
    position: absolute;
    left: 3.5px;
    top: 19px;
    bottom: -7px;
    width: 1px;
    background: var(--line-2);
  }
  .step-text { color: var(--ink-2); flex: 1; min-width: 0; }
  .step.running .step-text { color: var(--magic); }
  .step-detail {
    font-size: 10.5px;
    color: var(--ink-3);
    background: var(--surface-alt);
    padding: 1px 5px;
    border-radius: 4px;
    margin-left: 4px;
  }
  .step-count {
    font-size: 11px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }

  .answer {
    font-size: 15px;
    line-height: 1.65;
    color: var(--ink);
    margin-bottom: 24px;
  }
  .answer p { margin: 0 0 14px; }
  .answer p:last-child { margin-bottom: 0; }
  .cite {
    display: inline-flex;
    align-items: center;
    height: 18px;
    padding: 0 6px;
    margin: 0 1px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    vertical-align: 1px;
  }

  .ans-h {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-3);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 22px 0 10px;
  }

  .artifact {
    opacity: 0;
    transform: translateY(8px);
    animation: fade-up 0.45s var(--spring) forwards;
    margin-bottom: 14px;
  }
  .artifact.delay-1 { animation-delay: 0.08s; }
  .artifact.delay-2 { animation-delay: 0.14s; }

  .stats {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .stat { padding: 12px 14px; }
  .stat:nth-child(odd) { border-right: 0.5px solid var(--line); }
  .stat:nth-child(1), .stat:nth-child(2) { border-bottom: 0.5px solid var(--line); }
  .stat .lbl {
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .stat .val {
    font-size: 22px;
    font-weight: 600;
    margin-top: 4px;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.015em;
  }
  .stat .delta {
    font-size: 11px;
    margin-top: 2px;
    color: var(--ink-3);
  }

  .rec-list {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .rec-h {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 0.5px solid var(--line);
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 600;
  }
  .rec-h .ct { color: var(--ink-2); }
  .rec {
    display: grid;
    grid-template-columns: 32px 1fr auto;
    gap: 10px;
    padding: 12px 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    transition: background 0.15s ease;
  }
  .rec:last-of-type { border-bottom: none; }
  .rec:active { background: var(--surface-alt); }
  .av {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 11px;
    font-weight: 600;
    background: var(--magic-soft);
    color: var(--magic);
  }
  .rec-info { min-width: 0; }
  .rec-name {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rec-sub {
    font-size: 11.5px;
    color: var(--ink-3);
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rec-reason {
    font-size: 12px;
    color: var(--ink-2);
    margin-top: 4px;
    line-height: 1.4;
  }
  .rec-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 999px;
    font-weight: 600;
    flex-shrink: 0;
    background: var(--surface-alt);
    color: var(--ink-2);
  }
  .rec-tag.ok { background: var(--ok-soft); color: var(--ok); }
  .rec-tag.warn { background: var(--warn-soft); color: var(--warn); }
  .rec-tag.magic { background: var(--magic-soft); color: var(--magic); }

  .followup-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 24px;
  }
  .fa {
    padding: 8px 13px;
    background: var(--surface);
    border: 0.5px dashed var(--line-3);
    border-radius: 999px;
    color: var(--ink-2);
    font-size: 12.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: transform 0.18s var(--spring), background-color 0.15s ease, border-color 0.15s ease;
  }
  .fa:active {
    background: var(--surface-hover);
    transform: scale(0.95);
  }
  .fa svg { width: 12px; height: 12px; stroke-width: 1.8; color: var(--ink-3); }
  .fa.applied {
    background: var(--ok-soft);
    border-color: var(--ok);
    border-style: solid;
    color: var(--ok);
  }

  .status-banner {
    padding: 12px 14px;
    border-radius: var(--radius-md);
    border: 0.5px solid var(--line);
    font-size: 12.5px;
    line-height: 1.55;
    margin-bottom: 14px;
  }
  .status-banner.warn {
    background: var(--warn-soft);
    border-color: rgba(176, 115, 0, 0.18);
    color: var(--warn);
  }
  .status-banner.error {
    background: var(--danger-soft);
    border-color: rgba(181, 48, 46, 0.18);
    color: var(--danger);
  }

  .followup {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 12px 16px calc(14px + var(--safe-bot));
    background: linear-gradient(to top, var(--bg) 50%, rgba(251, 251, 250, 0.85) 80%, rgba(251, 251, 250, 0));
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    z-index: 12;
  }
  .followup-bar {
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 16px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.03), 0 6px 22px rgba(27,27,24,0.06);
    padding: 10px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .followup-bar:focus-within {
    border-color: rgba(91,63,204,0.35);
    box-shadow: 0 0 0 4px rgba(91,63,204,0.10), 0 6px 22px rgba(27,27,24,0.06);
  }
  .followup-bar .spark {
    width: 18px;
    height: 18px;
    color: var(--magic);
    flex-shrink: 0;
  }
  .followup-bar input, .followup-bar textarea {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    font-size: 16px;
    color: var(--ink);
    padding: 4px 0;
    letter-spacing: -0.005em;
    resize: none;
    min-height: 24px;
    max-height: 120px;
  }
  .followup-bar input::placeholder, .followup-bar textarea::placeholder { color: var(--ink-3); }
  .followup-bar .send {
    width: 32px;
    height: 32px;
    background: var(--ink);
    color: #fff;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    transition: opacity 0.18s, transform 0.18s var(--spring), background-color 0.15s ease;
  }
  .followup-bar .send:active { transform: scale(0.9); background: #000; }
  .followup-bar .send:disabled { opacity: 0.3; transform: none; }
  .followup-bar .send svg { width: 14px; height: 14px; stroke-width: 2; }

  .toast {
    position: fixed;
    bottom: calc(96px + var(--safe-bot));
    left: 50%;
    transform: translateX(-50%) translateY(20px);
    background: var(--ink);
    color: #fff;
    padding: 10px 16px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    opacity: 0;
    transition: opacity 0.2s, transform 0.32s var(--spring);
    z-index: 60;
    display: flex;
    align-items: center;
    gap: 8px;
    pointer-events: none;
  }
  .toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  .toast svg { width: 13px; height: 13px; color: #5BD3A0; }

  .scrim {
    position: fixed;
    inset: 0;
    background: rgba(20, 20, 18, 0.4);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.32s var(--spring);
    z-index: 100;
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }
  .scrim.show { opacity: 1; pointer-events: auto; }

  .sheet-side {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: min(320px, 88vw);
    background: var(--bg);
    transform: translateX(-100%);
    transition: transform 0.42s var(--spring);
    z-index: 101;
    display: flex;
    flex-direction: column;
    padding-top: var(--safe-top);
    padding-bottom: var(--safe-bot);
  }
  .sheet-side.show { transform: translateX(0); }
  .sheet-side-head {
    padding: 14px 16px 14px;
    border-bottom: 0.5px solid var(--line);
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ws-logo {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: var(--ink);
    color: #fff;
    display: grid;
    place-items: center;
    font-weight: 600;
    font-size: 13px;
  }
  .ws-name { font-weight: 600; font-size: 14px; }
  .ws-sub { font-size: 11.5px; color: var(--ink-3); }
  .new-thread-btn {
    margin: 12px 12px 6px;
    padding: 9px 12px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
  }
  .new-thread-btn svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .sheet-side-body {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
  }
  .nav-section {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin-bottom: 12px;
  }
  .nav-label {
    padding: 8px 10px 4px;
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .nav-item, .hist-item {
    display: block;
    width: 100%;
    padding: 9px 10px;
    border-radius: var(--radius);
    font-size: 13px;
    color: var(--ink-2);
    line-height: 1.4;
    text-align: left;
    transition: transform 0.18s var(--spring), background-color 0.15s ease;
  }
  .nav-item:active, .hist-item:active { background: var(--surface-hover); transform: scale(0.98); }
  .nav-item.active, .hist-item.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 500;
    box-shadow: 0 0 0 0.5px var(--line-2);
  }
  .hist-time { font-size: 11px; color: var(--ink-3); margin-top: 2px; }
  .hist-sub { font-size: 11px; color: var(--ink-3); margin-top: 4px; }
  .sheet-side-foot {
    border-top: 0.5px solid var(--line);
    padding: 12px 14px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .me {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: #D9D3C2;
    color: #5C4F1A;
    display: grid;
    place-items: center;
    font-size: 11px;
    font-weight: 600;
  }
  .me-name { font-size: 13px; color: var(--ink); font-weight: 500; }
  .me-email { font-size: 11.5px; color: var(--ink-3); }

  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--bg);
    border-top-left-radius: 20px;
    border-top-right-radius: 20px;
    transform: translateY(100%);
    transition: transform 0.42s var(--spring);
    z-index: 101;
    max-height: 80vh;
    max-height: 80dvh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 -8px 32px rgba(0,0,0,0.12);
    padding-bottom: var(--safe-bot);
  }
  .sheet.show { transform: translateY(0); }
  .sheet-handle-wrap {
    padding: 10px 0 4px;
    display: grid;
    place-items: center;
  }
  .sheet-handle {
    width: 36px;
    height: 5px;
    background: var(--ink-4);
    border-radius: 999px;
    opacity: 0.5;
  }
  .sheet-h {
    padding: 6px 18px 14px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.012em;
    border-bottom: 0.5px solid var(--line);
  }
  .sheet-list { padding: 6px 8px 10px; }
  .sheet-action {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 12px;
    border-radius: var(--radius);
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    text-align: left;
    transition: transform 0.18s var(--spring), background-color 0.15s ease;
  }
  .sheet-action:active { background: var(--surface-hover); transform: scale(0.98); }
  .sheet-action svg { width: 16px; height: 16px; stroke-width: 1.6; color: var(--ink-3); flex-shrink: 0; }
  .sheet-action.danger { color: var(--danger); }
  .sheet-action.danger svg { color: var(--danger); }
  .sheet-action:disabled { opacity: 0.4; cursor: default; }

  .pair-wrap {
    padding: 18px 16px 120px;
  }
  .pair-card {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 16px;
    display: grid;
    gap: 14px;
  }
  .pair-card h1 {
    margin: 0;
    font-size: 22px;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .pair-card p {
    margin: 0;
    font-size: 13px;
    color: var(--ink-3);
    line-height: 1.6;
  }
  .pair-label {
    display: grid;
    gap: 6px;
  }
  .pair-label span {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .pair-input, .pair-textarea {
    width: 100%;
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    padding: 11px 12px;
    background: var(--surface);
    color: var(--ink);
  }
  .pair-textarea {
    min-height: 88px;
    resize: vertical;
  }
  .pair-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 11px 14px;
    background: var(--ink);
    color: #fff;
    border-radius: var(--radius);
    font-size: 13px;
    font-weight: 600;
  }
  .pair-button:disabled { opacity: 0.45; cursor: default; }

  body {
    font-feature-settings: 'cv11', 'ss01', 'ss03';
  }

  @keyframes assistant-dot-breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(31,122,77,0.45); }
    50% { box-shadow: 0 0 0 4px rgba(31,122,77,0); }
  }

  @keyframes assistant-magic-pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(91,63,204,0.5); }
    50% { box-shadow: 0 0 0 5px rgba(91,63,204,0); }
  }

  @keyframes assistant-orb-spin {
    to { transform: rotate(360deg); }
  }

  @keyframes assistant-block-fade-up {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes assistant-cursor-blink {
    50% { opacity: 0; }
  }

  .panel {
    width: 100%;
    max-width: 400px;
    background: var(--bg);
    min-height: 100vh;
    min-height: 100dvh;
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    margin: 0 auto;
  }

  .panel-head {
    padding: 14px 18px 12px;
    border-bottom: 0.5px solid var(--line);
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
    background: var(--bg);
    position: relative;
    z-index: 5;
  }

  .panel-head-l {
    min-width: 0;
    flex: 1;
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .panel-back {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: transparent;
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid;
    place-items: center;
    flex-shrink: 0;
    transition: opacity 0.18s, transform 0.2s, width 0.2s, margin 0.2s;
    margin-top: 4px;
  }
  .panel-back svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .panel-back:active { background: var(--surface-hover); color: var(--ink); border-color: var(--line-3); }
  .panel-back.hidden {
    opacity: 0;
    width: 0;
    margin-right: -8px;
    pointer-events: none;
    border-color: transparent;
  }

  .panel-eyebrow {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 4px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .panel-eyebrow svg { width: 11px; height: 11px; stroke-width: 1.8; color: var(--magic); }
  .panel-title {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.014em;
    margin: 0;
    color: var(--ink);
    line-height: 1.25;
  }

  .panel-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }

  .icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: transparent;
    border: 0.5px solid var(--line-2);
    color: var(--ink-3);
    display: grid;
    place-items: center;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .icon-btn svg { width: 13px; height: 13px; stroke-width: 1.8; }
  .icon-btn:active { background: var(--surface-hover); color: var(--ink); border-color: var(--line-3); }

  .grounding {
    padding: 10px 18px;
    background: var(--surface-alt);
    border-bottom: 0.5px solid var(--line);
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    flex-shrink: 0;
  }
  .grounding-icon {
    width: 14px;
    height: 14px;
    color: var(--ok);
    flex-shrink: 0;
    display: grid;
    place-items: center;
  }
  .grounding-icon svg { width: 14px; height: 14px; stroke-width: 1.8; }
  .grounding b { color: var(--ink); font-weight: 500; }
  .grounding .meta {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--ok);
    font-weight: 500;
  }
  .grounding .live-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--ok);
    animation: assistant-dot-breathe 2.6s ease-in-out infinite;
  }
  .grounding .meta.thinking { color: var(--magic); }
  .grounding .meta.thinking .live-dot {
    background: var(--magic);
    animation: assistant-magic-pulse 1.4s ease-in-out infinite;
  }

  .body {
    flex: 1;
    overflow-y: auto;
    padding: 18px 18px 12px;
    -webkit-overflow-scrolling: touch;
  }

  .suggestions-view { display: block; }
  .suggestions-view.hidden { display: none; }
  .answer-view { display: none; }
  .answer-view.show { display: block; }

  .sec-h {
    font-size: 11px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0 0 10px;
  }

  .actions {
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: var(--radius-md);
    overflow: hidden;
    margin-bottom: 22px;
  }

  .action {
    display: grid;
    grid-template-columns: 32px 1fr 14px;
    gap: 12px;
    padding: 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: flex-start;
    background: transparent;
    width: 100%;
    text-align: left;
    color: inherit;
    transition: background 0.12s;
    min-height: 44px;
  }
  .action:last-child { border-bottom: none; }
  .action:active { background: var(--surface-alt); }
  .action:active .action-arrow { color: var(--ink); }
  .action-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--surface-alt);
    color: var(--ink-2);
    display: grid;
    place-items: center;
    flex-shrink: 0;
    margin-top: -1px;
  }
  .action-icon svg { width: 14px; height: 14px; stroke-width: 1.6; }
  .action-text { min-width: 0; }
  .action-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 3px;
    line-height: 1.35;
  }
  .action-desc {
    font-size: 12.5px;
    color: var(--ink-3);
    line-height: 1.5;
    margin: 0;
  }
  .action-arrow {
    color: var(--ink-4);
    align-self: center;
  }
  .action-arrow svg { width: 14px; height: 14px; stroke-width: 1.8; }

  .recents { margin-top: 0; }
  .recent-row {
    display: grid;
    grid-template-columns: 14px 1fr 14px;
    gap: 10px;
    padding: 9px 4px;
    align-items: center;
    background: transparent;
    width: 100%;
    text-align: left;
    border-bottom: 0.5px solid var(--line);
    color: var(--ink-2);
    font-size: 12.5px;
  }
  .recent-row:last-child { border-bottom: none; }
  .recent-row:active { background: var(--surface-alt); }
  .recent-icon { color: var(--ink-3); display: grid; place-items: center; }
  .recent-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .recent-text {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .recent-arrow { color: var(--ink-4); }
  .recent-arrow svg { width: 11px; height: 11px; stroke-width: 1.8; }

  .user-q {
    margin: 0 0 16px;
    padding: 0 0 16px;
    border-bottom: 0.5px solid var(--line);
    animation: assistant-block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  .user-q-eyebrow {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 5px;
  }
  .user-q-text {
    font-size: 16px;
    font-weight: 500;
    color: var(--ink);
    margin: 0;
    line-height: 1.4;
    letter-spacing: -0.008em;
  }

  .reasoning {
    background: var(--magic-soft);
    border: 0.5px solid rgba(91, 63, 204, 0.15);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    margin-bottom: 18px;
    animation: assistant-block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }
  .reasoning-h {
    font-size: 11px;
    color: var(--magic);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .reasoning-h svg { width: 11px; height: 11px; animation: assistant-orb-spin 4s linear infinite; }
  .reasoning-step {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    padding: 3px 0;
    transition: color 0.2s;
  }
  .reasoning-step.pending { opacity: 0.45; }
  .reasoning-step.running { color: var(--ink); font-weight: 500; }
  .reasoning-step.done { color: var(--ink-2); }
  .step-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--surface);
    border: 0.5px solid var(--line-3);
    flex-shrink: 0;
  }
  .reasoning-step.done .step-dot { background: var(--ok); border-color: var(--ok); }
  .reasoning-step.running .step-dot {
    background: var(--magic);
    border-color: var(--magic);
    animation: assistant-magic-pulse 1.4s ease-in-out infinite;
  }
  .step-time {
    margin-left: auto;
    font-size: 10.5px;
    color: var(--ink-4);
    font-variant-numeric: tabular-nums;
  }
  .reasoning.collapsed .reasoning-steps { display: none; }
  .reasoning-toggle {
    background: transparent;
    margin-left: auto;
    color: var(--magic);
    font-size: 10.5px;
    font-weight: 500;
    padding: 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .answer-block { margin-bottom: 16px; }
  .answer-text {
    font-size: 14.5px;
    line-height: 1.65;
    color: var(--ink);
    margin: 0 0 12px;
  }
  .answer-text:last-child { margin-bottom: 0; }
  .answer-cursor {
    display: inline-block;
    width: 2px;
    height: 0.95em;
    background: var(--magic);
    margin-left: 2px;
    vertical-align: -2px;
    animation: assistant-cursor-blink 1s step-end infinite;
  }

  .cite {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 18px;
    min-width: 18px;
    padding: 0 5px;
    background: var(--magic-soft);
    color: var(--magic);
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    margin: 0 1px;
    border: 0.5px solid rgba(91, 63, 204, 0.15);
    vertical-align: 1px;
    line-height: 1;
    transition: background 0.12s, color 0.12s;
  }
  .cite.expanded {
    background: var(--magic);
    color: #fff;
    border-color: var(--magic);
  }

  .cite-source {
    margin: 8px 0;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-left: 2px solid var(--magic);
    border-radius: 0 var(--radius) var(--radius) 0;
    padding: 10px 12px;
    font-size: 12.5px;
    color: var(--ink-2);
    line-height: 1.5;
    animation: assistant-block-fade-up 0.18s ease;
    display: none;
  }
  .cite-source.show { display: block; }
  .cite-source-head {
    font-size: 10.5px;
    color: var(--ink-3);
    letter-spacing: 0.03em;
    text-transform: uppercase;
    font-weight: 500;
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .cite-source-head svg { width: 10px; height: 10px; stroke-width: 1.6; }
  .cite-source-quote { font-style: italic; color: var(--ink); }
  .cite-source-meta { font-size: 11px; color: var(--ink-3); margin-top: 6px; }
  .cite-source-meta a { text-decoration: underline; text-underline-offset: 2px; }

  .answer-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 0.5px solid var(--line);
    animation: assistant-block-fade-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) 0.1s backwards;
  }
  .a-chip {
    height: 26px;
    padding: 0 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ink-2);
    font-weight: 450;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .a-chip svg { width: 10px; height: 10px; stroke-width: 1.8; }
  .a-chip:active {
    background: var(--surface-hover);
    border-color: var(--line-3);
    color: var(--ink);
  }
  .a-chip.applied {
    background: var(--ok-soft);
    color: var(--ok);
    border-color: rgba(31, 122, 77, 0.25);
  }
  .a-chip:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .followups { margin-top: 18px; }
  .followups-h {
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .fu-row {
    display: grid;
    grid-template-columns: 14px 1fr 14px;
    gap: 8px;
    padding: 9px 12px;
    border-radius: 999px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    margin-bottom: 6px;
    align-items: center;
    text-align: left;
    width: 100%;
    color: var(--ink-2);
    font-size: 12.5px;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .fu-row:active {
    background: var(--surface-hover);
    border-color: var(--line-3);
    color: var(--ink);
  }
  .fu-row .fu-icon { color: var(--magic); display: grid; place-items: center; }
  .fu-row .fu-icon svg { width: 11px; height: 11px; stroke-width: 1.8; }
  .fu-row .fu-arrow { color: var(--ink-4); }
  .fu-row .fu-arrow svg { width: 11px; height: 11px; stroke-width: 1.8; }

  .composer {
    border-top: 0.5px solid var(--line);
    background: var(--bg);
    padding: 12px 18px 16px;
    flex-shrink: 0;
    position: relative;
  }
  .scope-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
    position: relative;
  }
  .scope-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    padding: 0 10px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ink-2);
    font-weight: 450;
  }
  .scope-chip:active { background: var(--surface-hover); border-color: var(--line-3); color: var(--ink); }
  .scope-chip svg { width: 10px; height: 10px; stroke-width: 1.8; color: var(--ink-3); }
  .scope-chip .caret { color: var(--ink-4); margin-left: -2px; }

  .scope-pop {
    position: absolute;
    bottom: calc(100% + 4px);
    left: 0;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04);
    min-width: 240px;
    padding: 4px;
    z-index: 30;
    display: none;
    animation: assistant-block-fade-up 0.16s ease;
  }
  .scope-pop.show { display: block; }
  .scope-opt {
    display: grid;
    grid-template-columns: 16px 1fr 14px;
    gap: 9px;
    padding: 8px 10px;
    border-radius: var(--radius);
    background: transparent;
    width: 100%;
    text-align: left;
    align-items: center;
    color: inherit;
  }
  .scope-opt:active { background: var(--surface-hover); }
  .scope-opt-icon { color: var(--ink-3); display: grid; place-items: center; }
  .scope-opt-icon svg { width: 12px; height: 12px; stroke-width: 1.6; }
  .scope-opt-name { font-size: 12.5px; color: var(--ink); font-weight: 500; }
  .scope-opt-sub { font-size: 11px; color: var(--ink-3); margin-top: 1px; }
  .scope-opt-check { color: var(--magic); opacity: 0; }
  .scope-opt.selected .scope-opt-check { opacity: 1; }
  .scope-opt-check svg { width: 12px; height: 12px; stroke-width: 2.2; }

  .input-wrap {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 12px;
    padding: 6px 6px 6px 14px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.02);
    transition: border-color 0.12s, box-shadow 0.12s;
  }
  .input-wrap:focus-within {
    border-color: var(--ink-3);
    box-shadow: 0 0 0 3px rgba(27,27,24,0.05);
  }
  .input-text {
    flex: 1;
    border: none;
    background: transparent;
    resize: none;
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink);
    padding: 6px 0;
    min-height: 24px;
    max-height: 120px;
  }
  .input-text::placeholder { color: var(--ink-4); }
  .input-text:disabled { color: var(--ink-3); }
  .input-send {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--surface-alt);
    color: var(--ink-4);
    display: grid;
    place-items: center;
    cursor: not-allowed;
    flex-shrink: 0;
    transition: background 0.12s, color 0.12s, transform 0.12s;
  }
  .input-send.ready {
    background: var(--ink);
    color: #fff;
    cursor: pointer;
  }
  .input-send.magic {
    background: var(--magic);
    color: #fff;
    cursor: pointer;
  }
  .input-send.thinking {
    background: var(--magic-soft);
    color: var(--magic);
    cursor: not-allowed;
  }
  .input-send:active {
    transform: translateY(-1px);
  }
  .input-send:disabled {
    transform: none;
  }
  .input-send svg {
    width: 13px;
    height: 13px;
    stroke-width: 1.8;
    transform: rotate(-45deg) translateX(-1px);
  }
  .input-send.thinking svg {
    transform: none;
    animation: assistant-orb-spin 1.4s linear infinite;
  }

  .composer-foot {
    margin-top: 8px;
    font-size: 11px;
    color: var(--ink-4);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .composer-foot svg { width: 10px; height: 10px; stroke-width: 1.8; color: var(--magic); }
  .composer-foot kbd {
    font-size: 10px;
    background: var(--surface-alt);
    border: 0.5px solid var(--line);
    border-radius: 3px;
    padding: 1px 5px;
    color: var(--ink-3);
    margin: 0 2px;
  }

  .toast {
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%) translateY(40px);
    background: var(--ink);
    color: #fff;
    padding: 9px 14px;
    border-radius: 8px;
    font-size: 12.5px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    opacity: 0;
    transition: opacity 0.2s, transform 0.2s;
    z-index: 80;
    display: flex;
    align-items: center;
    gap: 8px;
    pointer-events: none;
  }
  .toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  .toast svg { width: 12px; height: 12px; color: var(--ok); stroke-width: 2.4; }

  .history-pop {
    position: absolute;
    top: 56px;
    right: 18px;
    width: 280px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: var(--radius-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04);
    z-index: 30;
    overflow: hidden;
    display: none;
    animation: assistant-block-fade-up 0.16s ease;
  }
  .history-pop.show { display: block; }
  .history-h {
    padding: 10px 14px 8px;
    font-size: 10.5px;
    color: var(--ink-3);
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border-bottom: 0.5px solid var(--line);
  }
  .history-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    padding: 10px 14px;
    border-bottom: 0.5px solid var(--line);
    align-items: center;
    width: 100%;
    text-align: left;
  }
  .history-row:last-child { border-bottom: none; }
  .history-row:active { background: var(--surface-alt); }
  .history-q {
    font-size: 12.5px;
    color: var(--ink);
    line-height: 1.35;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .history-time { font-size: 11px; color: var(--ink-3); }

  .pop-scrim {
    position: fixed;
    inset: 0;
    background: transparent;
    z-index: 25;
    display: none;
  }
  .pop-scrim.show { display: block; }

  :root {
    --ink-5: #C9C7BF;
    --magic-deep: #4A30B0;
    --ring: 0 0 0 3px rgba(91, 63, 204, 0.12);
  }

  .ask-shell {
    min-height: 100vh;
    min-height: 100dvh;
    background: var(--bg);
    display: flex;
    flex-direction: column;
  }

  .ai-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(20px + var(--safe-top)) 22px 0;
    flex-shrink: 0;
  }
  .ai-name {
    font-size: 14px;
    font-weight: 550;
    color: var(--ink);
    letter-spacing: -0.012em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ai-name .meta {
    color: var(--ink-3);
    font-weight: 450;
    margin-left: 6px;
  }
  .ai-close {
    width: 28px;
    height: 28px;
    color: var(--ink-3);
    border-radius: 7px;
    display: grid;
    place-items: center;
    margin-right: -6px;
    flex-shrink: 0;
  }
  .ai-close:active { background: var(--surface-alt); color: var(--ink); }
  .ai-close svg { width: 14px; height: 14px; stroke-width: 1.6; }

  .ai-live {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin: 6px 22px 0;
    font-size: 11px;
    color: var(--ink-3);
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    flex-shrink: 0;
  }
  .ai-live-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--ok);
    animation: pulse 2.4s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(31,122,77,0.18); }
    50% { box-shadow: 0 0 0 4px rgba(31,122,77,0); }
  }

  .fill-panel-lite {
    padding: 24px 22px 24px;
    flex-shrink: 0;
  }
  .fill-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
    cursor: pointer;
    user-select: none;
  }
  .fill-head-text { min-width: 0; line-height: 1.35; }
  .fill-head-title {
    font-family: "Source Serif 4", Georgia, serif;
    font-size: 19px;
    font-weight: 500;
    letter-spacing: -0.018em;
    color: var(--ink);
    margin-bottom: 4px;
  }
  .fill-head-sub {
    font-size: 12px;
    color: var(--ink-3);
  }
  .fill-head-sub b {
    color: var(--ink-2);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .fill-head-sub .sep { color: var(--ink-5); margin: 0 6px; }
  .fill-toggle {
    width: 22px;
    height: 22px;
    color: var(--ink-4);
    border-radius: 5px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    align-self: center;
  }
  .fill-toggle svg {
    width: 11px;
    height: 11px;
    stroke-width: 1.8;
    transition: transform 0.2s;
  }
  .fill-panel-lite.expanded .fill-toggle svg {
    transform: rotate(180deg);
  }
  .btn-fill {
    width: 100%;
    height: 40px;
    padding: 0 16px;
    background: var(--magic);
    color: #fff;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 550;
    transition: background 0.12s, transform 0.16s;
    letter-spacing: -0.008em;
  }
  .btn-fill:active {
    background: var(--magic-deep);
    transform: translateY(-0.5px);
  }
  .btn-fill:disabled {
    background: var(--ink-5);
    cursor: not-allowed;
    transform: none;
  }

  .fill-fields {
    display: none;
    margin-top: 18px;
  }
  .fill-panel-lite.expanded .fill-fields { display: block; }
  .fill-row {
    display: grid;
    grid-template-columns: 5px 1fr;
    gap: 12px;
    padding: 9px 0;
    align-items: center;
    cursor: pointer;
    border-bottom: 0.5px solid var(--line);
    transition: opacity 0.12s;
  }
  .fill-row:last-child { border-bottom: none; }
  .fill-row:active { opacity: 0.55; }
  .fill-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--ok);
  }
  .fill-row.missing .fill-dot { background: var(--ink-5); }
  .fill-row.flagged .fill-dot { background: var(--warn); }
  .fill-row-text {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }
  .fill-row-name {
    font-size: 12.5px;
    color: var(--ink);
    font-weight: 450;
    letter-spacing: -0.005em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fill-row.missing .fill-row-name { color: var(--ink-3); }
  .fill-row-meta {
    font-size: 11px;
    color: var(--ink-4);
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    flex-shrink: 0;
  }

  .scan-panel {
    margin: 18px 0 22px;
    padding: 18px;
    background: var(--surface);
    border: 0.5px solid var(--line);
    border-radius: 18px;
    box-shadow: 0 1px 2px rgba(27,27,24,0.03), 0 10px 28px rgba(27,27,24,0.04);
  }
  .scan-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }
  .scan-head-text {
    min-width: 0;
    flex: 1;
  }
  .scan-title {
    margin: 0 0 4px;
    font-family: "Source Serif 4", Georgia, serif;
    font-size: 19px;
    line-height: 1.15;
    font-weight: 500;
    letter-spacing: -0.018em;
    color: var(--ink);
  }
  .scan-sub {
    font-size: 12px;
    color: var(--ink-3);
    line-height: 1.5;
  }
  .scan-sub b {
    color: var(--ink-2);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .scan-sub .sep {
    color: var(--ink-4);
    margin: 0 6px;
  }
  .scan-copy {
    margin: 0 0 14px;
    font-size: 12.5px;
    line-height: 1.55;
    color: var(--ink-3);
  }
  .scan-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .scan-actions.stack {
    display: block;
  }
  .scan-actions .btn-fill,
  .scan-actions .btn-secondary {
    flex: 1 1 140px;
    width: auto;
  }
  .scan-actions.stack .btn-fill,
  .scan-actions.stack .btn-secondary {
    width: 100%;
  }
  .btn-secondary {
    min-height: 40px;
    padding: 0 14px;
    border-radius: 10px;
    border: 0.5px solid var(--line-2);
    background: var(--surface);
    color: var(--ink-2);
    font-size: 12.5px;
    font-weight: 550;
    letter-spacing: -0.006em;
  }
  .btn-secondary:active {
    background: var(--surface-alt);
  }
  .btn-secondary:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .scan-progress {
    display: grid;
    gap: 8px;
    padding-top: 4px;
  }
  .scan-progress-row {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 12.5px;
    color: var(--ink-3);
  }
  .scan-progress-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--surface-alt);
    border: 1px solid var(--line-2);
    flex-shrink: 0;
  }
  .scan-progress-row.done {
    color: var(--ink-2);
  }
  .scan-progress-row.done .scan-progress-dot {
    background: var(--ok);
    border-color: var(--ok);
  }
  .scan-progress-row.running {
    color: var(--magic);
  }
  .scan-progress-row.running .scan-progress-dot {
    background: var(--magic);
    border-color: var(--magic);
    animation: assistant-magic-pulse 1.3s ease-in-out infinite;
  }
  .scan-empty {
    padding: 14px;
    border-radius: 12px;
    background: var(--surface-alt);
    font-size: 12.5px;
    color: var(--ink-3);
    line-height: 1.55;
  }
  .review-list {
    display: grid;
    gap: 10px;
  }
  .review-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 12px;
    padding: 13px 0;
    border-bottom: 0.5px solid var(--line);
    align-items: flex-start;
  }
  .review-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .review-row-main {
    min-width: 0;
  }
  .review-row-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 7px;
  }
  .review-row-name {
    font-size: 13.5px;
    color: var(--ink);
    font-weight: 550;
    letter-spacing: -0.008em;
  }
  .review-row-meta {
    margin-top: 2px;
    font-size: 11px;
    color: var(--ink-4);
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .review-status {
    display: inline-flex;
    align-items: center;
    min-height: 22px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.01em;
    flex-shrink: 0;
  }
  .review-status.ready {
    background: var(--ok-soft);
    color: var(--ok);
  }
  .review-status.review {
    background: var(--magic-soft);
    color: var(--magic);
  }
  .review-status.needs-input {
    background: var(--surface-alt);
    color: var(--ink-3);
  }
  .review-status.already-filled {
    background: rgba(27,27,24,0.06);
    color: var(--ink-2);
  }
  .review-values {
    display: grid;
    gap: 8px;
  }
  .review-value-block {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--surface-alt);
  }
  .review-value-block.current {
    background: rgba(27,27,24,0.04);
  }
  .review-value-label {
    display: block;
    margin-bottom: 3px;
    font-size: 10.5px;
    color: var(--ink-3);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 600;
  }
  .review-value-text {
    font-size: 12.5px;
    color: var(--ink);
    line-height: 1.5;
    word-break: break-word;
  }
  .review-reason {
    margin-top: 8px;
    font-size: 12px;
    color: var(--ink-3);
    line-height: 1.5;
  }
  .review-row-action {
    min-width: 78px;
    min-height: 34px;
    padding: 0 12px;
    border-radius: 9px;
    background: var(--ink);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: -0.006em;
  }
  .review-row-action:disabled {
    background: var(--ink-5);
    cursor: not-allowed;
  }

  .ai-body-lite {
    flex: 1;
    overflow-y: auto;
    padding: 0 22px 16px;
  }
  .ai-suggest-list {
    display: flex;
    flex-direction: column;
    border-top: 0.5px solid var(--line);
  }
  .ai-suggest-row {
    padding: 14px 0;
    border-bottom: 0.5px solid var(--line);
    text-align: left;
    background: transparent;
    width: 100%;
    font-size: 13px;
    color: var(--ink);
    font-weight: 450;
    line-height: 1.45;
    letter-spacing: -0.005em;
    transition: opacity 0.12s, padding 0.16s;
  }
  .ai-suggest-row:active { opacity: 0.55; padding-left: 4px; }
  .ai-suggest-row:last-child { border-bottom: none; }

  .ai-msg {
    display: flex;
    margin-bottom: 22px;
    flex-direction: column;
  }
  .ai-msg.user { align-items: flex-end; }
  .ai-msg.bot { align-items: flex-start; }
  .ai-msg-bubble {
    padding: 9px 13px;
    border-radius: 13px;
    font-size: 13px;
    line-height: 1.55;
    max-width: 88%;
    letter-spacing: -0.005em;
  }
  .ai-msg.user .ai-msg-bubble {
    background: var(--ink);
    color: #fff;
    border-bottom-right-radius: 4px;
  }
  .ai-msg.bot .ai-msg-bubble {
    background: transparent;
    color: var(--ink-2);
    padding: 0;
    max-width: 100%;
  }
  .ai-msg.bot .ai-msg-bubble p {
    margin: 0 0 12px;
    font-size: 13px;
    line-height: 1.55;
  }
  .ai-msg.bot .ai-msg-bubble p:last-child { margin-bottom: 0; }
  .ai-msg.bot .ai-msg-bubble code {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    color: var(--magic-deep);
  }
  .ai-msg.bot .ai-msg-bubble b {
    font-weight: 550;
    color: var(--ink);
  }

  .ai-fill-block {
    margin-top: 14px;
  }
  .ai-fill-value {
    font-size: 13px;
    color: var(--ink);
    line-height: 1.5;
    padding: 12px 14px;
    background: var(--surface-alt);
    border-radius: 8px;
    margin-bottom: 10px;
    word-break: break-word;
    font-weight: 450;
  }
  .ai-fill-paste {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--magic);
    color: #fff;
    border-radius: 7px;
    padding: 7px 13px;
    font-size: 12px;
    font-weight: 550;
    transition: background 0.12s;
    letter-spacing: -0.005em;
  }
  .ai-fill-paste:active { background: var(--magic-deep); }

  .ai-quick {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 14px;
  }
  .ai-quick-pill {
    padding: 5px 11px;
    background: transparent;
    border: 0.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ink-2);
    font-weight: 500;
    transition: background 0.12s, border-color 0.12s;
    letter-spacing: -0.003em;
  }
  .ai-quick-pill:active {
    background: var(--surface-alt);
    border-color: var(--line-3);
  }

  .ai-thinking {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    color: var(--ink-3);
    font-style: italic;
  }
  .ai-thinking-dots {
    display: inline-flex;
    gap: 3px;
  }
  .ai-thinking-dots span {
    width: 4px;
    height: 4px;
    background: var(--magic);
    border-radius: 50%;
    animation: tp 1.2s infinite ease-in-out;
  }
  .ai-thinking-dots span:nth-child(2) { animation-delay: 0.15s; }
  .ai-thinking-dots span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes tp {
    0%, 80%, 100% { opacity: 0.3; transform: scale(0.85); }
    40% { opacity: 1; transform: scale(1); }
  }

  .ai-composer {
    flex-shrink: 0;
    padding: 14px 22px calc(22px + var(--safe-bot));
  }
  .ai-input-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 11px 11px 16px;
    background: var(--surface);
    border: 0.5px solid var(--line-2);
    border-radius: 14px;
    transition: border-color 0.12s, box-shadow 0.12s;
  }
  .ai-input-wrap:focus-within {
    border-color: var(--magic);
    box-shadow: var(--ring);
  }
  .ai-input {
    flex: 1;
    border: none;
    background: transparent;
    font-size: 13.5px;
    color: var(--ink);
    padding: 2px 0;
  }
  .ai-input::placeholder { color: var(--ink-3); }
  .ai-send-btn {
    width: 28px;
    height: 28px;
    background: var(--ink);
    color: #fff;
    border-radius: 8px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    transition: background 0.12s;
  }
  .ai-send-btn:active { background: #000; }
  .ai-send-btn[disabled] {
    background: var(--ink-5);
    cursor: not-allowed;
  }
  .ai-send-btn svg { width: 13px; height: 13px; stroke-width: 2; }
`;

function buildId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function escapeHtml(value: string | null | undefined) {
  return (value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeOrigin(value: string) {
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

function buildZeroFieldHint(pageUrl: string | null) {
  if (pageUrl?.includes("/browser-extension-test")) {
    return "The test page responded but exposed 0 inputs to the extension. Reload the tab, then try Read this page again. If it still stays at zero, open http://localhost:3000/browser-extension-test or the matching http://*.lvh.me host directly.";
  }

  return "This page loaded, but the extension did not find any native fillable inputs yet. Reload the tab and scan once more.";
}

function parsePairingPayload(value: string, fallbackOrigin: string | null) {
  const trimmed = value.trim();
  if (!trimmed) {
    return { appOrigin: fallbackOrigin, pairingCode: "" };
  }

  try {
    const parsed = JSON.parse(trimmed) as { appOrigin?: unknown; pairingCode?: unknown };
    if (typeof parsed.appOrigin === "string" && typeof parsed.pairingCode === "string") {
      return {
        appOrigin: normalizeOrigin(parsed.appOrigin),
        pairingCode: parsed.pairingCode.trim(),
      };
    }
  } catch {
    // Ignore JSON parsing failures and fall back to compact input.
  }

  if (trimmed.includes("::")) {
    const [originPart, codePart] = trimmed.split("::");
    return {
      appOrigin: normalizeOrigin(originPart ?? ""),
      pairingCode: (codePart ?? "").trim(),
    };
  }

  return {
    appOrigin: fallbackOrigin,
    pairingCode: trimmed,
  };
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

function formatConfidence(confidence: number) {
  return `${Math.round(Math.max(0, Math.min(1, confidence)) * 100)}%`;
}

function getSelectedPersonId() {
  return state.selectedPersonId
    ?? state.context?.defaultPersonId
    ?? state.context?.people[0]?.id
    ?? null;
}

function getSelectedPerson() {
  const personId = getSelectedPersonId();
  return state.context?.people.find((person) => person.id === personId) ?? null;
}

function getSelectedPersonLabel() {
  return getSelectedPerson()?.displayName ?? state.context?.caseSummary.displayName ?? "this case";
}

function getFirstName(value: string | null | undefined) {
  return (value ?? "").trim().split(/\s+/)[0] || "this member";
}

function normalizeSourceKind(value: unknown): AssistantSource["kind"] {
  return value === "html" || value === "pdf" || value === "text" || value === "unsupported"
    ? value
    : "text";
}

function closeAllSheets() {
  state.sideSheetOpen = false;
  state.moreSheetOpen = false;
}

function closePanel() {
  closeAllSheets();
  try {
    window.close();
  } catch {
    showToast("Use Chrome to close the side panel");
  }
}

function showToast(message: string) {
  state.toast = message;
  render();

  if (toastTimeoutId) {
    window.clearTimeout(toastTimeoutId);
  }

  toastTimeoutId = window.setTimeout(() => {
    state.toast = null;
    toastTimeoutId = null;
    render();
  }, 2000);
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

function buildQuickActions(): QuickAction[] {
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

function buildDefaultHistoryEntries() {
  const firstName = getFirstName(getSelectedPerson()?.displayName);
  const now = Date.now();
  return [
    {
      id: buildId("history"),
      question: "What should I do next on my case?",
      prompt: "What should I do next on my case?",
      askedAt: now - 10 * 60 * 1000,
    },
    {
      id: buildId("history"),
      question: `Do you already have ${firstName}'s proof of funds?`,
      prompt: `Do you already have ${firstName}'s proof of funds?`,
      askedAt: now - 20 * 60 * 60 * 1000,
    },
    {
      id: buildId("history"),
      question: `What documents are still missing for ${firstName}?`,
      prompt: `What documents are still missing for ${firstName}?`,
      askedAt: now - 4 * 24 * 60 * 60 * 1000,
    },
  ];
}

function buildHistoryFeed() {
  return state.historyEntries.length > 0 ? state.historyEntries : buildDefaultHistoryEntries();
}

function buildScopeOptions(): ScopeOption[] {
  return (state.context?.people ?? []).map((person) => ({
    key: person.id,
    label: person.displayName,
    subtitle: person.relationshipLabel ?? person.roleKey ?? "Case member",
    groundingName: `${person.displayName}'s case workspace`,
    description: person.displayName,
    preview: false,
    personId: person.id,
  }));
}

function getActiveScopeOption() {
  const options = buildScopeOptions();
  return options.find((option) => option.personId === getSelectedPersonId()) ?? options[0] ?? null;
}

function buildFollowupActions() {
  const firstName = getFirstName(getSelectedPerson()?.displayName);
  switch (state.assistantMode) {
    case "next_step":
      return [
        "Show me the related request",
        "What documents are still missing?",
        "Do I need consultant review for this?",
      ];
    case "document_evidence":
      return [
        `Do you already have ${firstName}'s proof of funds?`,
        "Which documents are still missing?",
        "Open my documents page",
      ];
    case "smart_intake":
      return [
        "What fields are tied to my passport?",
        "Which family member is this request for?",
        "Show me the related form request",
      ];
    default:
      return [
        "What should I do next?",
        "Why are you asking for this?",
        "Book a call with my case team",
      ];
  }
}

function buildThinkingTemplates(question: string): ThinkingTemplate[] {
  const normalized = question.toLowerCase();
  if (normalized.includes("next")) {
    return [
      { id: "case", label: "Loading the case graph", durationLabel: "2s" },
      { id: "blockers", label: "Ranking blocking requests", durationLabel: "4s" },
      { id: "route", label: "Preparing the right next action", durationLabel: "4s" },
    ];
  }
  if (
    normalized.includes("why")
    || normalized.includes("request")
    || normalized.includes("field")
    || normalized.includes("form")
  ) {
    return [
      { id: "stage", label: "Loading stage and request context", durationLabel: "2s" },
      { id: "intake", label: "Checking Smart Intake field mappings", durationLabel: "4s" },
      { id: "draft", label: "Drafting a grounded explanation", durationLabel: "4s" },
    ];
  }
  if (normalized.includes("document") || normalized.includes("passport") || normalized.includes("proof")) {
    return [
      { id: "case", label: "Loading the case graph", durationLabel: "2s" },
      { id: "docs", label: "Searching processed document excerpts", durationLabel: "4s" },
      { id: "answer", label: "Grounding the answer in uploaded evidence", durationLabel: "5s" },
    ];
  }
  return [
    { id: "case", label: "Loading the case graph", durationLabel: "2s" },
    { id: "intake", label: "Checking Smart Intake and request context", durationLabel: "4s" },
    { id: "answer", label: "Drafting a grounded case answer", durationLabel: "5s" },
  ];
}

function getGroundingName() {
  const scope = getActiveScopeOption();
  const base = scope?.groundingName ?? (state.context ? `${state.context.caseSummary.displayName} workspace` : "this case");
  if (state.inspection?.hostAllowed) {
    return `${base} + live form context`;
  }
  return base;
}

function getComposerHint() {
  return state.inspection?.hostAllowed
    ? "Replies cite the case, selected member, and the live page · ↵ to send"
    : "Replies cite the paired case and selected member · ↵ to send";
}

function getTopMetaLabel() {
  return state.context?.caseSummary.pathway
    ?? state.context?.caseSummary.stream
    ?? getSelectedPerson()?.relationshipLabel
    ?? "Case";
}

function extractFormCode(value: string | null | undefined) {
  const text = value ?? "";
  const match = text.match(/\b[A-Z]{2,5}\s*\d{3,5}\b/i);
  return match?.[0]?.replace(/\s+/g, " ").trim() ?? null;
}

function getInspectionFieldForSuggestion(suggestion: IrccResolvedFieldSuggestion) {
  return state.inspection?.fields.find((field) => field.fieldKey === suggestion.fieldKey) ?? null;
}

function extractFieldMetaLabel(input: string | null | undefined, fallbackIndex: number) {
  const match = (input ?? "").match(/\b\d+(?:\.\d+)+\b/);
  if (match?.[0]) {
    return match[0];
  }
  return `${fallbackIndex + 1}`;
}

function stripFieldMetaLabel(label: string) {
  return label
    .replace(/^\s*\d+(?:\.\d+)+\s*[-.)]?\s*/u, "")
    .trim();
}

function findReferencedSuggestion(question: string | null | undefined) {
  const trimmed = question?.trim().toLowerCase();
  if (!trimmed) return null;

  const directFieldRef = trimmed.match(/\b\d+(?:\.\d+)+\b/)?.[0] ?? null;
  const suggestions = getOrderedSuggestions();

  const exactRefMatch = directFieldRef
    ? suggestions.find((suggestion, index) => {
      const inspectionField = getInspectionFieldForSuggestion(suggestion);
      const meta = extractFieldMetaLabel(`${suggestion.label} ${inspectionField?.label ?? ""} ${inspectionField?.section ?? ""}`, index);
      return meta.toLowerCase() === directFieldRef;
    }) ?? null
    : null;

  if (exactRefMatch) {
    return exactRefMatch;
  }

  return suggestions.find((suggestion) => {
    const inspectionField = getInspectionFieldForSuggestion(suggestion);
    const haystack = [
      suggestion.label,
      suggestion.fieldKey,
      suggestion.normalizedLabel,
      inspectionField?.section ?? "",
      ...suggestion.evidence.map((entry) => entry.label),
    ].join(" ").toLowerCase();

    return trimmed.includes(suggestion.label.toLowerCase())
      || trimmed.includes(suggestion.fieldKey.toLowerCase())
      || haystack.includes(trimmed);
  }) ?? null;
}

function getActivePageLabel() {
  const code = extractFormCode(state.preview?.pageSignature)
    ?? extractFormCode(state.inspection?.pageSignature)
    ?? extractFormCode(state.activeTabTitle)
    ?? extractFormCode(state.inspection?.pageTitle);
  if (code) {
    return code;
  }

  const title = state.inspection?.pageTitle?.trim() || state.activeTabTitle?.trim() || "";
  if (title.length > 0 && title.length <= 44) {
    return title;
  }

  return state.activePageSupported ? "Live page" : "Unsupported page";
}

function isActionableSuggestion(suggestion: IrccResolvedFieldSuggestion | null | undefined): suggestion is IrccResolvedFieldSuggestion {
  if (!suggestion) {
    return false;
  }

  if (suggestion.status !== "fill_ready" && suggestion.status !== "suggest_only") {
    return false;
  }

  if (suggestion.value == null) {
    return false;
  }

  if (typeof suggestion.value === "string") {
    return suggestion.value.trim().length > 0;
  }

  return true;
}

function formatFieldValueLabel(value: string | boolean | null | undefined) {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  return null;
}

function buildReviewRows(): ReviewRowModel[] {
  if (!state.inspection) {
    return [];
  }

  return state.inspection.fields.map((field, index) => {
    const suggestion = state.preview?.suggestions[field.fieldKey] ?? null;
    const metaLabel = extractFieldMetaLabel(`${field.label} ${field.section ?? ""}`, index);
    const meta = field.section ? `${field.section} · ${metaLabel}` : metaLabel;
    const actionable = isActionableSuggestion(suggestion);
    const fieldActionBusy = state.activeFieldActionKeys.includes(field.fieldKey);

    let rowState: ReviewRowState = "needs_input";
    if (!field.isBlank) {
      rowState = "already_filled";
    } else if (actionable && suggestion.status === "fill_ready") {
      rowState = "actionable_ready";
    } else if (actionable && suggestion.status === "suggest_only") {
      rowState = "actionable_review";
    }

    const valueLabel = suggestion?.displayValue?.trim() || formatFieldValueLabel(suggestion?.value);
    const currentValueLabel = field.isBlank ? null : formatFieldValueLabel(field.currentValue);
    const reasonLabel = rowState === "already_filled"
      ? "This field already has a value on the page."
      : suggestion?.reason?.trim()
        || (rowState === "needs_input"
          ? "No safe case value is ready for this field yet."
          : rowState === "actionable_review"
            ? "This suggestion is fillable, but it still needs your review."
            : "This suggestion is ready to fill.");

    const actionDisabled = (
      rowState === "needs_input"
      || rowState === "already_filled"
      || state.scanPhase === "scanning"
      || state.fillBusy
    );

    return {
      actionLabel: fieldActionBusy ? "Accepting..." : rowState === "actionable_ready" || rowState === "actionable_review"
        ? "Accept"
        : rowState === "already_filled"
          ? "Filled"
          : "Need input",
      actionDisabled,
      currentValueLabel,
      fieldKey: field.fieldKey,
      label: stripFieldMetaLabel(field.label) || field.label,
      meta,
      reasonLabel,
      state: rowState,
      statusLabel: rowState === "actionable_ready"
        ? "Ready"
        : rowState === "actionable_review"
          ? "Review"
          : rowState === "already_filled"
            ? "Already filled"
            : "Needs input",
      suggestion,
      valueLabel,
    };
  });
}

function buildReviewSummary(rows: readonly ReviewRowModel[]) {
  return {
    detectedCount: rows.length,
    readyCount: rows.filter((row) => row.state === "actionable_ready").length,
    reviewCount: rows.filter((row) => row.state === "actionable_review").length,
    needsInputCount: rows.filter((row) => row.state === "needs_input").length,
    alreadyFilledCount: rows.filter((row) => row.state === "already_filled").length,
  };
}

function getActionableReviewSuggestions() {
  return buildReviewRows()
    .filter((row) => (row.state === "actionable_ready" || row.state === "actionable_review") && row.suggestion)
    .map((row) => row.suggestion!);
}

function getLiveContextLabel() {
  if (!state.liveReadArmed) {
    return state.activePageSupported ? `${getActivePageLabel()} · ready to scan` : "Open a supported page";
  }

  if (!state.activePageSupported || !state.inspection?.hostAllowed) {
    return "Unsupported page";
  }

  const pageLabel = getActivePageLabel();
  if (state.scanPhase === "scanning") {
    return `${pageLabel} · scanning`;
  }

  if (state.scanPhase === "scan_error") {
    return `${pageLabel} · scan failed`;
  }

  if (state.inspection.fields.length === 0) {
    return `${pageLabel} · no fields detected`;
  }

  return `${pageLabel} · ${state.inspection.fields.length} field${state.inspection.fields.length === 1 ? "" : "s"} detected`;
}

function buildEmptySuggestions() {
  const firstName = getFirstName(getSelectedPerson()?.displayName);
  if (state.liveReadArmed && state.scanPhase === "review_ready" && (state.inspection?.fields.length ?? 0) > 0) {
    return [
      `What does this page still need from ${firstName}?`,
      "Which fields are flagged for review?",
      `Do we have ${firstName === "this" ? "the" : `${firstName.toLowerCase()}'s`} 10-year address history?`.replace("this's", "the"),
      "Draft a request to the client",
    ];
  }

  return [
    `What should I do next for ${firstName}?`,
    `Which documents are still missing for ${firstName}?`,
    `What do we already know about ${firstName}'s passport?`,
    "Draft a request to the client",
  ];
}

function formatSummaryCount(label: string, count: number) {
  return `<b>${count}</b> ${label}`;
}

function buildFillPanelModel() {
  const suggestions = getOrderedSuggestions();
  const referenced = findReferencedSuggestion(state.currentQuestion);
  const referencedSection = referenced ? getInspectionFieldForSuggestion(referenced)?.section ?? null : null;
  const scopeSuggestions = referencedSection
    ? suggestions.filter((suggestion) => getInspectionFieldForSuggestion(suggestion)?.section === referencedSection)
    : suggestions;

  const fillReadyCount = scopeSuggestions.filter((suggestion) => suggestion.status === "fill_ready").length;
  const needInputCount = scopeSuggestions.filter((suggestion) => suggestion.status === "unresolved").length;
  const flaggedCount = scopeSuggestions.filter((suggestion) => suggestion.status === "suggest_only").length;

  return {
    title: referencedSection ? "Fill this section" : "Fill this page",
    subtitle: referencedSection
      ? `${escapeHtml(referencedSection)}${needInputCount > 0 ? ` <span class="sep">·</span> ${formatSummaryCount("need input", needInputCount)}` : flaggedCount > 0 ? ` <span class="sep">·</span> ${formatSummaryCount("flagged", flaggedCount)}` : ""}`
      : `${formatSummaryCount("ready", state.preview?.fillReadyCount ?? 0)}<span class="sep">·</span>${formatSummaryCount("need input", state.preview?.unresolvedCount ?? 0)}<span class="sep">·</span>${formatSummaryCount("flagged", state.preview?.suggestOnlyCount ?? 0)}`,
    buttonLabel: `Fill ${Math.max(fillReadyCount, 0)} field${fillReadyCount === 1 ? "" : "s"}`,
    buttonCount: fillReadyCount,
    sectionSuggestions: scopeSuggestions,
  };
}

function getDisplayedFieldRows() {
  return getOrderedSuggestions().map((suggestion, index) => {
    const inspectionField = getInspectionFieldForSuggestion(suggestion);
    const meta = extractFieldMetaLabel(`${suggestion.label} ${inspectionField?.label ?? ""} ${inspectionField?.section ?? ""}`, index);
    return {
      suggestion,
      meta,
      label: stripFieldMetaLabel(suggestion.label) || suggestion.label,
      variant: suggestion.status === "suggest_only" ? "flagged" : suggestion.status === "unresolved" ? "missing" : "ready",
    };
  });
}

function buildConversationHtml() {
  const messages = state.conversation;
  if (messages.length === 0) {
    return `
      <div class="ai-suggest-list">
        ${buildEmptySuggestions().map((question) => `
          <button class="ai-suggest-row" data-q="${escapeHtml(question)}">${escapeHtml(question)}</button>
        `).join("")}
      </div>
    `;
  }

  const lastAssistantIndex = [...messages].map((entry, index) => ({ entry, index }))
    .reverse()
    .find((item) => item.entry.role === "assistant")?.index ?? -1;
  const referencedSuggestion = findReferencedSuggestion(state.currentQuestion);

  return messages.map((message, index) => {
    if (message.role === "user") {
      return `
        <div class="ai-msg user">
          <div class="ai-msg-bubble">${escapeHtml(message.content)}</div>
        </div>
      `;
    }

    const isLatestAssistant = index === lastAssistantIndex;
    const paragraphs = isLatestAssistant && state.answerParagraphs.length > 0
      ? (state.streamingAnswer ? state.displayedParagraphs : state.answerParagraphs)
      : splitAnswerIntoParagraphs(message.content);

    return `
      <div class="ai-msg bot">
        <div class="ai-msg-bubble">
          ${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          ${isLatestAssistant && isActionableSuggestion(referencedSuggestion) && referencedSuggestion.displayValue ? `
            <div class="ai-fill-block">
              <div class="ai-fill-value">${escapeHtml(referencedSuggestion.displayValue)}</div>
              <button class="ai-fill-paste" data-paste-field="${escapeHtml(referencedSuggestion.fieldKey)}">Accept into form</button>
            </div>
          ` : ""}
        </div>
        ${isLatestAssistant && !state.assistantPending ? `
          <div class="ai-quick">
            ${buildFollowupActions().slice(0, 3).map((entry) => `
              <button class="ai-quick-pill" data-followup="${escapeHtml(entry)}">${escapeHtml(entry)}</button>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }).join("") + (state.assistantPending ? `
    <div class="ai-msg bot">
      <div class="ai-msg-bubble">
        <div class="ai-thinking">
          <span class="ai-thinking-dots"><span></span><span></span><span></span></span>
          ${escapeHtml(`${state.thinkingStageLabel}...`)}
        </div>
      </div>
    </div>
  ` : "");
}

function getCurrentPageCopy() {
  if (!state.activePageSupported) {
    return "Open a supported page, like the local Express Entry test form or an IRCC page, before starting live form reading.";
  }

  if (!state.liveReadArmed) {
    return "Live form reading is off until you press Read this page. Chat can still answer from the paired case below.";
  }

  if (state.scanPhase === "scanning") {
    return `${state.scanStageLabel}...`;
  }

  if (!state.inspection?.hostAllowed) {
    return "The active tab is not on a page this extension can read right now.";
  }

  if (state.inspection.fields.length === 0) {
    return "Scan finished, but no native fillable fields were detected on this page.";
  }

  return `${state.inspection.pageTitle?.trim() || "Page"} · ${state.inspection.fields.length} detected field${state.inspection.fields.length === 1 ? "" : "s"}`;
}

function getTopbarTitle() {
  if (state.currentQuestion) {
    return state.currentQuestion;
  }
  if (state.context) {
    return `Ask about ${getSelectedPersonLabel()}`;
  }
  return "Pair extension";
}

function getPairingWorkspaceName() {
  return state.context?.caseSummary.displayName ?? "Immigration workspace";
}

function getSheetFooterLabel() {
  if (!state.session) {
    return "Not paired";
  }
  return state.session.sessionExpiresAt
    ? `Session until ${new Date(state.session.sessionExpiresAt).toLocaleDateString("en-CA")}`
    : "Paired session";
}

function getPreviewStatusLabel(suggestion: IrccResolvedFieldSuggestion) {
  const inspectionField = state.inspection?.fields.find((field) => field.fieldKey === suggestion.fieldKey);
  if (suggestion.status === "fill_ready") {
    return inspectionField?.isBlank === false ? "Filled" : "Fill ready";
  }
  if (suggestion.status === "suggest_only") {
    return "Review";
  }
  return "Unresolved";
}

function getPreviewTagClass(suggestion: IrccResolvedFieldSuggestion) {
  if (suggestion.status === "fill_ready") {
    return "rec-tag ok";
  }
  if (suggestion.status === "suggest_only") {
    return "rec-tag magic";
  }
  return "rec-tag warn";
}

function buildSourceList() {
  const syntheticTitle = getSelectedPerson()
    ? `${getSelectedPerson()!.displayName}'s case workspace`
    : state.context
      ? `${state.context.caseSummary.displayName} workspace`
      : "Case workspace";
  const syntheticSource: AssistantSource = {
    title: syntheticTitle,
    href: null,
    kind: "text",
  };

  const sources = state.sources.slice();
  if (!sources.find((source) => source.title === syntheticTitle)) {
    sources.unshift(syntheticSource);
  }
  return sources;
}

async function fetchApiJson<T>(args: {
  appOrigin: string;
  path: string;
  method?: "GET" | "POST";
  sessionToken?: string | null;
  body?: unknown;
}): Promise<T> {
  const requestUrl = `${args.appOrigin}${args.path}`;
  let response: Response;

  try {
    response = await fetch(requestUrl, {
      method: args.method ?? "GET",
      headers: {
        ...(args.sessionToken ? { authorization: `Bearer ${args.sessionToken}` } : {}),
        ...(args.body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: args.body === undefined ? undefined : JSON.stringify(args.body),
    });
  } catch (error) {
    const isLocalOrigin = /^http:\/\/(localhost|127\.0\.0\.1|(?:[\w-]+\.)*lvh\.me)(?::\d+)?$/i.test(args.appOrigin);
    const hint = isLocalOrigin
      ? "Make sure the paired CoArray app is running and that its browser-extension routes allow Chrome's local-network preflight."
      : "Make sure the paired CoArray app origin is reachable and allows browser-extension requests.";
    const reason = error instanceof Error && error.message.trim().length > 0
      ? error.message.trim()
      : "Network request blocked before the server could respond.";
    throw new Error(`Failed to reach ${requestUrl}. ${hint} (${reason})`);
  }

  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }

  return payload;
}

async function queryActiveTab() {
  return queryActiveBrowserTab(chromeApi);
}

async function sendMessageToActiveTab<T>(message: BrowserExtensionRuntimeMessage): Promise<T | null> {
  const activeTab = await queryActiveTab();
  return sendRuntimeMessageToTab<T>({
    chromeApi,
    tab: activeTab,
    message,
  });
}

async function refreshActiveTabSurface() {
  const activeTab = await queryActiveTab();
  state.activeTabUrl = typeof activeTab?.url === "string" ? activeTab.url : null;
  state.activeTabTitle = typeof activeTab?.title === "string" ? activeTab.title : null;
  state.activePageSupported = Boolean(state.activeTabUrl && isAllowedIrccPageUrl(state.activeTabUrl));
  return activeTab;
}

function resetLiveReadState() {
  scanRunId += 1;
  state.liveReadArmed = false;
  state.scanPhase = "idle_unarmed";
  state.scanStageLabel = "Read this page to enable live form context";
  state.inspection = null;
  state.preview = null;
  state.fillBusy = false;
  state.activeFieldActionKeys = [];
}

async function refreshInspection(activeTab?: Awaited<ReturnType<typeof queryActiveTab>>) {
  const resolvedActiveTab = activeTab ?? await refreshActiveTabSurface();
  if (!state.activePageSupported) {
    state.inspection = null;
    state.preview = null;
    if (state.actionError?.includes("Live form detection is not attached")) {
      state.actionError = null;
    }
    return;
  }

  const inspection = await (async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = await sendRuntimeMessageToTab<IrccPageInspectionResult>({
        chromeApi,
        tab: resolvedActiveTab,
        message: { type: "ircc.inspect-page" },
      });

      if (!result?.hostAllowed || (result.fields.length ?? 0) > 0 || attempt === 2) {
        return result;
      }

      await sleep(220 * (attempt + 1));
    }

    return null;
  })();

  state.inspection = inspection;

  if (!inspection && state.activeTabUrl && isAllowedIrccPageUrl(state.activeTabUrl)) {
    state.actionError = "Live form detection is not attached to this tab yet. Reload the page once if counts stay at zero.";
    state.preview = null;
    return;
  }

  if (inspection?.hostAllowed && inspection.fields.length === 0) {
    state.actionError = buildZeroFieldHint(state.activeTabUrl);
  }

  if (state.actionError?.includes("Live form detection is not attached")) {
    state.actionError = null;
  }
}

function scheduleLivePageRefresh(forcePreview = true) {
  if (!state.session || !state.context) {
    return;
  }

  if (livePageRefreshTimer != null) {
    window.clearTimeout(livePageRefreshTimer);
  }

  livePageRefreshTimer = window.setTimeout(() => {
    livePageRefreshTimer = null;
    void (async () => {
      try {
        if (!state.liveReadArmed) {
          await refreshActiveTabSurface();
          render();
          return;
        }

        await runPageScan({
          forceRefresh: forcePreview,
        });
        render();
      } catch (error) {
        state.actionError = error instanceof Error ? error.message : "Failed to refresh the current page preview.";
        render();
      }
    })();
  }, 160);
}

async function runPageScan(args?: {
  arm?: boolean;
  forceRefresh?: boolean;
  showToastMessage?: string | null;
}) {
  if (!state.session || !state.context) {
    return;
  }

  const runId = scanRunId + 1;
  scanRunId = runId;

  if (args?.arm) {
    state.liveReadArmed = true;
  }

  state.actionError = null;
  state.scanPhase = "scanning";
  state.scanStageLabel = "Reading page fields";
  render();

  try {
    const activeTab = await refreshActiveTabSurface();
    if (!state.activePageSupported) {
      state.inspection = null;
      state.preview = null;
      state.scanPhase = "scan_error";
      state.scanStageLabel = "Open a supported page";
      state.actionError = "Open the local Express Entry test form or another supported page before scanning.";
      return;
    }

    await refreshInspection(activeTab);
    if (runId !== scanRunId) {
      return;
    }

    if (!state.inspection?.hostAllowed) {
      state.preview = null;
      state.scanPhase = "scan_error";
      state.scanStageLabel = "Unable to read this page";
      state.actionError = state.actionError ?? "The active tab did not expose a readable form surface.";
      return;
    }

    if (!state.inspection) {
      state.preview = null;
      state.scanPhase = "scan_error";
      state.scanStageLabel = "Unable to read this page";
      state.actionError = state.actionError ?? "Live form detection is not attached to this tab yet.";
      return;
    }

    state.scanStageLabel = "Matching case data";
    render();

    await refreshPreview(args?.forceRefresh ?? true);
    if (runId !== scanRunId) {
      return;
    }

    state.scanStageLabel = "Preparing suggestions";
    render();

    state.scanPhase = "review_ready";
    state.scanStageLabel = state.inspection.fields.length === 0
      ? "No fillable fields detected"
      : "Suggestions ready";
    state.actionError = state.inspection.fields.length === 0
      ? buildZeroFieldHint(state.activeTabUrl)
      : null;
    closeAllSheets();
    if (args?.showToastMessage) {
      showToast(args.showToastMessage);
    }
  } catch (error) {
    if (runId !== scanRunId) {
      return;
    }
    state.preview = null;
    state.scanPhase = "scan_error";
    state.scanStageLabel = "Scan failed";
    state.actionError = error instanceof Error ? error.message : "Failed to scan the current page.";
  } finally {
    if (runId === scanRunId) {
      render();
    }
  }
}

function getOrderedSuggestions() {
  if (!state.preview) {
    return [] as IrccResolvedFieldSuggestion[];
  }

  return state.preview.orderedFieldKeys
    .map((fieldKey) => state.preview?.suggestions[fieldKey] ?? null)
    .filter((entry): entry is IrccResolvedFieldSuggestion => Boolean(entry));
}

async function refreshPreview(forceRefresh = false) {
  if (!state.session || !state.context) {
    state.preview = null;
    return;
  }

  const personId = getSelectedPersonId();
  if (!personId || !state.inspection?.hostAllowed || state.inspection.fields.length === 0) {
    state.preview = null;
    return;
  }

  state.preview = await fetchApiJson<IrccResolvePageResponse>({
    appOrigin: state.session.appOrigin,
    path: "/api/immigration/browser-extension/resolve-page",
    method: "POST",
    sessionToken: state.session.sessionToken,
    body: {
      personId,
      page: state.inspection,
      forceRefresh,
    },
  });
}

async function refreshSessionContext() {
  if (!state.session) {
    state.context = null;
    state.selectedPersonId = null;
    return;
  }

  const previousSelectedPersonId = state.selectedPersonId;
  state.context = await fetchApiJson<BrowserExtensionSessionContext>({
    appOrigin: state.session.appOrigin,
    path: "/api/immigration/browser-extension/context",
    sessionToken: state.session.sessionToken,
  });

  const selectionStillValid = state.context.people.some((person) => person.id === previousSelectedPersonId);
  state.selectedPersonId = selectionStillValid
    ? previousSelectedPersonId
    : state.context.defaultPersonId ?? state.context.people[0]?.id ?? null;
}

function resetAssistantView() {
  assistantRunId += 1;
  state.assistantDraft = "";
  state.assistantPending = false;
  state.assistantError = null;
  state.currentQuestion = null;
  state.currentPrompt = null;
  state.answerParagraphs = [];
  state.displayedParagraphs = [];
  state.streamingAnswer = false;
  state.sources = [];
  state.requiresConsultantReview = false;
  state.conversation = [];
  state.assistantMode = null;
  state.answerStartedAt = null;
  state.answerFinishedAt = null;
  state.expandedCitationIndex = null;
  state.thinkingPhase = "idle";
  state.thinkingStageLabel = "Reading the case";
  state.thinkingSteps = [];
  state.stepsCollapsed = false;
}

async function disconnectSession() {
  state.session = null;
  state.context = null;
  state.selectedPersonId = null;
  state.historyEntries = [];
  resetLiveReadState();
  resetAssistantView();
  closeAllSheets();
  await clearStoredBrowserExtensionSession();
  render();
}

async function bootstrapConnectedState() {
  if (!state.session) {
    return;
  }

  try {
    await refreshSessionContext();
    resetLiveReadState();
    await refreshActiveTabSurface();
    state.actionError = null;
  } catch (error) {
    state.actionError = error instanceof Error ? error.message : "Failed to load browser extension session.";
    if (/session/i.test(state.actionError)) {
      await disconnectSession();
      return;
    }
  }
}

function buildPairClientMetadata() {
  if (typeof navigator === "undefined") {
    return null;
  }

  const navigatorWithUserAgentData = navigator as Navigator & {
    userAgentData?: {
      platform?: string;
    };
  };
  const platform = (
    navigatorWithUserAgentData.userAgentData?.platform
    ?? navigator.platform
    ?? ""
  ).trim();

  const platformLabel = /mac/i.test(platform)
    ? "Mac"
    : /win/i.test(platform)
      ? "Windows"
      : /iphone|ipad|ios/i.test(platform)
        ? "iOS"
        : /android/i.test(platform)
          ? "Android"
          : /linux/i.test(platform)
            ? "Linux"
            : null;

  return {
    browserLabel: platformLabel ? `Chrome on ${platformLabel}` : "Chrome",
    clientLabel: null,
  };
}

async function pairExtension() {
  const parsed = parsePairingPayload(state.pairingInput, normalizeOrigin(state.appOriginInput));
  if (!parsed.appOrigin || !parsed.pairingCode) {
    state.pairingError = "Enter a valid CoArray server origin and pairing code.";
    render();
    return;
  }

  state.loading = true;
  state.pairingError = null;
  render();

  try {
    const result = await fetchApiJson<{
      sessionToken: string;
      sessionExpiresAt: string;
      context: BrowserExtensionSessionContext;
    }>({
      appOrigin: parsed.appOrigin,
      path: "/api/immigration/browser-extension/pair/complete",
      method: "POST",
      body: {
        pairingCode: parsed.pairingCode,
        clientMetadata: buildPairClientMetadata(),
      },
    });

    state.session = {
      appOrigin: parsed.appOrigin,
      sessionToken: result.sessionToken,
      sessionExpiresAt: result.sessionExpiresAt,
    };
    await saveStoredBrowserExtensionSession(state.session);
    state.context = result.context;
    state.selectedPersonId = result.context.defaultPersonId;
    state.appOriginInput = parsed.appOrigin;
    state.pairingInput = "";
    resetLiveReadState();
    resetAssistantView();
    await refreshActiveTabSurface();
  } catch (error) {
    state.pairingError = error instanceof Error ? error.message : "Failed to pair the browser extension.";
  } finally {
    state.loading = false;
    render();
  }
}

function buildConfirmations(fillResult: IrccPageFillResult, sourceSuggestions?: readonly IrccResolvedFieldSuggestion[]): IrccConfirmFieldRequest["confirmations"] {
  if (!state.preview || !state.inspection) {
    return [];
  }

  const suggestionMap = new Map(
    (sourceSuggestions ?? getOrderedSuggestions()).map((suggestion) => [suggestion.fieldKey, suggestion] as const),
  );

  return fillResult.results
    .filter((entry) => entry.status === "filled")
    .map((entry) => suggestionMap.get(entry.fieldKey) ?? null)
    .filter((suggestion): suggestion is IrccResolvedFieldSuggestion => (
      isActionableSuggestion(suggestion)
      && Boolean(suggestion.sourceCanonicalPath)
    ))
    .map((suggestion) => ({
      fieldKey: suggestion.fieldKey,
      label: suggestion.label,
      fieldKind: suggestion.kind,
      normalizedLabel: suggestion.normalizedLabel,
      nearbyTextHash: suggestion.nearbyTextHash,
      optionSignature: suggestion.optionSignature,
      canonicalPath: suggestion.sourceCanonicalPath!,
      acceptedValue: suggestion.value,
      confidence: suggestion.confidence,
      modification: "accepted" as const,
      evidence: suggestion.evidence,
    }));
}

async function fillSuggestions(args: {
  suggestions: readonly IrccResolvedFieldSuggestion[];
  successMessage: string;
  busyFieldKeys?: readonly string[];
}) {
  if (!state.preview || !state.inspection?.hostAllowed || state.inspection.fields.length === 0) {
    state.actionError = "Read a supported page first so the extension can review and fill detected fields.";
    render();
    return;
  }

  const suggestions = args.suggestions.filter(isActionableSuggestion);
  if (suggestions.length === 0) {
    state.actionError = "No accepted suggestions are available for this page yet.";
    render();
    return;
  }

  state.fillBusy = true;
  state.activeFieldActionKeys = Array.from(new Set(args.busyFieldKeys ?? (suggestions.length === 1 ? suggestions.map((suggestion) => suggestion.fieldKey) : [])));
  state.actionError = null;
  render();

  try {
    const fillResult = await sendMessageToActiveTab<IrccPageFillResult>({
      type: "ircc.fill-page",
      suggestions,
    });

    if (!fillResult?.supported) {
      throw new Error("The current tab does not expose a supported form surface.");
    }

    if (state.session) {
      const personId = getSelectedPersonId();
      const confirmations = buildConfirmations(fillResult, suggestions);
      if (personId && confirmations.length > 0) {
        await fetchApiJson({
          appOrigin: state.session.appOrigin,
          path: "/api/immigration/browser-extension/confirm-fields",
          method: "POST",
          sessionToken: state.session.sessionToken,
          body: {
            personId,
            pageUrl: fillResult.pageUrl,
            pageSignature: fillResult.pageSignature ?? state.preview.pageSignature,
            pageTitle: state.inspection.pageTitle,
            pageContentHash: state.inspection.pageContentHash,
            confirmations,
          } satisfies IrccConfirmFieldRequest,
        });
      }

      const request: IrccFillEventRequest = {
        personId,
        pageUrl: fillResult.pageUrl,
        pageSignature: fillResult.pageSignature ?? state.preview.pageSignature,
        eventType: fillResult.failedCount > 0 ? "fill_failed" : "filled",
        attemptedCount: fillResult.attemptedCount,
        filledCount: fillResult.filledCount,
        skippedCount: fillResult.skippedCount,
        failedCount: fillResult.failedCount,
        details: {
          results: fillResult.results,
        },
      };

      await fetchApiJson({
        appOrigin: state.session.appOrigin,
        path: "/api/immigration/browser-extension/fill-events",
        method: "POST",
        sessionToken: state.session.sessionToken,
        body: request,
      });
    }

    await runPageScan({
      forceRefresh: true,
    });
    closeAllSheets();
    showToast(args.successMessage);
  } catch (error) {
    state.actionError = error instanceof Error ? error.message : "Failed to fill the current page.";
  } finally {
    state.fillBusy = false;
    state.activeFieldActionKeys = [];
    render();
  }
}

async function fillBlankFields() {
  await fillSuggestions({
    suggestions: getActionableReviewSuggestions(),
    successMessage: "Accepted all actionable suggestions on this page",
  });
}

async function fillSpecificField(fieldKey: string) {
  const suggestion = getActionableReviewSuggestions().find((entry) => entry.fieldKey === fieldKey) ?? null;
  if (!suggestion) {
    showToast("That field is not ready to accept right now");
    return;
  }

  await fillSuggestions({
    suggestions: [suggestion],
    successMessage: `Accepted ${stripFieldMetaLabel(suggestion.label) || suggestion.label}`,
    busyFieldKeys: [fieldKey],
  });
}

function buildAssistantPageContext(): BrowserExtensionAssistantRequest["page"] | null {
  if (
    !state.liveReadArmed
    || state.scanPhase !== "review_ready"
    || !state.inspection?.hostAllowed
    || !state.preview
  ) {
    return null;
  }

  return {
    pageUrl: state.inspection.pageUrl,
    pageTitle: state.inspection.pageTitle,
    pageSignature: state.preview?.pageSignature ?? state.inspection.pageSignature,
    pageContentHash: state.preview?.pageContentHash ?? state.inspection.pageContentHash,
    hostAllowed: state.inspection.hostAllowed,
    detectedFieldCount: state.inspection.fields.length,
    fillReadyCount: state.preview?.fillReadyCount ?? null,
    suggestOnlyCount: state.preview?.suggestOnlyCount ?? null,
    unresolvedCount: state.preview?.unresolvedCount ?? null,
  };
}

async function animateThinking(runId: number, templates: ThinkingTemplate[]) {
  state.thinkingPhase = "orb";
  state.thinkingStageLabel = "Reading the paired case";
  state.thinkingSteps = [];
  state.stepsCollapsed = false;
  render();

  const stages = [
    "Reading the paired case",
    "Checking the selected member",
    "Grounding in live page context",
  ];

  for (const stage of stages) {
    if (runId !== assistantRunId) {
      return;
    }
    state.thinkingStageLabel = stage;
    render();
    await sleep(350);
  }

  if (runId !== assistantRunId) {
    return;
  }

  state.thinkingPhase = "steps";
  state.thinkingSteps = templates.map((template) => ({
    ...template,
    status: "pending" as const,
  }));
  render();

  for (let index = 0; index < templates.length; index += 1) {
    if (runId !== assistantRunId) {
      return;
    }

    state.thinkingSteps = state.thinkingSteps.map((step, stepIndex) => {
      if (stepIndex < index) return { ...step, status: "done" };
      if (stepIndex === index) return { ...step, status: "running" };
      return { ...step, status: "pending" };
    });
    render();
    await sleep(340);

    if (runId !== assistantRunId) {
      return;
    }

    state.thinkingSteps = state.thinkingSteps.map((step, stepIndex) => (
      stepIndex === index ? { ...step, status: "done" } : step
    ));
    render();
  }
}

async function streamAnswer(runId: number, paragraphs: string[]) {
  state.streamingAnswer = true;
  state.displayedParagraphs = paragraphs.map(() => "");
  render();

  for (let paragraphIndex = 0; paragraphIndex < paragraphs.length; paragraphIndex += 1) {
    const words = paragraphs[paragraphIndex]?.split(/\s+/).filter(Boolean) ?? [];
    let current = "";

    for (let wordIndex = 0; wordIndex < words.length; wordIndex += 1) {
      if (runId !== assistantRunId) {
        return;
      }

      current = current.length > 0 ? `${current} ${words[wordIndex]}` : words[wordIndex] ?? "";
      state.displayedParagraphs = state.displayedParagraphs.map((paragraph, index) => (
        index === paragraphIndex ? current : paragraph
      ));
      render();
      await sleep(28 + Math.random() * 40);
    }

    await sleep(110);
  }

  if (runId !== assistantRunId) {
    return;
  }

  state.streamingAnswer = false;
  state.displayedParagraphs = paragraphs.slice();
  render();
}

async function refreshCurrentPagePreview() {
  await runPageScan({
    arm: !state.liveReadArmed,
    forceRefresh: true,
    showToastMessage: state.liveReadArmed ? "Page rescanned" : null,
  });
}

async function runQuestion(args: {
  mode: "followup" | "new";
  prompt: string;
  question: string;
}) {
  const session = state.session;
  const personId = getSelectedPersonId();
  const trimmedPrompt = args.prompt.trim();
  const trimmedQuestion = args.question.trim();

  if (!session || !state.context || !personId || !trimmedPrompt || state.assistantPending) {
    return;
  }

  const runId = assistantRunId + 1;
  assistantRunId = runId;

  closeAllSheets();
  state.assistantPending = true;
  state.assistantError = null;
  state.currentQuestion = trimmedQuestion;
  state.currentPrompt = trimmedPrompt;
  state.answerParagraphs = [];
  state.displayedParagraphs = [];
  state.streamingAnswer = false;
  state.sources = [];
  state.requiresConsultantReview = false;
  state.assistantMode = null;
  state.answerStartedAt = Date.now();
  state.answerFinishedAt = null;
  state.expandedCitationIndex = null;

  const baseConversation = args.mode === "followup" ? state.conversation : [];
  const nextConversation = [...baseConversation, { role: "user" as const, content: trimmedPrompt }];
  state.conversation = nextConversation;

  state.historyEntries = [
    {
      id: buildId("history"),
      prompt: trimmedPrompt,
      question: trimmedQuestion,
      askedAt: Date.now(),
    },
    ...state.historyEntries.filter((entry) => entry.prompt !== trimmedPrompt).slice(0, 7),
  ];

  const thinkingTemplates = buildThinkingTemplates(trimmedPrompt);
  const thinkingPromise = animateThinking(runId, thinkingTemplates);
  render();

  try {
    const result = await fetchApiJson<ImmigrationWorkspaceAssistantResult>({
      appOrigin: session.appOrigin,
      path: "/api/immigration/browser-extension/assistant",
      method: "POST",
      sessionToken: session.sessionToken,
      body: {
        personId,
        page: buildAssistantPageContext(),
        messages: nextConversation,
      } satisfies BrowserExtensionAssistantRequest,
    });

    await thinkingPromise;
    if (runId !== assistantRunId) {
      return;
    }

    const paragraphs = splitAnswerIntoParagraphs(result.answer?.trim() || "I could not produce a grounded answer from this case yet.");
    state.answerParagraphs = paragraphs;
    state.displayedParagraphs = paragraphs.map(() => "");
    state.sources = (result.sourcesUsed ?? [])
      .filter((source) => typeof source?.title === "string" && source.title.trim().length > 0)
      .slice(0, 4)
      .map((source) => ({
        title: source.title.trim(),
        href: typeof source.href === "string" && source.href.trim().length > 0 ? source.href.trim() : null,
        kind: normalizeSourceKind(source.kind),
      }));
    state.requiresConsultantReview = Boolean(result.requiresConsultantReview);
    state.assistantMode = typeof result.mode === "string" ? result.mode : null;
    state.answerFinishedAt = Date.now();
    state.conversation = [...nextConversation, { role: "assistant", content: result.answer }];
    render();
    await streamAnswer(runId, paragraphs);
  } catch (error) {
    if (runId !== assistantRunId) {
      return;
    }
    state.assistantError = error instanceof Error ? error.message : "Failed to run portal assistant.";
    state.answerParagraphs = [];
    state.displayedParagraphs = [];
    state.streamingAnswer = false;
    state.sources = [];
    state.requiresConsultantReview = false;
    state.assistantMode = null;
  } finally {
    if (runId === assistantRunId) {
      state.assistantPending = false;
      render();
    }
  }
}

async function copyCurrentAnswer() {
  const answer = state.answerParagraphs.join("\n\n").trim();
  if (!answer) return;

  try {
    await navigator.clipboard.writeText(answer);
    closeAllSheets();
    showToast("Answer copied");
  } catch {
    showToast("Unable to copy answer");
  }
}

async function switchSelectedPerson(personId: string) {
  if (!state.context || state.selectedPersonId === personId) {
    closeAllSheets();
    render();
    return;
  }

  state.selectedPersonId = personId;
  resetAssistantView();
  state.loading = true;
  render();

  try {
    if (state.liveReadArmed) {
      await runPageScan({
        forceRefresh: true,
      });
    } else {
      state.preview = null;
      state.inspection = null;
      await refreshActiveTabSurface();
      state.scanPhase = "idle_unarmed";
      state.scanStageLabel = "Read this page to enable live form context";
    }
    state.actionError = null;
    closeAllSheets();
  } catch (error) {
    state.actionError = error instanceof Error ? error.message : "Failed to refresh page suggestions.";
  } finally {
    state.loading = false;
    render();
  }
}

function formatQuestionAnswerHtml() {
  const sources = buildSourceList();
  const citationMap = buildParagraphCitationMap(state.answerParagraphs.length, sources.length);

  return state.answerParagraphs.map((paragraph, paragraphIndex) => {
    const citations = citationMap[paragraphIndex] ?? [];
    const citationHtml = citations.map((sourceIndex) => (
      `<span class="cite">${sourceIndex + 1}</span>`
    )).join("");

    return `<p>${escapeHtml(paragraph)}${citationHtml}</p>`;
  }).join("");
}

function renderStatsArtifact() {
  if (!state.preview) {
    return "";
  }

  return `
    <div class="artifact">
      <div class="ans-h">Current page</div>
      <div class="stats">
        <div class="stat">
          <div class="lbl">Detected</div>
          <div class="val">${state.inspection?.fields.length ?? 0}</div>
          <div class="delta">${escapeHtml(state.inspection?.pageTitle?.trim() || "Page")}</div>
        </div>
        <div class="stat">
          <div class="lbl">Fill ready</div>
          <div class="val">${state.preview.fillReadyCount}</div>
          <div class="delta">Ready to autofill</div>
        </div>
        <div class="stat">
          <div class="lbl">Review</div>
          <div class="val">${state.preview.suggestOnlyCount}</div>
          <div class="delta">Needs confirmation</div>
        </div>
        <div class="stat">
          <div class="lbl">Unresolved</div>
          <div class="val">${state.preview.unresolvedCount}</div>
          <div class="delta">No safe value yet</div>
        </div>
      </div>
    </div>
  `;
}

function renderSourcesArtifact() {
  const sources = buildSourceList();
  if (sources.length === 0) {
    return "";
  }

  return `
    <div class="artifact delay-1">
      <div class="ans-h">Grounding</div>
      <div class="rec-list">
        <div class="rec-h">
          <span>Sources</span>
          <span class="ct">${sources.length}</span>
        </div>
        ${sources.map((source) => `
          <${source.href ? "a" : "div"} class="rec" ${source.href ? `href="${escapeHtml(source.href)}" target="_blank" rel="noreferrer"` : ""}>
            <div class="av">${escapeHtml(source.kind === "pdf" ? "PDF" : source.kind === "html" ? "WEB" : "SRC")}</div>
            <div class="rec-info">
              <div class="rec-name">${escapeHtml(source.title)}</div>
              <div class="rec-sub">${escapeHtml(source.kind === "pdf" ? "Document source" : source.kind === "html" ? "Web source" : "Case workspace source")}</div>
            </div>
            <div class="rec-tag ${source.kind === "pdf" ? "ok" : source.kind === "html" ? "magic" : ""}">${escapeHtml(source.kind === "pdf" ? "PDF" : source.kind === "html" ? "Web" : "Workspace")}</div>
          </${source.href ? "a" : "div"}>
        `).join("")}
      </div>
    </div>
  `;
}

function renderPreviewArtifact() {
  const suggestions = getOrderedSuggestions().slice(0, 4);
  if (suggestions.length === 0) {
    return "";
  }

  return `
    <div class="artifact delay-2">
      <div class="ans-h">Field preview</div>
      <div class="rec-list">
        <div class="rec-h">
          <span>Current page suggestions</span>
          <span class="ct">${suggestions.length}</span>
        </div>
        ${suggestions.map((suggestion) => `
          <div class="rec">
            <div class="av">${escapeHtml(suggestion.label.slice(0, 2).toUpperCase())}</div>
            <div class="rec-info">
              <div class="rec-name">${escapeHtml(suggestion.label)}</div>
              <div class="rec-sub">${escapeHtml(suggestion.displayValue || "No value resolved yet")}</div>
              <div class="rec-reason">${escapeHtml(suggestion.sourceCanonicalPath || suggestion.evidence[0]?.label || `Confidence ${formatConfidence(suggestion.confidence)}`)}</div>
            </div>
            <div class="${getPreviewTagClass(suggestion)}">${escapeHtml(getPreviewStatusLabel(suggestion))}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderAnswerCanvas() {
  const sources = buildSourceList();
  const citationMap = buildParagraphCitationMap(state.answerParagraphs.length, sources.length);
  const activeParagraphIndex = state.streamingAnswer
    ? (() => {
      const nextIndex = state.displayedParagraphs.findIndex((paragraph, index) => paragraph !== (state.answerParagraphs[index] ?? ""));
      return nextIndex === -1 ? Math.max(0, state.answerParagraphs.length - 1) : nextIndex;
    })()
    : -1;

  return `
    <div class="answer-view ${state.currentQuestion ? "show" : ""}" id="answer-view">
      ${state.currentQuestion ? `
        <div class="user-q">
          <div class="user-q-eyebrow">Your question</div>
          <p class="user-q-text">${escapeHtml(state.currentQuestion)}</p>
        </div>
      ` : ""}

      ${renderReasoningBlock()}
      ${state.assistantError ? `<div class="status-banner error">${escapeHtml(state.assistantError)}</div>` : ""}

      ${state.answerParagraphs.length > 0 ? state.answerParagraphs.map((paragraph, paragraphIndex) => {
        const visibleParagraph = state.displayedParagraphs[paragraphIndex] ?? "";
        const showCursor = state.streamingAnswer && paragraphIndex === activeParagraphIndex;
        const citationIndices = citationMap[paragraphIndex] ?? [];
        if (!visibleParagraph && !showCursor) return "";

        return `
          <div class="answer-block">
            <p class="answer-text">
              ${escapeHtml(visibleParagraph)}
              ${citationIndices.map((citationIndex) => `
                <button class="cite ${state.expandedCitationIndex === citationIndex ? "expanded" : ""}" data-cite-index="${citationIndex}">
                  ${citationIndex + 1}
                </button>
              `).join("")}
              ${showCursor ? '<span class="answer-cursor"></span>' : ""}
            </p>
            ${citationIndices.map((citationIndex) => {
              const source = sources[citationIndex];
              if (!source || state.expandedCitationIndex !== citationIndex) return "";
              return `
                <div class="cite-source show">
                  <div class="cite-source-head">
                    ${renderSourceIcon(source.kind)}
                    ${escapeHtml(source.title)}
                  </div>
                  <div class="cite-source-quote">${escapeHtml(buildSourceSummary(source))}</div>
                  <div class="cite-source-meta">
                    ${escapeHtml(buildSourceMeta(source))}
                    ${source.href ? ` · <a href="${escapeHtml(source.href)}" target="_blank" rel="noreferrer">Open source</a>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `;
      }).join("") : ""}

      ${!state.assistantPending && !state.assistantError && state.answerParagraphs.length > 0 ? `
        ${state.requiresConsultantReview ? `
          <div class="status-banner warn">Consultant review is still required before eligibility, legal advice, or filing signoff is final.</div>
        ` : ""}

        <div class="answer-actions">
          <button class="a-chip" data-answer-action="refresh">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5"/></svg>
            Refresh preview
          </button>
          <button class="a-chip ${state.fillBusy ? "applied" : ""}" data-answer-action="fill" ${state.preview?.fillReadyCount ? "" : "disabled"}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>
            ${state.fillBusy ? "Filling…" : "Fill blank fields"}
          </button>
          <button class="a-chip" data-answer-action="copy">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
            Copy
          </button>
        </div>

        <div class="followups">
          <div class="followups-h">Suggested follow-ups</div>
          ${buildFollowupActions().map((entry) => `
            <button class="fu-row" data-followup="${escapeHtml(entry)}">
              <span class="fu-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
              </span>
              <span>${escapeHtml(entry)}</span>
              <span class="fu-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
              </span>
            </button>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

function renderReasoningBlock() {
  if (!state.currentQuestion) {
    return "";
  }

  const steps = state.thinkingPhase === "orb"
    ? [{ id: "stage", label: state.thinkingStageLabel, durationLabel: "", status: "running" as const }]
    : state.thinkingSteps;

  if (steps.length === 0) {
    return "";
  }

  return `
    <div class="reasoning ${state.stepsCollapsed ? "collapsed" : ""}">
      <div class="reasoning-h">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
        Reasoning
        <button class="reasoning-toggle" id="steps-toggle">${state.stepsCollapsed ? "Show" : "Hide"}</button>
      </div>
      <div class="reasoning-steps">
        ${steps.map((step) => `
          <div class="reasoning-step ${step.status}">
            <span class="step-dot"></span>
            <span>${escapeHtml(step.label)}</span>
            <span class="step-time">${escapeHtml(step.durationLabel ?? "")}</span>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderSourceIcon(kind: AssistantSource["kind"]) {
  switch (kind) {
    case "pdf":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>`;
    case "html":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>`;
  }
}

function buildSourceSummary(source: AssistantSource) {
  if (source.href == null && source.kind === "text") {
    return "Matter status, stages, requests, Smart Intake mappings, appointments, uploaded documents, activity, and selected member context from the paired case.";
  }
  if (source.kind === "pdf") {
    return "Document context used to support this answer.";
  }
  if (source.kind === "html") {
    return "Website context used to support this answer.";
  }
  return "Supporting workspace context used to support this answer.";
}

function buildSourceMeta(source: AssistantSource) {
  if (source.kind === "pdf") {
    return "PDF";
  }
  if (source.kind === "html") {
    return "Website";
  }
  return source.href ? "Workspace source" : "Case workspace";
}

function renderEmptyState() {
  const historyFeed = buildHistoryFeed().slice(0, 3);
  const quickActions = buildQuickActions();
  return `
    <div class="suggestions-view ${state.currentQuestion ? "hidden" : ""}" id="suggestions">
      <div class="sec-h">Suggested actions</div>
      <div class="actions">
        ${quickActions.map((action) => `
          <button class="action" data-action-id="${escapeHtml(action.id)}">
            <span class="action-icon">${renderQuickActionIcon(action.id)}</span>
            <span class="action-text">
              <div class="action-name">${escapeHtml(action.label)}</div>
              <p class="action-desc">${escapeHtml(action.summary)}</p>
            </span>
            <span class="action-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
            </span>
          </button>
        `).join("")}
      </div>

      <div class="recents">
        <div class="sec-h">Recent</div>
        ${historyFeed.map((entry) => `
          <button class="recent-row" data-history-prompt="${escapeHtml(entry.prompt)}" data-history-question="${escapeHtml(entry.question)}">
            <span class="recent-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            </span>
            <span class="recent-text">${escapeHtml(entry.question)}</span>
            <span class="recent-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18l6-6-6-6"/></svg>
            </span>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function renderQuickActionIcon(actionId: string) {
  switch (actionId) {
    case "next-step":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 17l6-6 4 4 8-8M14 7h7v7"/></svg>`;
    case "why-this-request":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>`;
    case "document-read":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/></svg>`;
  }
}

function renderHistoryPopover() {
  const historyFeed = buildHistoryFeed().slice(0, 6);
  return `
    <div class="history-pop ${state.sideSheetOpen ? "show" : ""}" id="history-pop">
      <div class="history-h">Recent</div>
      ${historyFeed.map((entry) => `
        <button class="history-row" data-history-prompt="${escapeHtml(entry.prompt)}" data-history-question="${escapeHtml(entry.question)}">
          <span class="history-q">${escapeHtml(entry.question)}</span>
          <span class="history-time">${escapeHtml(formatRelativeTime(entry.askedAt))}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function renderScopePopover() {
  const activeScope = getActiveScopeOption();
  const options = buildScopeOptions();
  return `
    <div class="scope-pop ${state.moreSheetOpen ? "show" : ""}" id="scope-pop">
      ${options.map((option) => `
        <button class="scope-opt ${activeScope?.personId === option.personId ? "selected" : ""}" data-person-id="${escapeHtml(option.personId)}">
          <span class="scope-opt-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          </span>
          <span>
            <div class="scope-opt-name">${escapeHtml(option.label)}</div>
            <div class="scope-opt-sub">${escapeHtml(option.subtitle)}${option.personId === state.context?.defaultPersonId ? " · default" : ""}</div>
          </span>
          <span class="scope-opt-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l5 5L20 7"/></svg>
          </span>
        </button>
      `).join("")}
    </div>
  `;
}

function renderScanProgress() {
  const stages = [
    "Reading page fields",
    "Matching case data",
    "Preparing suggestions",
  ];
  const activeIndex = Math.max(0, stages.indexOf(state.scanStageLabel));

  return `
    <div class="scan-progress">
      ${stages.map((stage, index) => {
        const variant = index < activeIndex ? "done" : index === activeIndex ? "running" : "pending";
        return `
          <div class="scan-progress-row ${variant}">
            <span class="scan-progress-dot"></span>
            <span>${escapeHtml(stage)}</span>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderScanPanel() {
  const rows = buildReviewRows();
  const summary = buildReviewSummary(rows);
  const actionableCount = rows.filter((row) => row.state === "actionable_ready" || row.state === "actionable_review").length;

  if (!state.liveReadArmed) {
    return `
      <div class="scan-panel">
        <div class="scan-head">
          <div class="scan-head-text">
            <h2 class="scan-title">Read this page</h2>
            <div class="scan-sub">${escapeHtml(state.activePageSupported ? getActivePageLabel() : "Waiting for a supported page")}</div>
          </div>
        </div>
        <p class="scan-copy">${escapeHtml(getCurrentPageCopy())}</p>
        <div class="scan-actions stack">
          <button class="btn-fill" id="read-page-btn" ${state.activePageSupported ? "" : "disabled"}>
            Read this page
          </button>
        </div>
      </div>
    `;
  }

  if (state.scanPhase === "scanning") {
    return `
      <div class="scan-panel">
        <div class="scan-head">
          <div class="scan-head-text">
            <h2 class="scan-title">Scanning this page</h2>
            <div class="scan-sub">${escapeHtml(getActivePageLabel())}</div>
          </div>
        </div>
        <p class="scan-copy">${escapeHtml(getCurrentPageCopy())}</p>
        <div class="scan-actions stack">
          <button class="btn-fill" disabled>Scanning...</button>
        </div>
        ${renderScanProgress()}
      </div>
    `;
  }

  if (state.scanPhase === "scan_error") {
    return `
      <div class="scan-panel">
        <div class="scan-head">
          <div class="scan-head-text">
            <h2 class="scan-title">${escapeHtml(state.activePageSupported ? "Couldn't read this page" : "Unsupported page")}</h2>
            <div class="scan-sub">${escapeHtml(state.activePageSupported ? getActivePageLabel() : "Open the test page or another supported form")}</div>
          </div>
        </div>
        <p class="scan-copy">${escapeHtml(state.actionError || getCurrentPageCopy())}</p>
        <div class="scan-actions stack">
          <button class="btn-fill" id="read-page-btn" ${state.activePageSupported ? "" : "disabled"}>
            ${escapeHtml(state.activePageSupported ? "Try again" : "Read this page")}
          </button>
        </div>
      </div>
    `;
  }

  if (rows.length === 0) {
    return `
      <div class="scan-panel">
        <div class="scan-head">
          <div class="scan-head-text">
            <h2 class="scan-title">Scan complete</h2>
            <div class="scan-sub"><b>0</b> detected</div>
          </div>
        </div>
        <p class="scan-copy">${escapeHtml(getCurrentPageCopy())}</p>
        <div class="scan-actions">
          <button class="btn-secondary" id="rescan-page-btn">Rescan page</button>
        </div>
        <div class="scan-empty">This scan finished successfully, but no native text inputs, selects, textareas, radios, or checkboxes were detected on the current page.</div>
      </div>
    `;
  }

  return `
    <div class="scan-panel">
      <div class="scan-head">
        <div class="scan-head-text">
          <h2 class="scan-title">Review detected fields</h2>
          <div class="scan-sub">
            <b>${summary.detectedCount}</b> detected
            <span class="sep">·</span>
            <b>${summary.readyCount}</b> ready
            <span class="sep">·</span>
            <b>${summary.reviewCount}</b> review
            <span class="sep">·</span>
            <b>${summary.needsInputCount}</b> need input
            <span class="sep">·</span>
            <b>${summary.alreadyFilledCount}</b> already filled
          </div>
        </div>
      </div>
      <p class="scan-copy">Accept suggestions one by one, or apply every actionable ready and review row at once.</p>
      <div class="scan-actions">
        <button class="btn-secondary" id="rescan-page-btn" ${state.fillBusy ? "disabled" : ""}>Rescan page</button>
        <button class="btn-fill" id="accept-all-btn" ${actionableCount > 0 && !state.fillBusy ? "" : "disabled"}>
          ${state.fillBusy ? "Applying..." : `Accept all (${actionableCount})`}
        </button>
      </div>
      <div class="review-list">
        ${rows.map((row) => {
          const statusClass = row.state === "actionable_ready"
            ? "ready"
            : row.state === "actionable_review"
              ? "review"
              : row.state === "already_filled"
                ? "already-filled"
                : "needs-input";
          return `
            <div class="review-row ${statusClass}">
              <div class="review-row-main">
                <div class="review-row-head">
                  <div>
                    <div class="review-row-name">${escapeHtml(row.label)}</div>
                    <div class="review-row-meta">${escapeHtml(row.meta)}</div>
                  </div>
                  <span class="review-status ${statusClass}">${escapeHtml(row.statusLabel)}</span>
                </div>
                <div class="review-values">
                  ${row.valueLabel ? `
                    <div class="review-value-block">
                      <span class="review-value-label">Suggested</span>
                      <div class="review-value-text">${escapeHtml(row.valueLabel)}</div>
                    </div>
                  ` : ""}
                  ${row.currentValueLabel ? `
                    <div class="review-value-block current">
                      <span class="review-value-label">Current page value</span>
                      <div class="review-value-text">${escapeHtml(row.currentValueLabel)}</div>
                    </div>
                  ` : ""}
                </div>
                ${row.reasonLabel ? `<div class="review-reason">${escapeHtml(row.reasonLabel)}</div>` : ""}
              </div>
              <button class="review-row-action" data-accept-field="${escapeHtml(row.fieldKey)}" ${row.actionDisabled ? "disabled" : ""}>
                ${escapeHtml(row.actionLabel)}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function renderConnectedShell() {
  const liveLabel = getLiveContextLabel();
  const canSend = state.assistantDraft.trim().length > 0 && !state.assistantPending;
  const showInlineActionError = Boolean(state.actionError && !(state.liveReadArmed && state.scanPhase === "scan_error"));

  return `
    <div class="ask-shell">
      <div class="ai-top">
        <div class="ai-name">${escapeHtml(getSelectedPersonLabel())}<span class="meta">· ${escapeHtml(getTopMetaLabel())}</span></div>
        <button class="ai-close" id="close-btn" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <div class="ai-live">
        <span class="ai-live-dot"></span>${escapeHtml(liveLabel)}
      </div>

      <div class="ai-body-lite">
        ${state.pairingError ? `<div class="status-banner error">${escapeHtml(state.pairingError)}</div>` : ""}
        ${showInlineActionError ? `<div class="status-banner warn">${escapeHtml(state.actionError || "")}</div>` : ""}
        ${renderScanPanel()}
        ${buildConversationHtml()}
      </div>

      <div class="ai-composer">
        <div class="ai-input-wrap">
          <input class="ai-input" id="q-input" value="${escapeHtml(state.assistantDraft)}" placeholder="${escapeHtml(state.conversation.length > 0 ? "Ask a follow-up..." : "Ask anything...")}" ${state.assistantPending ? "disabled" : ""} />
          <button class="ai-send-btn" id="q-send" ${canSend ? "" : "disabled"} aria-label="Send">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <div class="toast ${state.toast ? "show" : ""}" id="toast">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5L20 7"/></svg>
        <span>${escapeHtml(state.toast || "")}</span>
      </div>
    </div>
  `;
}

function renderPairingShell() {
  return `
    <div class="app">
      <div class="topbar" id="topbar">
        <button class="menu-btn" disabled aria-label="History">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
        <div class="topbar-title">
          <div class="topbar-eyebrow">
            <span class="magic-tag">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"/></svg>
              Ask
            </span>
          </div>
          <div class="topbar-h">Pair extension</div>
        </div>
        <button class="icon-btn-top" disabled aria-label="More actions">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg>
        </button>
      </div>

      <div class="pair-wrap">
        ${state.pairingError ? `<div class="status-banner error">${escapeHtml(state.pairingError)}</div>` : ""}
        ${state.actionError ? `<div class="status-banner warn">${escapeHtml(state.actionError)}</div>` : ""}
        <div class="pair-card">
          <div>
            <h1>Connect the IRCC side panel</h1>
            <p>Start pairing from the immigration workspace portal, then paste the pairing code here. The assistant and autofill preview stay scoped to that case and the member you choose.</p>
          </div>
          <label class="pair-label">
            <span>CoArray server origin</span>
            <input id="app-origin" class="pair-input" type="url" value="${escapeHtml(state.appOriginInput)}" placeholder="https://app.example.com" />
          </label>
          <label class="pair-label">
            <span>Pairing code or origin::code</span>
            <textarea id="pairing-input" class="pair-textarea" rows="3" placeholder="AB12CD34 or https://app.example.com::AB12CD34">${escapeHtml(state.pairingInput)}</textarea>
          </label>
          <button id="pair-extension" class="pair-button" ${state.loading ? "disabled" : ""}>
            ${state.loading ? "Pairing..." : "Pair extension"}
          </button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById("root");
  if (!root) {
    return;
  }

  root.innerHTML = `
    <style>${STYLES}</style>
    ${state.session && state.context ? renderConnectedShell() : renderPairingShell()}
  `;

  attachEventListeners(root);
  syncTopbarScrollState();
}

function syncTopbarScrollState() {
  const topbar = document.getElementById("topbar");
  if (!topbar) return;
  if (window.scrollY > 4) {
    topbar.classList.add("scrolled");
  } else {
    topbar.classList.remove("scrolled");
  }
}

function attachEventListeners(container: HTMLElement) {
  const originInput = container.querySelector<HTMLInputElement>("#app-origin");
  originInput?.addEventListener("input", (event) => {
    state.appOriginInput = (event.currentTarget as HTMLInputElement).value;
  });

  const pairingInput = container.querySelector<HTMLTextAreaElement>("#pairing-input");
  pairingInput?.addEventListener("input", (event) => {
    state.pairingInput = (event.currentTarget as HTMLTextAreaElement).value;
  });

  container.querySelector<HTMLButtonElement>("#pair-extension")?.addEventListener("click", () => {
    void pairExtension();
  });

  const qInput = container.querySelector<HTMLInputElement>("#q-input");
  qInput?.addEventListener("input", (event) => {
    state.assistantDraft = (event.currentTarget as HTMLInputElement).value;
    const qSend = container.querySelector<HTMLButtonElement>("#q-send");
    if (qSend) {
      qSend.disabled = state.assistantDraft.trim().length === 0 || state.assistantPending;
    }
  });
  qInput?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const question = state.assistantDraft.trim();
    void runQuestion({
      mode: state.currentQuestion ? "followup" : "new",
      prompt: question,
      question,
    });
  });

  container.querySelector<HTMLButtonElement>("#q-send")?.addEventListener("click", () => {
    const question = state.assistantDraft.trim();
    void runQuestion({
      mode: state.currentQuestion ? "followup" : "new",
      prompt: question,
      question,
    });
  });

  container.querySelector<HTMLButtonElement>("#close-btn")?.addEventListener("click", () => {
    closePanel();
  });

  container.querySelector<HTMLButtonElement>("#read-page-btn")?.addEventListener("click", () => {
    void refreshCurrentPagePreview();
  });

  container.querySelector<HTMLButtonElement>("#rescan-page-btn")?.addEventListener("click", () => {
    void refreshCurrentPagePreview();
  });

  container.querySelector<HTMLButtonElement>("#accept-all-btn")?.addEventListener("click", () => {
    void fillBlankFields();
  });

  container.querySelectorAll<HTMLElement>("[data-q]").forEach((element) => {
    element.addEventListener("click", () => {
      const question = element.getAttribute("data-q") ?? "";
      void runQuestion({
        mode: "new",
        prompt: question,
        question,
      });
    });
  });

  container.querySelectorAll<HTMLElement>("[data-followup]").forEach((element) => {
    element.addEventListener("click", () => {
      const prompt = element.getAttribute("data-followup") ?? "";
      void runQuestion({
        mode: "followup",
        prompt,
        question: prompt,
      });
    });
  });

  container.querySelectorAll<HTMLElement>("[data-paste-field]").forEach((element) => {
    element.addEventListener("click", () => {
      const fieldKey = element.getAttribute("data-paste-field") ?? "";
      void fillSpecificField(fieldKey);
    });
  });

  container.querySelectorAll<HTMLElement>("[data-accept-field]").forEach((element) => {
    element.addEventListener("click", () => {
      const fieldKey = element.getAttribute("data-accept-field") ?? "";
      void fillSpecificField(fieldKey);
    });
  });
}

window.addEventListener("scroll", syncTopbarScrollState, { passive: true });
window.addEventListener("focus", () => {
  scheduleLivePageRefresh(false);
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeAllSheets();
    render();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    scheduleLivePageRefresh(false);
  }
});

chromeApi?.tabs?.onActivated?.addListener(() => {
  scheduleLivePageRefresh(true);
});

chromeApi?.tabs?.onUpdated?.addListener((_tabId, changeInfo) => {
  if (typeof changeInfo.url === "string" || changeInfo.status === "complete") {
    scheduleLivePageRefresh(true);
  }
});

async function bootstrapSidePanel() {
  state.loading = true;
  render();

  state.session = await loadStoredBrowserExtensionSession();
  state.appOriginInput = state.session?.appOrigin ?? "";
  if (state.session) {
    await bootstrapConnectedState();
  }

  state.loading = false;
  render();
}

void bootstrapSidePanel();
