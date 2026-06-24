import type {
  DirectoryScope,
  DirectorySearchMode,
} from "./search-state";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
  AcceleratorNetworkDirectoryTenant,
} from "./types";

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;",
};

export type DirectoryHandoutBranding = {
  accentColor: string;
  accentSoftColor: string;
  bodyCopy: string;
  borderColor: string;
  eyebrow: string;
  inkColor: string;
  logoDataUrl: string | null;
  mutedInkColor: string;
  ribbonDetail: string | null;
  ribbonLabel: string | null;
  tenantName: string;
};

export function buildAcceleratorDirectoryHandoutHref(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  fromSlug?: string | null;
  inviteToken?: string | null;
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
  tenantSlug: string;
}) {
  const search = new URLSearchParams();
  search.set("tenantSlug", args.tenantSlug);
  search.set("scope", args.scope);
  search.set("searchMode", args.searchMode);

  if (args.query?.trim()) {
    search.set("query", args.query.trim());
  }

  if (args.fromSlug?.trim()) {
    search.set("fromSlug", args.fromSlug.trim());
  }

  if (args.accessPortalSlug?.trim()) {
    search.set("accessPortalSlug", args.accessPortalSlug.trim());
  }

  if (args.accessToken?.trim()) {
    search.set("token", args.accessToken.trim());
  }

  if (args.inviteToken?.trim()) {
    search.set("invite", args.inviteToken.trim());
  }

  return `/api/accelerator/network-directory/handout?${search.toString()}`;
}

export function buildAcceleratorDirectoryHandoutFilename(args: {
  generatedAt: string;
  query?: string | null;
  scope: DirectoryScope;
  sourceStartupName?: string | null;
  tenantName: string;
}) {
  const dateSegment = args.generatedAt.slice(0, 10) || "directory";
  const tenantSegment = slugify(args.tenantName);
  const subjectSegment = slugify(args.query || args.sourceStartupName || "founders");
  const scopeSegment = args.scope === "all" ? null : slugify(args.scope);
  const parts = [
    tenantSegment,
    subjectSegment,
    scopeSegment,
    "directory-handout",
    dateSegment,
  ].filter(Boolean);

  return `${parts.join("-")}.pdf`;
}

export function buildDirectoryHandoutBranding(args: {
  logoDataUrl?: string | null;
  tenant: Pick<AcceleratorNetworkDirectoryTenant, "name" | "productPresetKey">;
}) : DirectoryHandoutBranding {
  if (args.tenant.productPresetKey === "bfn_networking") {
    return {
      accentColor: "#1f2533",
      accentSoftColor: "#e9edf7",
      bodyCopy: "A branded founder handout for demo day, pulled from the live BFN directory so warm introductions start with sharper context than a spreadsheet.",
      borderColor: "#d9d5cb",
      eyebrow: "Demo-Day Handout",
      inkColor: "#1f2533",
      logoDataUrl: args.logoDataUrl ?? null,
      mutedInkColor: "#6f7485",
      ribbonDetail: "University of Toronto founder network",
      ribbonLabel: "BFN Incubator UofT",
      tenantName: args.tenant.name,
    };
  }

  return {
    accentColor: "#20314f",
    accentSoftColor: "#e8edf8",
    bodyCopy: "A shareable founder handout generated from the live directory so introductions and follow-ups travel with real founder context.",
    borderColor: "#d5dbe7",
    eyebrow: "Founder Handout",
    inkColor: "#20314f",
    logoDataUrl: args.logoDataUrl ?? null,
    mutedInkColor: "#63718a",
    ribbonDetail: null,
    ribbonLabel: "Network directory",
    tenantName: args.tenant.name,
  };
}

export function renderAcceleratorDirectoryHandoutHtml(args: {
  branding: DirectoryHandoutBranding;
  generatedAt: string;
  matches: readonly AcceleratorNetworkDirectoryMatch[];
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
  sourceProfile?: AcceleratorNetworkDirectoryProfile | null;
}) {
  const generatedLabel = formatGeneratedDate(args.generatedAt);
  const scopeLabel = formatScopeLabel(args.scope);
  const searchModeLabel = formatSearchModeLabel(args.searchMode);
  const totalLabel = `${args.matches.length} founder${args.matches.length === 1 ? "" : "s"}`;
  const searchSummary = args.query?.trim()
    ? `Shortlist tuned for "${args.query.trim()}".`
    : args.sourceProfile
      ? `Prioritized relative to ${args.sourceProfile.startupName}.`
      : "Snapshot of the current live directory.";
  const chips = [
    totalLabel,
    scopeLabel,
    args.query?.trim() ? `Query: ${args.query.trim()}` : null,
    args.sourceProfile ? `Context: ${args.sourceProfile.startupName}` : null,
    args.query?.trim() ? searchModeLabel : null,
  ].filter(Boolean) as string[];

  const cards = args.matches.length > 0
    ? args.matches.map((match) => renderMatchCard(match)).join("")
    : `
      <section class="empty-state">
        <div class="empty-kicker">No founders matched the current export filters.</div>
        <h2>Try broadening the search before exporting again.</h2>
        <p>The PDF export is live, but the current query and scope returned an empty shortlist.</p>
      </section>
    `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(args.branding.tenantName)} directory handout</title>
  <style>
    @page {
      size: Letter;
      margin: 0.55in;
    }

    :root {
      color-scheme: light;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background:
        radial-gradient(circle at top right, rgba(92, 106, 244, 0.08), transparent 28%),
        linear-gradient(180deg, #f6f7fb 0%, #f1f3f8 100%);
      color: ${escapeHtml(args.branding.inkColor)};
      font-family: "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .shell {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .hero {
      position: relative;
      overflow: hidden;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      border-radius: 28px;
      background:
        linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,250,255,0.96) 100%);
      padding: 28px 30px 26px;
    }

    .hero::after {
      content: "";
      position: absolute;
      right: -64px;
      top: -88px;
      width: 240px;
      height: 240px;
      border-radius: 999px;
      background: radial-gradient(circle, rgba(92, 106, 244, 0.16) 0%, rgba(92, 106, 244, 0) 72%);
      pointer-events: none;
    }

    .hero-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      margin-bottom: 22px;
    }

    .logo-lockup {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .logo-mark {
      width: 56px;
      height: 56px;
      border-radius: 18px;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      background: ${escapeHtml(args.branding.accentSoftColor)};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }

    .logo-mark img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 10px;
    }

    .logo-mark span {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.04em;
      color: ${escapeHtml(args.branding.accentColor)};
    }

    .brand-stack {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .brand-ribbon {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .brand-name {
      font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
      font-size: 24px;
      line-height: 1.04;
      letter-spacing: -0.035em;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .brand-detail {
      font-size: 12px;
      line-height: 1.45;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .meta-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 999px;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      background: rgba(255,255,255,0.88);
      font-size: 11px;
      color: ${escapeHtml(args.branding.mutedInkColor)};
      white-space: nowrap;
    }

    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(280px, 0.95fr);
      gap: 22px;
      align-items: start;
    }

    .eyebrow {
      margin: 0 0 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.accentColor)};
    }

    h1 {
      margin: 0;
      font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
      font-size: 34px;
      line-height: 0.98;
      letter-spacing: -0.05em;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .hero-body {
      margin: 14px 0 0;
      max-width: 560px;
      font-size: 14px;
      line-height: 1.65;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .hero-summary {
      display: grid;
      gap: 12px;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      border-radius: 24px;
      background: rgba(255,255,255,0.86);
      padding: 18px 18px 16px;
    }

    .summary-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(31, 37, 51, 0.08);
    }

    .summary-row:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }

    .summary-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .summary-value {
      font-size: 15px;
      font-weight: 700;
      color: ${escapeHtml(args.branding.inkColor)};
      text-align: right;
    }

    .chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 18px;
    }

    .chip {
      display: inline-flex;
      align-items: center;
      padding: 8px 11px;
      border-radius: 999px;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      background: rgba(255,255,255,0.82);
      font-size: 11px;
      font-weight: 600;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      align-items: start;
    }

    .card {
      break-inside: avoid;
      page-break-inside: avoid;
      border: 1px solid ${escapeHtml(args.branding.borderColor)};
      border-radius: 24px;
      background: rgba(255,255,255,0.96);
      padding: 20px 20px 18px;
      box-shadow: 0 10px 22px rgba(19, 31, 53, 0.04);
    }

    .card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 14px;
    }

    .startup-name {
      margin: 0;
      font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
      font-size: 24px;
      line-height: 1.02;
      letter-spacing: -0.04em;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .stage-pill {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      padding: 7px 10px;
      border-radius: 999px;
      background: ${escapeHtml(args.branding.accentSoftColor)};
      color: ${escapeHtml(args.branding.accentColor)};
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .founder-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }

    .avatar {
      width: 42px;
      height: 42px;
      border-radius: 14px;
      background: linear-gradient(145deg, rgba(92, 106, 244, 0.18), rgba(31, 37, 51, 0.08));
      color: ${escapeHtml(args.branding.accentColor)};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.04em;
      flex-shrink: 0;
    }

    .founder-name {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .founder-meta {
      margin: 4px 0 0;
      font-size: 12px;
      line-height: 1.45;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .headline {
      margin: 0 0 14px;
      font-size: 13px;
      line-height: 1.6;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }

    .meta-block {
      border: 1px solid rgba(31, 37, 51, 0.08);
      border-radius: 16px;
      padding: 12px 12px 11px;
      background: rgba(249, 250, 253, 0.85);
    }

    .meta-block h3 {
      margin: 0 0 7px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .meta-block p {
      margin: 0;
      font-size: 12px;
      line-height: 1.55;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .insight {
      border-radius: 18px;
      background: linear-gradient(180deg, rgba(92, 106, 244, 0.1) 0%, rgba(92, 106, 244, 0.04) 100%);
      padding: 14px 15px;
      margin-bottom: 14px;
    }

    .insight h3 {
      margin: 0 0 8px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.accentColor)};
    }

    .insight p {
      margin: 0;
      font-size: 12px;
      line-height: 1.55;
      color: ${escapeHtml(args.branding.inkColor)};
    }

    .reason-list {
      margin: 10px 0 0;
      padding-left: 16px;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }

    .reason-list li {
      margin: 0 0 6px;
      font-size: 11px;
      line-height: 1.5;
    }

    .tag-row {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin: 0 0 14px;
    }

    .tag {
      display: inline-flex;
      align-items: center;
      padding: 6px 9px;
      border-radius: 999px;
      background: rgba(31, 37, 51, 0.05);
      color: ${escapeHtml(args.branding.inkColor)};
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: auto;
    }

    .link-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 999px;
      border: 1px solid rgba(31, 37, 51, 0.08);
      background: #ffffff;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.mutedInkColor)};
      text-decoration: none;
    }

    .link-pill span {
      color: ${escapeHtml(args.branding.inkColor)};
      letter-spacing: 0;
      text-transform: none;
      font-size: 11px;
      font-weight: 600;
    }

    .empty-state {
      border: 1px dashed ${escapeHtml(args.branding.borderColor)};
      border-radius: 24px;
      background: rgba(255,255,255,0.96);
      padding: 28px;
      text-align: center;
    }

    .empty-kicker {
      margin-bottom: 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: ${escapeHtml(args.branding.accentColor)};
    }

    .empty-state h2 {
      margin: 0 0 8px;
      font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
      font-size: 28px;
      line-height: 1.02;
      letter-spacing: -0.04em;
    }

    .empty-state p {
      margin: 0;
      font-size: 13px;
      line-height: 1.6;
      color: ${escapeHtml(args.branding.mutedInkColor)};
    }
  </style>
</head>
<body>
  <main class="shell">
    <section class="hero">
      <div class="hero-top">
        <div class="logo-lockup">
          <div class="logo-mark">
            ${args.branding.logoDataUrl
              ? `<img src="${escapeHtml(args.branding.logoDataUrl)}" alt="" />`
              : `<span>${escapeHtml(readInitials(args.branding.tenantName))}</span>`}
          </div>
          <div class="brand-stack">
            <div class="brand-ribbon">${escapeHtml(args.branding.ribbonLabel ?? args.branding.eyebrow)}</div>
            <div class="brand-name">${escapeHtml(args.branding.tenantName)}</div>
            ${args.branding.ribbonDetail
              ? `<div class="brand-detail">${escapeHtml(args.branding.ribbonDetail)}</div>`
              : ""}
          </div>
        </div>
        <div class="meta-pill">Generated ${escapeHtml(generatedLabel)}</div>
      </div>

      <div class="hero-grid">
        <div>
          <p class="eyebrow">${escapeHtml(args.branding.eyebrow)}</p>
          <h1>Founder directory handout for live conversations.</h1>
          <p class="hero-body">${escapeHtml(args.branding.bodyCopy)} ${escapeHtml(searchSummary)}</p>
        </div>

        <div class="hero-summary">
          <div class="summary-row">
            <span class="summary-label">Profiles</span>
            <span class="summary-value">${escapeHtml(totalLabel)}</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">Scope</span>
            <span class="summary-value">${escapeHtml(scopeLabel)}</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">Mode</span>
            <span class="summary-value">${escapeHtml(searchModeLabel)}</span>
          </div>
        </div>
      </div>

      <div class="chip-row">
        ${chips.map((chip) => `<span class="chip">${escapeHtml(chip)}</span>`).join("")}
      </div>
    </section>

    <section class="cards">
      ${cards}
    </section>
  </main>
</body>
</html>`;
}

function renderMatchCard(match: AcceleratorNetworkDirectoryMatch) {
  const profile = match.profile;
  const headline = profile.headline
    ?? profile.founderBio
    ?? `${profile.startupName} is live in the shared network directory.`;
  const supportLabel = formatList(profile.supportAreas, "Support needs coming into focus.");
  const offerLabel = formatList(
    profile.expertiseOffered.length > 0 ? profile.expertiseOffered : profile.mentorExpertise,
    formatList(profile.industries, "Sector context available on request."),
  );
  const tags = [
    profile.cohort,
    profile.founderLocation,
    ...profile.industries.slice(0, 2),
  ].filter(Boolean) as string[];
  const links = profile.links.filter((link) => link.href.trim().length > 0).slice(0, 3);
  const conversationCue = pickConversationCue(match);

  return `
    <article class="card">
      <div class="card-top">
        <h2 class="startup-name">${escapeHtml(profile.startupName)}</h2>
        <div class="stage-pill">${escapeHtml(profile.stage ?? "Founder profile")}</div>
      </div>

      <div class="founder-row">
        <div class="avatar">${escapeHtml(readInitials(profile.founderName))}</div>
        <div>
          <p class="founder-name">${escapeHtml(profile.founderName)}</p>
          <p class="founder-meta">${escapeHtml(joinCompact([profile.founderRole, profile.founderLocation]))}</p>
        </div>
      </div>

      <p class="headline">${escapeHtml(headline)}</p>

      ${tags.length > 0 ? `<div class="tag-row">${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}

      <div class="meta-grid">
        <div class="meta-block">
          <h3>Open to</h3>
          <p>${escapeHtml(formatList(profile.openTo, "Warm introductions and aligned conversations."))}</p>
        </div>
        <div class="meta-block">
          <h3>Support focus</h3>
          <p>${escapeHtml(supportLabel)}</p>
        </div>
      </div>

      <div class="insight">
        <h3>${conversationCue.heading}</h3>
        <p>${escapeHtml(conversationCue.body)}</p>
        ${conversationCue.reasons.length > 0
          ? `<ul class="reason-list">${conversationCue.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")}</ul>`
          : ""}
      </div>

      <div class="meta-block" style="margin-bottom:14px;">
        <h3>Can help with</h3>
        <p>${escapeHtml(offerLabel)}</p>
      </div>

      ${links.length > 0 ? `
        <div class="links">
          ${links.map((link) => `
            <span class="link-pill">
              ${escapeHtml(formatLinkLabel(link.label))}
              <span>${escapeHtml(formatLinkDomain(link.href))}</span>
            </span>
          `).join("")}
        </div>
      ` : ""}
    </article>
  `;
}

function pickConversationCue(match: AcceleratorNetworkDirectoryMatch) {
  if (match.relationshipSummary?.trim()) {
    return {
      body: match.relationshipSummary.trim(),
      heading: "Conversation cue",
      reasons: match.reasons.slice(0, 3),
    };
  }

  if (match.reasons.length > 0) {
    return {
      body: match.reasons[0]!,
      heading: "Why this founder",
      reasons: match.reasons.slice(1, 3),
    };
  }

  return {
    body: formatList(match.profile.supportAreas, "This founder has enough live context for introductions, follow-up, and support discovery."),
    heading: "Current focus",
    reasons: [],
  };
}

function formatGeneratedDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatScopeLabel(scope: DirectoryScope) {
  switch (scope) {
    case "pilot":
      return "Pilot-ready";
    case "recent":
      return "Recently active";
    case "smart":
      return "Smart shortlist";
    default:
      return "Full directory";
  }
}

function formatSearchModeLabel(mode: DirectorySearchMode) {
  return mode === "ai" ? "AI-ranked shortlist" : "Keyword-ranked shortlist";
}

function formatList(values: readonly string[], fallback: string) {
  const normalized = values
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 4);

  return normalized.length > 0 ? normalized.join(", ") : fallback;
}

function formatLinkLabel(label: string) {
  return label.replace(/\s+/g, " ").trim() || "Link";
}

function formatLinkDomain(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
}

function joinCompact(values: Array<string | null | undefined>) {
  const normalized = values
    .map((value) => value?.trim())
    .filter(Boolean) as string[];

  return normalized.length > 0 ? normalized.join(" | ") : "Founder profile";
}

function readInitials(value: string) {
  const parts = value
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2);

  return parts.length > 0
    ? parts.map((part) => part.charAt(0).toUpperCase()).join("")
    : "F";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "directory";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
}
