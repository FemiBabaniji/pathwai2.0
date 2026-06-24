import type { AcceleratorTeamCard } from "@/components/accelerator/sections/types";

export function PersonCard({
  person,
  surface,
  text,
  mutedText,
  border,
}: {
  person: AcceleratorTeamCard;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
}) {
  return (
    <article
      style={{
        border: `1px solid ${border}`,
        borderRadius: 22,
        background: surface,
        padding: 18,
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ display: "grid", gap: 4 }}>
        <div style={{ fontSize: 18, fontWeight: 600, color: text }}>{person.name}</div>
        <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: ".12em", color: mutedText }}>
          {person.role}
        </div>
      </div>
      {person.bio ? <div style={{ fontSize: 14, lineHeight: 1.65, color: text }}>{person.bio}</div> : null}
      {(person.location || person.link) ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12, color: mutedText }}>
          {person.location ? <span>{person.location}</span> : null}
          {person.link ? <span>{person.link}</span> : null}
        </div>
      ) : null}
    </article>
  );
}
