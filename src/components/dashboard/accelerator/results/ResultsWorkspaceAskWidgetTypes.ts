export type AskTraceItem = {
  countLabel: string | null;
  detail: string | null;
  label: string;
  leadingBadge?: string | null;
  statusClassName: string;
  toolName?: string | null;
};

export type LiveMagicStep = {
  id: string;
  label: string;
  meta?: string | null;
  status: "active" | "done" | "pending";
};
