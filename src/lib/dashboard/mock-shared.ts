import type { ClientPortalWidget } from "@/lib/dashboard/portal-models";
import type { Engagement } from "@/lib/dashboard/portal-models";

export * from "@/lib/dashboard/portal-models";
export * from "@/lib/dashboard/portal-stage-definitions";

export function buildPortalWidgets(engagement: Engagement): ClientPortalWidget[] {
  return [
    {
      id: `${engagement.id}-welcome`,
      type: "welcome",
      title: "Advisor introduction",
      mode: "hybrid",
      width: "full",
      visibleInStages: ["intake", "discovery", "proposal", "payment_pending", "active_plan", "ongoing_review"],
      draftPayload: {
        headline: `Hello, I'm ${engagement.advisor}`,
        body:
          engagement.portalStage === "intake"
            ? "I’m your succession planning advisor. This portal will guide you through the first steps of the process and show what we need before your discovery call."
            : engagement.portalStage === "discovery"
              ? "I’ll use this portal to keep your discovery summary, priorities, and next actions organized in one place as we shape the planning path."
              : engagement.portalStage === "proposal"
                ? "This portal now reflects the proposed engagement path, what it includes, and the next steps to get started."
                : engagement.portalStage === "payment_pending"
                  ? "Once payment is completed, this portal will open the full planning workspace with your documents, progress, and ongoing updates."
                  : engagement.portalStage === "active_plan"
                    ? "This is your working planning portal. You’ll find current progress, recommendations, next steps, and important materials here."
                    : "This portal now acts as your ongoing review space, with current priorities, updates, and archived planning summaries.",
        meta: [`Prepared for ${engagement.client}`, "Usually replies within 1 business day"],
        items:
          engagement.portalStage === "intake"
            ? ["Complete intake", "Book discovery call", "Share planning context"]
            : engagement.portalStage === "discovery"
              ? ["Review discovery summary", "Confirm priorities", "Prepare for proposed path"]
              : engagement.portalStage === "proposal"
                ? ["Review proposed approach", "Confirm scope and timeline", "Prepare to get started"]
                : engagement.portalStage === "payment_pending"
                  ? ["Review agreement", "Complete payment", "Unlock planning workspace"]
                  : engagement.portalStage === "active_plan"
                    ? ["Review current progress", "Track next actions", "Use planning resources"]
                    : ["Review current priorities", "Track ongoing updates", "Prepare for next review"],
        contact: {
          name: engagement.advisor,
          role: "Succession planning advisor",
          email: "maya@artefact.so",
        },
      },
      publishedPayload: {
        headline: `Hello, I'm ${engagement.advisor}`,
        body:
          engagement.portalStage === "intake"
            ? "I’m your succession planning advisor. This portal will guide you through the first steps of the process and show what we need before your discovery call."
            : "This succession planning portal keeps your progress, updates, next steps, and important planning materials organized in one place.",
        meta: [`Prepared for ${engagement.client}`, "Usually replies within 1 business day"],
        items:
          engagement.portalStage === "intake"
            ? ["Complete intake", "Book discovery call", "Share planning context"]
            : engagement.portalStage === "discovery"
              ? ["Review discovery summary", "Confirm priorities", "Prepare for proposed path"]
              : engagement.portalStage === "proposal"
                ? ["Review proposed approach", "Confirm scope and timeline", "Prepare to get started"]
                : engagement.portalStage === "payment_pending"
                  ? ["Review agreement", "Complete payment", "Unlock planning workspace"]
                  : engagement.portalStage === "active_plan"
                    ? ["Review current progress", "Track next actions", "Use planning resources"]
                    : ["Review current priorities", "Track ongoing updates", "Prepare for next review"],
        contact: {
          name: engagement.advisor,
          role: "Succession planning advisor",
          email: "maya@artefact.so",
        },
      },
    },
    {
      id: `${engagement.id}-intake`,
      type: "intake_snapshot",
      title: "Initial context",
      mode: "bound",
      width: "half",
      visibleInStages: ["intake", "discovery"],
      draftPayload: {
        headline: "Family-owned business seeking succession planning support",
        meta: ["Inquiry reviewed", "Discovery call to be scheduled"],
        items: [
          "Service interest: Succession planning",
          "Primary concern: Ownership transition",
          "Context: Family governance complexity",
          "Source: Intake form and qualification notes",
          "Next: Book discovery call",
        ],
        body: "The client reached out for succession planning support focused on family governance and ownership transition. Initial qualification suggests a strong fit for succession planning advisory and discovery.",
      },
      publishedPayload: {
        headline: "Family-owned business seeking succession planning support",
        meta: ["Inquiry reviewed", "Discovery call to be scheduled"],
        items: [
          "Service interest: Succession planning",
          "Primary concern: Ownership transition",
          "Context: Family governance complexity",
          "Source: Intake form and qualification notes",
          "Next: Book discovery call",
        ],
        body: "The client reached out for succession planning support focused on family governance and ownership transition. Initial qualification suggests a strong fit for succession planning advisory and discovery.",
      },
    },
    {
      id: `${engagement.id}-discovery`,
      type: "discovery_summary",
      title: "Discovery summary",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["discovery", "proposal"],
      draftPayload: {
        headline: "What we heard in discovery",
        items: engagement.latestChanges.slice(0, 3),
        body: "This summary should reflect the reviewed understanding from the first meeting, not the raw transcript.",
      },
      publishedPayload: {
        headline: "What we heard in discovery",
        items: engagement.latestChanges.slice(0, 2),
        body: "This summary should reflect the reviewed understanding from the first meeting, not the raw transcript.",
      },
    },
    {
      id: `${engagement.id}-priorities`,
      type: "priorities",
      title: "Surfaced priorities",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["discovery", "proposal", "active_plan", "ongoing_review"],
      draftPayload: {
        items: engagement.latestChanges.map((change) => `Priority: ${change}`),
      },
      publishedPayload: {
        items: engagement.latestChanges.slice(0, 2).map((change) => `Priority: ${change}`),
      },
    },
    {
      id: `${engagement.id}-proposal`,
      type: "proposal_summary",
      title: "Proposal summary",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["proposal", "payment_pending"],
      draftPayload: {
        headline: "Recommended planning path",
        body: "The recommended service path is grounded in the reviewed discovery summary and current priorities.",
        meta: ["Succession planning package", "Advisory-led process", "Start immediately after payment"],
        items: [
          "Clarify ownership transition path",
          "Map family and governance responsibilities",
          "Define first planning milestones",
        ],
      },
      publishedPayload: {
        headline: "Recommended planning path",
        body: "The recommended service path is grounded in the reviewed discovery summary and current priorities.",
        meta: ["Succession planning package", "Advisory-led process", "Start immediately after payment"],
        items: [
          "Clarify ownership transition path",
          "Map family and governance responsibilities",
        ],
      },
    },
    {
      id: `${engagement.id}-payment`,
      type: "payment_status",
      title: "Payment status",
      mode: "bound",
      width: "half",
      visibleInStages: ["payment_pending", "active_plan"],
      draftPayload: {
        headline: engagement.paymentState === "paid" ? "Payment received" : engagement.paymentState === "pending" ? "Payment pending" : "Payment not requested",
        meta: ["$7,500 fixed engagement fee", "Secure checkout", "Invoice ref: SP-2048"],
        body:
          engagement.paymentState === "paid"
            ? "Payment has been received and the active planning portal can now carry onboarding and progress information."
            : "Payment is the next step before the full active planning portal is revealed.",
      },
      publishedPayload: {
        headline: engagement.paymentState === "paid" ? "Payment received" : engagement.paymentState === "pending" ? "Payment pending" : "Payment not requested",
        meta: ["$7,500 fixed engagement fee", "Secure checkout", "Invoice ref: SP-2048"],
        body:
          engagement.paymentState === "paid"
            ? "Payment has been received and the active planning portal can now carry onboarding and progress information."
            : "Payment is the next step before the full active planning portal is revealed.",
      },
    },
    {
      id: `${engagement.id}-agreement`,
      type: "agreement_signature",
      title: "Agreement and signature",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["payment_pending"],
      draftPayload: {
        headline: "Review and sign engagement agreement",
        body: "Send a branded agreement experience with reusable templates, audit trails, and embedded signing inside the portal.",
        items: [
          "Master service agreement ready for signature",
          "Scope and fee schedule attached",
          "Audit trail enabled for every review and signature step",
        ],
        meta: ["White-label signing", "Audit trail", "Mobile-friendly review"],
      },
      publishedPayload: {
        headline: "Review and sign engagement agreement",
        body: "Send a branded agreement experience with reusable templates, audit trails, and embedded signing inside the portal.",
        items: [
          "Master service agreement ready for signature",
          "Scope and fee schedule attached",
          "Audit trail enabled for every review and signature step",
        ],
        meta: ["White-label signing", "Audit trail", "Mobile-friendly review"],
      },
    },
    {
      id: `${engagement.id}-progress-status`,
      type: "progress_status",
      title: "Planning progress",
      mode: "bound",
      width: "half",
      visibleInStages: ["active_plan", "ongoing_review"],
      draftPayload: {
        headline: "Planning progress",
        items: [
          "Current planning work is underway",
          "Key recommendations are being organized",
          "Recent updates have been reflected in the portal",
        ],
        body: "This section shows how the planning work is progressing and what has moved forward most recently.",
      },
      publishedPayload: {
        headline: "Planning progress",
        items: [
          "Current planning work is underway",
          "Key recommendations are being organized",
          "Recent updates have been reflected in the portal",
        ],
        body: "This section shows how the planning work is progressing and what has moved forward most recently.",
      },
    },
    {
      id: `${engagement.id}-next-steps`,
      type: "next_steps",
      title: "Next-step checklist",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["intake", "discovery", "proposal", "payment_pending", "active_plan", "ongoing_review"],
      draftPayload: {
        headline: "What to do next",
        items: [
          engagement.portalStage === "intake"
            ? "Book your discovery call"
            : engagement.portalStage === "proposal"
              ? "Review the proposed planning path"
              : engagement.portalStage === "payment_pending"
                ? "Complete payment to unlock your planning workspace"
                : "Review the latest priorities and next actions",
          engagement.portalStage === "intake"
            ? "Confirm your planning goals and concerns"
            : engagement.portalStage === "payment_pending"
              ? "Review and sign the engagement agreement"
              : "Prepare for the next advisor touchpoint",
          engagement.portalStage === "active_plan" || engagement.portalStage === "ongoing_review"
            ? "Use this portal to track progress and materials"
            : "Keep this portal handy for upcoming updates",
        ],
        meta: ["Current actions", "Updated as the engagement progresses"],
      },
      publishedPayload: {
        headline: "What to do next",
        items: [
          engagement.portalStage === "intake"
            ? "Book your discovery call"
            : engagement.portalStage === "proposal"
              ? "Review the proposed planning path"
              : engagement.portalStage === "payment_pending"
                ? "Complete payment to unlock your planning workspace"
                : "Review the latest priorities and next actions",
          engagement.portalStage === "intake"
            ? "Confirm your planning goals and concerns"
            : engagement.portalStage === "payment_pending"
              ? "Review and sign the engagement agreement"
              : "Prepare for the next advisor touchpoint",
        ],
        meta: ["Current actions", "Updated as the engagement progresses"],
      },
      hasPendingAIUpdate: true,
    },
    {
      id: `${engagement.id}-communication`,
      type: "communication_summary",
      title: "Communication summary",
      mode: "hybrid",
      width: "half",
      visibleInStages: ["discovery", "active_plan", "ongoing_review"],
      draftPayload: {
        items: engagement.evidenceItems.map((item) => `${item.label}: ${item.excerpt}`),
        body: "This widget should summarize meaningful communication updates, not raw email or transcript dumps.",
      },
      publishedPayload: {
        items: engagement.evidenceItems.slice(0, 2).map((item) => `${item.label}: ${item.excerpt}`),
        body: "This widget should summarize meaningful communication updates, not raw email or transcript dumps.",
      },
      hasPendingAIUpdate: true,
    },
    {
      id: `${engagement.id}-documents`,
      type: "documents",
      title: "Documents",
      mode: "bound",
      width: "half",
      visibleInStages: ["discovery", "proposal", "payment_pending", "active_plan", "ongoing_review"],
      draftPayload: {
        documents: engagement.renderPills.map((pill, index) => ({
          label: `${pill} ${index + 1}`,
          status: index === 0 ? "Available" : "Included",
        })),
      },
      publishedPayload: {
        documents: engagement.renderPills.slice(0, 2).map((pill, index) => ({
          label: `${pill} ${index + 1}`,
          status: index === 0 ? "Available" : "Included",
          kind: index === 0 ? "document" : "slides",
          url: "#",
        })),
      },
    },
    {
      id: `${engagement.id}-document-gallery`,
      type: "document_gallery",
      title: "Docs and slides",
      mode: "bound",
      width: "half",
      visibleInStages: ["proposal", "active_plan", "ongoing_review"],
      draftPayload: {
        headline: "Shared documents and slides",
        body: "Keep the most relevant working docs, memos, and slide decks visible in one place for the client.",
        documents: [
          {
            label: `${engagement.client} proposal memo`,
            status: "Current",
            kind: "document",
            url: "#",
          },
          {
            label: `${engagement.client} review deck`,
            status: "Slides ready",
            kind: "slides",
            url: "#",
          },
        ],
      },
      publishedPayload: {
        headline: "Shared documents and slides",
        body: "Keep the most relevant working docs, memos, and slide decks visible in one place for the client.",
        documents: [
          {
            label: `${engagement.client} proposal memo`,
            status: "Current",
            kind: "document",
            url: "#",
          },
          {
            label: `${engagement.client} review deck`,
            status: "Slides ready",
            kind: "slides",
            url: "#",
          },
        ],
      },
    },
    {
      id: `${engagement.id}-resources`,
      type: "resource_library",
      title: "Resource library",
      mode: "manual",
      width: "half",
      visibleInStages: ["active_plan", "ongoing_review"],
      draftPayload: {
        items: [
          "Planning checklist",
          "Meeting preparation guide",
          "Family governance primer",
        ],
        body: "Curated resources become available after payment and continue through the engagement.",
      },
      publishedPayload: {
        items: [
          "Planning checklist",
          "Meeting preparation guide",
        ],
        body: "Curated resources become available after payment and continue through the engagement.",
      },
    },
    {
      id: `${engagement.id}-contact`,
      type: "contact",
      title: "Advisor contact",
      mode: "manual",
      width: "half",
      visibleInStages: ["intake", "discovery", "proposal", "payment_pending", "active_plan", "ongoing_review"],
      draftPayload: {
        body: "Reach out if you need a faster review on any visible update.",
        contact: {
          name: engagement.advisor,
          role: "Succession planning advisor",
          email: "team@artefact.so",
        },
      },
      publishedPayload: {
        body: "Reach out if you need a faster review on any visible update.",
        contact: {
          name: engagement.advisor,
          role: "Succession planning advisor",
          email: "team@artefact.so",
        },
      },
    },
    {
      id: `${engagement.id}-site-preview`,
      type: "site_preview",
      title: "Linked sites",
      mode: "manual",
      width: "half",
      visibleInStages: ["discovery", "proposal", "active_plan", "ongoing_review"],
      draftPayload: {
        headline: "Relevant links",
        body: "Surface the most important live pages tied to this engagement.",
        sites: [
          {
            label: `${engagement.client} workspace`,
            url: "https://example.com/workspace",
            summary: "Primary live workspace and shared operating view.",
          },
          {
            label: `${engagement.client} planning hub`,
            url: "https://example.com/planning-hub",
            summary: "Reference site with current planning materials and status.",
          },
        ],
      },
      publishedPayload: {
        headline: "Relevant links",
        body: "Surface the most important live pages tied to this engagement.",
        sites: [
          {
            label: `${engagement.client} workspace`,
            url: "https://example.com/workspace",
            summary: "Primary live workspace and shared operating view.",
          },
        ],
      },
    },
  ];
}
