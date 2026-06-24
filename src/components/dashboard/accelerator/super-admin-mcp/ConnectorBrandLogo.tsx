import type { BrandIconGlyph } from "@/lib/brand-icons";

export type ConnectorBrandLogoSpec = {
  glyph?: BrandIconGlyph;
  kind?: "chatgpt";
  tone: "api" | "claude" | "gpt";
};

export function ConnectorBrandLogo({ logo }: { logo: ConnectorBrandLogoSpec }) {
  return (
    <span aria-hidden="true" className={logoTone(logo.tone)}>
      {logo.glyph ? (
        <svg className="h-5 w-5" role="img" viewBox="0 0 24 24">
          <path d={logo.glyph.path} fill="currentColor" />
        </svg>
      ) : (
        <ChatGptLogo />
      )}
    </span>
  );
}

const CHATGPT_MARK_PATH = "M1107.3 299.1c-197.999 0-373.9 127.3-435.2 315.3L650 743.5v427.9c0 21.4 11 40.4 29.4 51.4l344.5 198.515V833.3h.1v-27.9L1372.7 604c33.715-19.52 70.44-32.857 108.47-39.828L1447.6 450.3C1361 353.5 1237.1 298.5 1107.3 299.1zm0 117.5-.6.6c79.699 0 156.3 27.5 217.6 78.4-2.5 1.2-7.4 4.3-11 6.1L952.8 709.3c-18.4 10.4-29.4 30-29.4 51.4V1248l-155.1-89.4V755.8c-.1-187.099 151.601-338.9 339-339.2z";

function ChatGptLogo() {
  return (
    <svg className="h-5 w-5" role="img" viewBox="0 0 2406 2406">
      <path d="M1 578.4C1 259.5 259.5 1 578.4 1h1249.1c319 0 577.5 258.5 577.5 577.4V2406H578.4C259.5 2406 1 2147.5 1 1828.6V578.4z" fill="currentColor" />
      {[0, 60, 120, 180, 240, 300].map((rotation) => (
        <path d={CHATGPT_MARK_PATH} fill="var(--coarray-workspace-on-ink)" key={rotation} transform={`rotate(${rotation} 1203 1203)`} />
      ))}
    </svg>
  );
}

function logoTone(tone: "api" | "claude" | "gpt") {
  const base = "grid h-10 w-10 shrink-0 place-items-center rounded-[4px] border coarray-ws-border";
  if (tone === "claude") return `${base} coarray-ws-warning-surface coarray-ws-text-warning`;
  if (tone === "gpt") return `${base} coarray-ws-success-surface coarray-ws-text-success`;
  return `${base} coarray-ws-bg-raised coarray-ws-text-info`;
}
