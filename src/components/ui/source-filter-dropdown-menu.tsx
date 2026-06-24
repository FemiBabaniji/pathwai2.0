"use client";

import type { ReactNode } from "react";
import { StackDropdown } from "@/components/ui/stack-dropdown";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronRight, Database, Files, FolderKanban, MessageSquareQuote, PlugZap, ReceiptText } from "lucide-react";
import { AIRTABLE_ICON, BOX_ICON, DROPBOX_ICON, FASTAPI_ICON, GMAIL_ICON, GOOGLE_BIGQUERY_ICON, GOOGLE_DRIVE_ICON, GOOGLE_MEET_ICON, GRAPHQL_ICON, HUBSPOT_ICON, INTERCOM_ICON, LINEAR_ICON, NOTION_ICON, POSTGRESQL_ICON, QUICKBOOKS_ICON, SNOWFLAKE_ICON, STRIPE_ICON, XERO_ICON, ZENDESK_ICON, ZOHO_ICON, type BrandIconGlyph } from "@/lib/brand-icons";

type SourceViewId = "root" | "file_storage" | "crm" | "communication" | "billing" | "warehouse" | "custom_api";

interface SourceItem {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  badge?: string | number;
  logo?: BrandIconGlyph;
  pushContext?: SourceViewId;
}

const ROOT_ITEMS: SourceItem[] = [
  {
    id: "file_storage",
    label: "File storage",
    description: "Docs, decks, folders, and uploaded client files",
    icon: <Files className="size-4" />,
    badge: 5,
    pushContext: "file_storage",
  },
  {
    id: "crm",
    label: "CRM",
    description: "Accounts, contacts, deals, and notes",
    icon: <FolderKanban className="size-4" />,
    badge: 4,
    pushContext: "crm",
  },
  {
    id: "communication",
    label: "Communication",
    description: "Email, chat threads, and meeting summaries",
    icon: <MessageSquareQuote className="size-4" />,
    badge: 4,
    pushContext: "communication",
  },
  {
    id: "billing",
    label: "Billing",
    description: "Invoices, subscriptions, and payment events",
    icon: <ReceiptText className="size-4" />,
    badge: 3,
    pushContext: "billing",
  },
  {
    id: "warehouse",
    label: "Warehouse",
    description: "Analytics tables and synced reporting data",
    icon: <Database className="size-4" />,
    badge: 3,
    pushContext: "warehouse",
  },
  {
    id: "custom_api",
    label: "Custom API",
    description: "Private feeds and bespoke ingestion endpoints",
    icon: <PlugZap className="size-4" />,
    pushContext: "custom_api",
  },
];

const FILE_STORAGE_ITEMS: SourceItem[] = [
  { id: "google_drive", label: "Google Drive", description: "Shared drives and workspace folders", logo: GOOGLE_DRIVE_ICON },
  { id: "dropbox", label: "Dropbox", description: "Client asset folders and transfer links", logo: DROPBOX_ICON },
  { id: "box", label: "Box", description: "Secure document repositories", logo: BOX_ICON },
  { id: "uploads", label: "Portal uploads", description: "Files submitted directly in the portal" },
  { id: "airtable_assets", label: "Airtable attachments", description: "Linked files embedded in records", logo: AIRTABLE_ICON },
];

const CRM_ITEMS: SourceItem[] = [
  { id: "hubspot", label: "HubSpot", description: "Deals, companies, activity timeline", logo: HUBSPOT_ICON },
  { id: "zoho", label: "Zoho CRM", description: "Contacts, pipeline stages, account records", logo: ZOHO_ICON },
  { id: "zendesk", label: "Zendesk", description: "Support history and client issue context", logo: ZENDESK_ICON },
  { id: "linear", label: "Linear", description: "Implementation issues and delivery milestones", logo: LINEAR_ICON },
];

const COMMUNICATION_ITEMS: SourceItem[] = [
  { id: "gmail", label: "Gmail", description: "Inbox threads and sent mail", logo: GMAIL_ICON },
  { id: "google_meet", label: "Google Meet", description: "Call summaries and recorded meeting context", logo: GOOGLE_MEET_ICON },
  { id: "notion", label: "Notion", description: "Meeting notes and team wikis", logo: NOTION_ICON },
  { id: "intercom", label: "Intercom", description: "Client conversations and support handoff", logo: INTERCOM_ICON },
];

const BILLING_ITEMS: SourceItem[] = [
  { id: "stripe", label: "Stripe", description: "Invoices, subscriptions, billing events", logo: STRIPE_ICON },
  { id: "quickbooks", label: "QuickBooks", description: "Customer billing and reconciled records", logo: QUICKBOOKS_ICON },
  { id: "xero", label: "Xero", description: "Receivables and finance sync", logo: XERO_ICON },
];

const WAREHOUSE_ITEMS: SourceItem[] = [
  { id: "bigquery", label: "BigQuery", description: "Reporting models and event exports", logo: GOOGLE_BIGQUERY_ICON },
  { id: "snowflake", label: "Snowflake", description: "Curated client data marts", logo: SNOWFLAKE_ICON },
  { id: "postgres", label: "Postgres", description: "Operational tables and custom views", logo: POSTGRESQL_ICON },
];

const CUSTOM_API_ITEMS: SourceItem[] = [
  { id: "rest", label: "REST endpoint", description: "Webhook or scheduled JSON ingestion", logo: FASTAPI_ICON },
  { id: "graphql", label: "GraphQL endpoint", description: "Typed portal sync source", logo: GRAPHQL_ICON },
  { id: "sftp", label: "SFTP drop", description: "Nightly CSV or document ingestion" },
];

function SourceLogo({ logo, label }: { logo?: BrandIconGlyph; label: string }) {
  return (
    <div
      className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-black/6 bg-white shadow-[0_1px_1px_rgba(0,0,0,0.04)]"
      aria-hidden="true"
    >
      {logo ? (
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill={`#${logo.hex}`}
          role="img"
          aria-label={label}
        >
          <path d={logo.path} />
        </svg>
      ) : (
        <span className="text-[10px] font-medium text-zinc-500">
          {label.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

const VIEWS: Record<SourceViewId, { id: SourceViewId; searchPlaceholder?: string; items: SourceItem[] }> = {
  root: {
    id: "root",
    searchPlaceholder: "What should the portal ingest?",
    items: ROOT_ITEMS,
  },
  file_storage: {
    id: "file_storage",
    searchPlaceholder: "Search file sources",
    items: FILE_STORAGE_ITEMS,
  },
  crm: {
    id: "crm",
    searchPlaceholder: "Search CRM sources",
    items: CRM_ITEMS,
  },
  communication: {
    id: "communication",
    searchPlaceholder: "Search communication sources",
    items: COMMUNICATION_ITEMS,
  },
  billing: {
    id: "billing",
    searchPlaceholder: "Search billing sources",
    items: BILLING_ITEMS,
  },
  warehouse: {
    id: "warehouse",
    searchPlaceholder: "Search warehouse sources",
    items: WAREHOUSE_ITEMS,
  },
  custom_api: {
    id: "custom_api",
    searchPlaceholder: "Search ingestion endpoints",
    items: CUSTOM_API_ITEMS,
  },
};

export function SourceFilterDropdownMenu({ trigger, className }: { trigger?: ReactNode; className?: string }) {
  return (
    <StackDropdown<SourceViewId, SourceItem>
      views={VIEWS}
      initial="root"
      trigger={
        trigger ?? (
          <Button variant="outline" size="default" className="w-fit">
            Source filter
          </Button>
        )
      }
      width="w-80"
      maxHeight="max-h-80"
      slideSpeed={220}
      className={className}
      getNextId={(item) => item.pushContext}
      getItemKey={(item) => item.id}
      renderItem={(item, { select, isActive }) => {
        return (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              if (isActive) select();
            }}
            className="rounded-lg px-2.5 py-2.5"
          >
            {item.pushContext ? (
              item.icon ? (
                <span className="flex size-8 items-center justify-center rounded-lg border border-black/6 bg-zinc-50 text-muted-foreground [&_svg]:size-4">
                  {item.icon}
                </span>
              ) : null
            ) : (
              <SourceLogo logo={item.logo} label={item.label} />
            )}
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-[13px] font-medium leading-5 text-zinc-950">
                {item.label}
              </span>
              {item.description ? (
                <span className="mt-0.5 block truncate pr-2 text-[11px] font-normal leading-4 text-zinc-500">
                  {item.description}
                </span>
              ) : null}
            </span>
            {item.badge != null ? (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                {item.badge}
              </span>
            ) : null}
            {item.pushContext ? (
              <span className="flex items-center gap-0.5 text-zinc-400">
                <ChevronRight className="size-3.5" />
              </span>
            ) : null}
          </DropdownMenuItem>
        );
      }}
    />
  );
}
