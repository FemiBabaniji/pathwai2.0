import type { CSSProperties } from "react";

export function GeneratedPortalCommunityEntry({
  actionHref,
  actionLabel,
  loginHref,
  portalId,
}: {
  actionHref?: string | null;
  actionLabel?: string | null;
  loginHref?: string | null;
  portalId: string;
}) {
  return (
    <section style={entryStyle}>
      <div style={copyStyle}>
        <p style={eyebrowStyle}>Community portal</p>
        <h1 style={headingStyle}>Create your member portal</h1>
        <p style={bodyStyle}>
          Sign in to answer the member intake and generate your own portal workspace from this published release.
        </p>
      </div>
      {actionHref ? (
        <form action={actionHref} method="post">
          <button style={buttonStyle} type="submit">{actionLabel ?? "Continue"}</button>
        </form>
      ) : (
        <a href={loginHref ?? "#"} style={buttonStyle}>Sign in to continue</a>
      )}
      <p style={metaStyle}>Portal {portalId}</p>
    </section>
  );
}

const entryStyle = {
  display: "grid",
  gap: 24,
  margin: "0 auto",
  maxWidth: 760,
  padding: "72px 32px",
} satisfies CSSProperties;

const copyStyle = { display: "grid", gap: 12 } satisfies CSSProperties;
const eyebrowStyle = {
  color: "#8a8882",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.12em",
  margin: 0,
  textTransform: "uppercase",
} satisfies CSSProperties;
const headingStyle = {
  color: "#161615",
  fontSize: 58,
  letterSpacing: "-0.04em",
  lineHeight: 0.98,
  margin: 0,
} satisfies CSSProperties;
const bodyStyle = {
  color: "#6f6d66",
  fontSize: 18,
  lineHeight: 1.5,
  margin: 0,
  maxWidth: 600,
} satisfies CSSProperties;
const buttonStyle = {
  alignItems: "center",
  background: "#161615",
  border: 0,
  borderRadius: 999,
  color: "#fff",
  cursor: "pointer",
  display: "inline-flex",
  fontSize: 15,
  fontWeight: 700,
  justifyContent: "center",
  padding: "13px 20px",
  textDecoration: "none",
  width: "fit-content",
} satisfies CSSProperties;
const metaStyle = {
  color: "#8a8882",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: 12,
  margin: 0,
} satisfies CSSProperties;
