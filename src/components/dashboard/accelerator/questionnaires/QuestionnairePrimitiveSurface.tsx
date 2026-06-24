"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { questionnaireWorkspaceStyles } from "./questionnaire-workspace-styles";

export function QuestionnairePrimitiveSurface({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("bfnq-root", className)}
      style={{ background: "transparent", minHeight: 0 }}
    >
      <style dangerouslySetInnerHTML={{ __html: questionnaireWorkspaceStyles }} />
      {children}
    </div>
  );
}
