"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type {
  AskAgentTraceStep,
  AskAnswerPayload,
  AskArtifact,
  AskExecutionStep,
} from "@/lib/accelerator/ask";

export function formatRelativeTime(value: string | null) {
  if (!value) return "Just now";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "Just now";
  const deltaMinutes = Math.max(0, Math.round((Date.now() - timestamp) / (1000 * 60)));
  if (deltaMinutes < 1) return "Just now";
  if (deltaMinutes < 60) return `${deltaMinutes}m ago`;
  const deltaHours = Math.round(deltaMinutes / 60);
  if (deltaHours < 24) return `${deltaHours}h ago`;
  return `${Math.round(deltaHours / 24)}d ago`;
}

function isInternalHref(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
}

export function WorkspaceHrefLink(props: {
  children: ReactNode;
  className?: string;
  href: string;
}) {
  const { children, className, href } = props;
  return isInternalHref(href)
    ? <Link href={href} className={className}>{children}</Link>
    : <a href={href} className={className}>{children}</a>;
}

export function statusTone(status: AskAnswerPayload["status"]) {
  if (status === "supported") return "text-[#1F7A4D]";
  if (status === "warning") return "text-[#B07300]";
  return "text-[#87857C]";
}

export function confidenceCopy(label: AskAnswerPayload["confidence"]["label"]) {
  return label === "high" ? "High confidence" : label === "medium" ? "Medium confidence" : "Low confidence";
}

export function specialistCopy(value: NonNullable<AskAnswerPayload["agentTrace"]>["steps"][number]["specialist"]) {
  if (value === "planner") return "Planner";
  if (value === "retrieval") return "Retrieval";
  if (value === "reasoning") return "Reasoning";
  return "Synthesis";
}

export function readAgentTraceStep(
  step: AskAgentTraceStep | AskExecutionStep,
): AskAgentTraceStep | null {
  return "specialist" in step && typeof step.specialist === "string"
    ? step as AskAgentTraceStep
    : null;
}

export function artifactKey(artifact: AskArtifact, index: number) {
  if (artifact.kind === "bar_chart") return `${artifact.kind}:${artifact.title}:${index}`;
  if (artifact.kind === "table") return `${artifact.kind}:${artifact.title}:${index}`;
  if (artifact.kind === "record_list") return `${artifact.kind}:${artifact.title}:${index}`;
  return `${artifact.kind}:${index}`;
}
