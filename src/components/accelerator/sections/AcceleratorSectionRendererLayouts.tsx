import type { AcceleratorRenderableSection } from "./types";
import { MetricCard } from "@/components/accelerator/widgets/MetricCard";
import { PersonCard } from "@/components/accelerator/widgets/PersonCard";
import { ResourceCard } from "@/components/accelerator/widgets/ResourceCard";

export type AcceleratorSectionTheme = {
  accent: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  mutedText: string;
  border: string;
  headingFont?: string;
};

export function SectionHeader({ section, theme }: { section: Extract<AcceleratorRenderableSection, { title: string }>; theme: AcceleratorSectionTheme }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      {section.eyebrow ? <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: theme.accent }}>{section.eyebrow}</div> : null}
      <div style={{ fontSize: 28, lineHeight: 1.05, letterSpacing: "-0.04em", fontWeight: 600, color: theme.text, fontFamily: theme.headingFont ?? "inherit" }}>
        {section.title}
      </div>
    </div>
  );
}

export function HeroSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "hero" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 22 }}>
      <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "start" }}>
        <div style={{ display: "grid", gap: 16 }}>
          {section.eyebrow ? <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: theme.accent }}>{section.eyebrow}</div> : null}
          <div style={{ display: "grid", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 60, lineHeight: 0.92, letterSpacing: "-0.06em", color: theme.text, fontWeight: 600, fontFamily: theme.headingFont ?? "inherit" }}>
              {section.title}
            </h1>
            {section.subtitle ? <div style={{ fontSize: 22, lineHeight: 1.3, color: theme.text }}>{section.subtitle}</div> : null}
            {section.summary ? <div style={{ fontSize: 16, lineHeight: 1.75, color: theme.mutedText, maxWidth: 760 }}>{section.summary}</div> : null}
          </div>
        </div>

        {section.callouts && section.callouts.length > 0 ? (
          <div style={{ display: "grid", gap: 12 }}>
            {section.callouts.map((callout) => (
              <article key={`${callout.label}-${callout.value}`} style={{ borderRadius: 24, border: `1px solid ${theme.border}`, background: theme.surface, padding: 18, display: "grid", gap: 8 }}>
                <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: theme.accent }}>{callout.label}</div>
                <div style={{ fontSize: 18, lineHeight: 1.45, color: theme.text, fontWeight: 600 }}>{callout.value}</div>
              </article>
            ))}
          </div>
        ) : null}
      </div>

      {section.badges && section.badges.length > 0 ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {section.badges.map((badge) => (
            <span key={badge} style={{ borderRadius: 999, border: `1px solid ${theme.border}`, background: "rgba(255,255,255,0.68)", color: theme.text, padding: "9px 13px", fontSize: 12 }}>
              {badge}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export function ContentBandSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "content_band" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 12 }}>
        {section.paragraphs.map((paragraph) => (
          <p key={paragraph} style={{ margin: 0, fontSize: 16, lineHeight: 1.8, color: theme.text }}>
            {paragraph}
          </p>
        ))}
      </div>
      {section.highlights && section.highlights.length > 0 ? (
        <div style={{ display: "grid", gap: 10 }}>
          {section.highlights.map((highlight) => (
            <div key={highlight} style={{ borderLeft: `3px solid ${theme.accent}`, paddingLeft: 14, fontSize: 14, lineHeight: 1.7, color: theme.mutedText }}>
              {highlight}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export function MetricsGridSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "metrics_grid" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {section.metrics.map((metric) => (
          <MetricCard key={`${metric.label}-${metric.value}`} metric={metric} accent={theme.accent} surface={theme.surface} text={theme.text} mutedText={theme.mutedText} border={theme.border} />
        ))}
      </div>
    </section>
  );
}

export function InsightStackSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "insight_stack" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 12 }}>
        {section.insights.map((insight) => (
          <article key={`${insight.title}-${insight.body}`} style={{ borderRadius: 22, border: `1px solid ${theme.border}`, background: theme.surfaceAlt, padding: 18, display: "grid", gap: 8 }}>
            <div style={{ fontSize: 12, letterSpacing: ".1em", textTransform: "uppercase", color: theme.accent }}>{insight.title}</div>
            <div style={{ fontSize: 15, lineHeight: 1.75, color: theme.text }}>{insight.body}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function TagGroupsSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "tag_groups" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {section.groups.map((group) => (
          <article key={group.title} style={{ borderRadius: 24, border: `1px solid ${theme.border}`, background: theme.surface, padding: 18, display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: theme.text }}>{group.title}</div>
              {group.description ? <div style={{ fontSize: 13, lineHeight: 1.6, color: theme.mutedText }}>{group.description}</div> : null}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {group.tags.map((tag) => (
                <span key={`${group.title}-${tag}`} style={{ borderRadius: 999, background: theme.surfaceAlt, border: `1px solid ${theme.border}`, padding: "8px 11px", fontSize: 12, color: theme.text }}>
                  {tag}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function TeamGridSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "team_grid" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {section.members.map((member) => (
          <PersonCard key={`${member.name}-${member.role}`} person={member} surface={theme.surface} text={theme.text} mutedText={theme.mutedText} border={theme.border} />
        ))}
      </div>
    </section>
  );
}

export function ResourceShelfSection({ section, theme }: { section: Extract<AcceleratorRenderableSection, { kind: "resource_shelf" }>; theme: AcceleratorSectionTheme }) {
  return (
    <section style={{ display: "grid", gap: 18 }}>
      <SectionHeader section={section} theme={theme} />
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {section.resources.map((resource) => (
          <ResourceCard key={`${resource.kind}-${resource.label}`} resource={resource} accent={theme.accent} surfaceAlt={theme.surfaceAlt} text={theme.text} mutedText={theme.mutedText} border={theme.border} />
        ))}
      </div>
    </section>
  );
}
