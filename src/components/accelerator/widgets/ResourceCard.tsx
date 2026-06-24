import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";

export function ResourceCard({
  resource,
  accent,
  surfaceAlt,
  text,
  mutedText,
  border,
}: {
  resource: AcceleratorResourceCard;
  accent: string;
  surfaceAlt: string;
  text: string;
  mutedText: string;
  border: string;
}) {
  return (
    <article
      style={{
        border: `1px solid ${border}`,
        borderRadius: 22,
        background: surfaceAlt,
        padding: 18,
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: accent }}>
        {resource.kind}
      </div>
      <div style={{ fontSize: 17, fontWeight: 600, color: text }}>{resource.label}</div>
      {resource.description ? <div style={{ fontSize: 14, lineHeight: 1.6, color: mutedText }}>{resource.description}</div> : null}
      {resource.href ? <div style={{ fontSize: 12, lineHeight: 1.5, color: text }}>{resource.href}</div> : null}
    </article>
  );
}
