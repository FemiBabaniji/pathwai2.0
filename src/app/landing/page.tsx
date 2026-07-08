import type { CSSProperties } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pathwai 2.0",
  description: "BFN workspace and Superadmin entry points.",
};

const entryPoints = [{
  href: "/bfn-uoft/directory",
  label: "Enter BFN workspace",
  meta: "Directory, members, records, requests, results, and campaigns.",
  title: "BFN workspace",
}, {
  href: "/admin/accelerator/solutions?tenantSlug=bfn-uoft",
  label: "Open Superadmin",
  meta: "Build, inspect, publish, and manage accelerator apps.",
  title: "Superadmin",
}];

const quickLinks = [{
  href: "/bfn-uoft/dashboard",
  label: "BFN dashboard",
}, {
  href: "/bfn-uoft/dashboard/records",
  label: "Records",
}, {
  href: "/admin/accelerator/primitives?tenantSlug=bfn-uoft",
  label: "Primitives",
}, {
  href: "/admin/accelerator/inbox?tenantSlug=bfn-uoft",
  label: "Inbox",
}];

export default function LandingPage() {
  return (
    <main style={pageStyle}>
      <section style={heroStyle}>
        <p style={eyebrowStyle}>Pathwai 2.0</p>
        <h1 style={titleStyle}>BFN workspace and Superadmin</h1>
        <p style={ledeStyle}>
          Start in the BFN member workspace or jump into the internal Superadmin control plane.
        </p>
      </section>

      <section style={entryGridStyle} aria-label="Primary entry points">
        {entryPoints.map((entry) => (
          <article key={entry.href} style={entryCardStyle}>
            <p style={cardMetaStyle}>{entry.title}</p>
            <h2 style={cardTitleStyle}>{entry.label}</h2>
            <p style={cardBodyStyle}>{entry.meta}</p>
            <a href={entry.href} style={cardLinkStyle}>
              Open
            </a>
          </article>
        ))}
      </section>

      <nav style={quickLinksStyle} aria-label="Quick links">
        {quickLinks.map((link) => (
          <a href={link.href} key={link.href} style={quickLinkStyle}>
            {link.label}
          </a>
        ))}
      </nav>
    </main>
  );
}

const pageStyle = {
  background: "#f4f2ee",
  color: "#171713",
  fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
  minHeight: "100vh",
  padding: "clamp(28px, 6vw, 72px)",
} satisfies CSSProperties;

const heroStyle = { maxWidth: 760, marginBottom: 32 } satisfies CSSProperties;
const eyebrowStyle = { color: "#767269", fontSize: 12, fontWeight: 750, letterSpacing: 0, margin: "0 0 10px", textTransform: "uppercase" } satisfies CSSProperties;
const titleStyle = { fontSize: "clamp(40px, 8vw, 78px)", fontWeight: 700, letterSpacing: 0, lineHeight: 0.95, margin: 0 } satisfies CSSProperties;
const ledeStyle = { color: "#5f5b53", fontSize: 18, lineHeight: 1.5, margin: "18px 0 0", maxWidth: 620 } satisfies CSSProperties;

const entryGridStyle = {
  display: "grid",
  gap: 14,
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  maxWidth: 920,
} satisfies CSSProperties;

const entryCardStyle = {
  background: "#fffefa",
  border: "1px solid rgba(23, 23, 19, 0.1)",
  borderRadius: 8,
  display: "grid",
  gap: 12,
  minHeight: 240,
  padding: 24,
} satisfies CSSProperties;

const cardMetaStyle = { color: "#767269", fontSize: 12, fontWeight: 750, margin: 0, textTransform: "uppercase" } satisfies CSSProperties;
const cardTitleStyle = { fontSize: 28, lineHeight: 1.05, margin: 0 } satisfies CSSProperties;
const cardBodyStyle = { color: "#5f5b53", fontSize: 15, lineHeight: 1.5, margin: 0 } satisfies CSSProperties;
const cardLinkStyle = { alignSelf: "end", background: "#171713", borderRadius: 8, color: "#fffefa", fontSize: 14, fontWeight: 800, padding: "11px 14px", textAlign: "center", textDecoration: "none" } satisfies CSSProperties;

const quickLinksStyle = { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18, maxWidth: 920 } satisfies CSSProperties;
const quickLinkStyle = { background: "#fffefa", border: "1px solid rgba(23, 23, 19, 0.1)", borderRadius: 8, color: "#2b2924", fontSize: 13, fontWeight: 700, padding: "9px 11px", textDecoration: "none" } satisfies CSSProperties;
