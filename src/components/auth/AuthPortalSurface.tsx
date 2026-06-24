"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { PORTAL_WORKSPACE_TOKENS } from "@/components/portal-system/WorkspaceSurfacePrimitives";

const authSurfaceStyle: CSSProperties = {
  ...PORTAL_WORKSPACE_TOKENS,
  minHeight: "100vh",
  background: "var(--color-bfn-bg)",
  color: "var(--color-bfn-ink)",
  fontFamily: "var(--font-bfn-sans)",
  fontFeatureSettings: '"cv11", "ss01", "ss03"',
  WebkitFontSmoothing: "antialiased",
};

const AUTH_PORTAL_TYPE = {
  brand: {
    fontSize: 13,
    fontWeight: 550,
    letterSpacing: "-0.008em",
    color: "var(--color-bfn-ink)",
  } satisfies CSSProperties,
  eyebrow: {
    fontSize: 10.5,
    fontWeight: 500,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--color-bfn-ink-3)",
  } satisfies CSSProperties,
  title: {
    margin: 0,
    fontSize: "clamp(20px, 2.6vw, 26px)",
    lineHeight: 1.14,
    letterSpacing: "-0.025em",
    fontWeight: 500,
    color: "var(--color-bfn-ink)",
  } satisfies CSSProperties,
  subtitle: {
    margin: "14px 0 0",
    fontSize: 14,
    lineHeight: 1.65,
    letterSpacing: "-0.01em",
    color: "var(--color-bfn-ink-3)",
  } satisfies CSSProperties,
  fieldLabel: {
    display: "block",
    marginBottom: 8,
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: "-0.003em",
    color: "var(--color-bfn-ink-3)",
  } satisfies CSSProperties,
  help: {
    fontSize: 12,
    lineHeight: 1.65,
    color: "var(--color-bfn-ink-3)",
  } satisfies CSSProperties,
  footer: {
    fontSize: 11,
    color: "var(--color-bfn-ink-4)",
  } satisfies CSSProperties,
  mono: {
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 11,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--color-bfn-ink-3)",
  } satisfies CSSProperties,
};

const authBrandMarkStyle: CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: 8,
  background: "var(--color-bfn-ink)",
  color: "#FFFFFF",
  display: "grid",
  placeItems: "center",
  fontSize: 16,
  fontWeight: 500,
  letterSpacing: "-0.02em",
  boxShadow: "0 1px 0 rgba(255,255,255,0.08) inset, 0 1px 2px rgba(10,10,8,0.12)",
};

export function AuthPortalSurface(props: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  aside?: ReactNode;
  topRight?: ReactNode;
}) {
  const year = new Date().getFullYear();

  return (
    <div style={authSurfaceStyle}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          padding: "28px 48px 0",
        }}
      >
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            textDecoration: "none",
            ...AUTH_PORTAL_TYPE.brand,
          }}
        >
          <span style={authBrandMarkStyle}>C</span>
          <span>CoArray</span>
        </Link>
      </header>

      <main
        style={{
          minHeight: "calc(100vh - 132px)",
          display: "grid",
          placeItems: "center",
          padding: "32px 24px 64px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 560,
            textAlign: "center",
          }}
        >
          {props.topRight ? (
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginBottom: 14,
              }}
            >
              {props.topRight}
            </div>
          ) : null}

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 18,
              ...AUTH_PORTAL_TYPE.eyebrow,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: "999px",
                background: "var(--color-bfn-ink-4)",
              }}
            />
            <span>{props.eyebrow}</span>
          </div>

          <h1 style={AUTH_PORTAL_TYPE.title}>{props.title}</h1>
          <p style={AUTH_PORTAL_TYPE.subtitle}>{props.subtitle}</p>

          <div style={{ marginTop: 30 }}>
            {props.children}
          </div>

          {props.aside ? (
            <div
              style={{
                marginTop: 18,
                display: "grid",
                gap: 12,
              }}
            >
              {props.aside}
            </div>
          ) : null}
        </div>
      </main>

      <footer
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          padding: "0 48px 24px",
          ...AUTH_PORTAL_TYPE.footer,
        }}
      >
        <div>
          {"\u00A9 "}
          <span suppressHydrationWarning>{year}</span>
          {" CoArray"}
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 20 }}>
          <a href="mailto:support@coarray.com" style={authFooterLinkStyle}>Support</a>
          <a href="mailto:privacy@coarray.com" style={authFooterLinkStyle}>Privacy</a>
          <a href="mailto:legal@coarray.com" style={authFooterLinkStyle}>Terms</a>
        </div>
      </footer>
    </div>
  );
}

const authFooterLinkStyle: CSSProperties = {
  color: "var(--color-bfn-ink-3)",
  textDecoration: "none",
  borderBottom: "0.5px solid var(--color-bfn-line-3)",
  paddingBottom: 1,
};

export function AuthPanel({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      style={{
        borderRadius: 20,
        background: "var(--color-bfn-surface)",
        border: "1px solid var(--color-bfn-line)",
        padding: 18,
        textAlign: "left",
      }}
    >
      {children}
    </div>
  );
}

export function AuthFieldLabel({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <span style={AUTH_PORTAL_TYPE.fieldLabel}>
      {children}
    </span>
  );
}

export function AuthInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: "100%",
        height: 40,
        padding: "0 14px",
        borderRadius: 12,
        border: "1px solid var(--color-bfn-line)",
        background: "var(--color-bfn-surface)",
        color: "var(--color-bfn-ink)",
        fontSize: 13.5,
        lineHeight: 1.4,
        letterSpacing: "-0.008em",
        outline: "none",
        boxShadow: "0 1px 0 rgba(10,10,8,0.02) inset",
        ...props.style,
      }}
    />
  );
}

export function AuthButton(props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "secondary";
}) {
  const { tone = "primary", style, ...rest } = props;
  return (
    <button
      {...rest}
      style={{
        width: "100%",
        height: 40,
        borderRadius: 12,
        border: tone === "primary" ? "1px solid var(--color-bfn-ink)" : "1px solid var(--color-bfn-line)",
        background: tone === "primary" ? "var(--color-bfn-ink)" : "var(--color-bfn-surface)",
        color: tone === "primary" ? "#FFFFFF" : "var(--color-bfn-ink)",
        fontSize: 13,
        fontWeight: 550,
        letterSpacing: "-0.01em",
        cursor: props.disabled ? "wait" : "pointer",
        opacity: props.disabled ? 0.65 : 1,
        boxShadow: tone === "primary"
          ? "0 1px 0 rgba(255,255,255,0.06) inset, 0 1px 2px rgba(10,10,8,0.12)"
          : "0 1px 0 rgba(10,10,8,0.02)",
        ...style,
      }}
    />
  );
}

export function AuthInlineMessage(props: {
  tone: "success" | "error" | "neutral";
  children: ReactNode;
}) {
  const background = props.tone === "success"
    ? "var(--color-bfn-ok-soft)"
    : props.tone === "error"
      ? "rgba(176, 115, 0, 0.12)"
      : "var(--color-bfn-surface-alt)";
  const color = props.tone === "success"
    ? "var(--color-bfn-ok)"
    : props.tone === "error"
      ? "var(--color-bfn-warn)"
      : "var(--color-bfn-ink-2)";

  return (
    <div
      style={{
        marginTop: 16,
        borderRadius: 14,
        padding: "12px 14px",
        background,
        color,
        fontSize: 13,
        lineHeight: 1.6,
        textAlign: "left",
      }}
    >
      {props.children}
    </div>
  );
}

export function AuthLinkButton(props: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={props.href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 40,
        padding: "0 16px",
        borderRadius: 12,
        border: "1px solid var(--color-bfn-line)",
        background: "var(--color-bfn-surface)",
        color: "var(--color-bfn-ink)",
        fontSize: 13,
        fontWeight: 550,
        letterSpacing: "-0.01em",
        textDecoration: "none",
        boxShadow: "0 1px 0 rgba(10,10,8,0.02)",
      }}
    >
      {props.children}
    </Link>
  );
}

export function AuthMonoText({
  children,
}: {
  children: ReactNode;
}) {
  return <span style={AUTH_PORTAL_TYPE.mono}>{children}</span>;
}

export function AuthHelpText({
  children,
}: {
  children: ReactNode;
}) {
  return <div style={AUTH_PORTAL_TYPE.help}>{children}</div>;
}
