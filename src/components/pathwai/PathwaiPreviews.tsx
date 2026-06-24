"use client";

import { motion } from "framer-motion";
import { Check, Search, Sparkles, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { pathwaiStyle as PATHWAI_STYLE } from "@/lib/design-system/pathwai";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { PathwaiFrame } from "./PathwaiPrimitives";

export type FounderScene = {
  founderName: string;
  founderRole: string;
  startupName: string;
  cohort: string;
  stage: string;
  industry: string;
  traction: string;
  ask: string;
  introNeed: string;
  completeness: number;
  missing: string[];
  outdated: string[];
  suggestion: string;
  query: string;
  matches: Array<{
    label: string;
    body: string;
    tone: "blue" | "mint" | "amber";
  }>;
  queue: Array<[string, string]>;
};

const PATHWAI_PALETTE = PATHWAI_STYLE.palette;

type FounderFlowPreviewProps = {
  scenes: FounderScene[];
};

export function FounderFlowPreview({
  scenes,
}: FounderFlowPreviewProps) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const [sceneIndex, setSceneIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSceneIndex((value) => (value + 1) % scenes.length);
    }, 6200);

    return () => window.clearInterval(interval);
  }, [scenes.length]);

  const scene = scenes[sceneIndex];
  const firstName = scene.founderName.split(/\s+/g)[0];
  const signalRows = [
    ["Founder role", scene.founderRole],
    ["Venture stage", scene.stage],
    ["Current ask", scene.ask],
  ] as const;
  const bottomCards = [
    {
      label: "Profile signal",
      body: `Founder is now ${scene.stage.toLowerCase()} and wants ${scene.ask.toLowerCase()}.`,
      highlight: scene.ask,
    },
    {
      label: "Operator cue",
      body: `Best next intro path: ${scene.introNeed.toLowerCase()}.`,
      highlight: scene.introNeed,
    },
  ];

  return (
    <PathwaiFrame
      style={{
        padding: isMobile ? 14 : 18,
        background: PATHWAI_PALETTE.surface,
        minHeight: isMobile ? undefined : 560,
      }}
    >
      <motion.div
        key={scene.startupName}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        style={{ display: "grid", gap: 16 }}
      >
        <div style={{ position: "relative", paddingTop: isMobile ? 18 : 24 }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: isMobile ? 12 : 18,
              padding: isMobile ? "8px 10px" : "10px 14px",
              background: PATHWAI_PALETTE.surfaceSoft,
              border: `1px solid ${PATHWAI_PALETTE.border}`,
              borderRadius: 4,
              color: PATHWAI_PALETTE.text,
              ...T.sectionEyebrow,
            }}
          >
            Living founder network
          </div>

          <div
            style={{
              border: `1px dashed ${PATHWAI_PALETTE.borderStrong}`,
              borderRadius: 6,
              padding: isMobile ? "30px 12px 14px" : "34px 18px 18px",
              background: PATHWAI_PALETTE.canvas,
              display: "grid",
              gap: 10,
            }}
          >
            {signalRows.map(([label, value], index) => (
              <div
                key={label}
                style={{
                  border: `1px solid ${PATHWAI_PALETTE.border}`,
                  borderRadius: 6,
                  background: PATHWAI_PALETTE.surfaceSoft,
                  padding: isMobile ? "12px 12px" : "14px 16px",
                  display: "grid",
                  gridTemplateColumns: "42px minmax(0, 1fr)",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 4,
                    background:
                      index === 0
                        ? PATHWAI_PALETTE.surfaceMuted
                        : index === 1
                          ? PATHWAI_PALETTE.lavenderSoft
                          : PATHWAI_PALETTE.amberSoft,
                    border: `1px solid ${PATHWAI_PALETTE.border}`,
                    display: "grid",
                    placeItems: "center",
                    color: PATHWAI_PALETTE.textSoft,
                    ...T.sectionEyebrow,
                  }}
                >
                  0{index + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: PATHWAI_PALETTE.textSoft, ...T.sectionEyebrow }}>
                    {label}
                  </div>
                  <div style={{ marginTop: 5, color: PATHWAI_PALETTE.text, ...T.cardBody }}>
                    {value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
            gap: 12,
          }}
        >
          {[
            "Intake becomes a structured founder record",
            "That record powers search, support, and matching",
          ].map((item) => (
            <div
              key={item}
              style={{
                padding: isMobile ? "10px 12px" : "12px 14px",
                border: `1px solid ${PATHWAI_PALETTE.border}`,
                borderRadius: 4,
                background: PATHWAI_PALETTE.surfaceSoft,
                color: PATHWAI_PALETTE.text,
                ...T.sectionEyebrow,
              }}
            >
              {item}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 0.94fr) minmax(220px, 1.06fr)",
            gap: 12,
            alignItems: "start",
          }}
        >
          <div
            style={{
              overflow: "hidden",
              borderRadius: 6,
              border: `1px solid ${PATHWAI_PALETTE.borderStrong}`,
              background: PATHWAI_PALETTE.surfaceDark,
            }}
          >
            <div
              style={{
                padding: "12px 14px",
                borderBottom: `1px solid rgba(255,255,255,0.08)`,
                color: "rgba(255,252,248,0.7)",
                ...T.sectionEyebrow,
              }}
            >
              Founder update preview
            </div>
            <div style={{ background: PATHWAI_PALETTE.lavenderSoft, padding: isMobile ? "14px 14px" : "16px 16px" }}>
              <div style={{ color: PATHWAI_PALETTE.textSoft, ...T.sectionEyebrow }}>
                AI suggested refresh
              </div>
              <div style={{ marginTop: 10, color: PATHWAI_PALETTE.text, ...T.cardBody, lineHeight: 1.62 }}>
                Hi {firstName}, we noticed that {scene.traction.toLowerCase()} and your profile is still missing{" "}
                {scene.missing[0].toLowerCase()}. Confirm the update below and your portfolio stays current.
              </div>
              <div
                style={{
                  marginTop: 12,
                  padding: "10px 12px",
                  border: `1px solid ${PATHWAI_PALETTE.border}`,
                  borderRadius: 4,
                  background: "rgba(255,255,255,0.64)",
                  color: PATHWAI_PALETTE.text,
                  ...T.cardBody,
                  lineHeight: 1.56,
                }}
              >
                {scene.suggestion}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {bottomCards.map((card) => (
              <div
                key={card.label}
                style={{
                  borderRadius: 6,
                  border: `1px solid ${PATHWAI_PALETTE.borderStrong}`,
                  background: PATHWAI_PALETTE.surfaceDark,
                  color: PATHWAI_PALETTE.surfaceSoft,
                  padding: "14px 16px",
                }}
              >
                <div style={{ color: "rgba(255,252,248,0.52)", ...T.sectionEyebrow }}>
                  {card.label}
                </div>
                <div style={{ marginTop: 12, ...T.cardBody, lineHeight: 1.65 }}>
                  {card.body.split(card.highlight).length > 1 ? (
                    <>
                      {card.body.split(card.highlight)[0]}
                      <span
                        style={{
                          display: "inline-block",
                          padding: "0 3px",
                          background: PATHWAI_PALETTE.greenSoft,
                          color: PATHWAI_PALETTE.text,
                        }}
                      >
                        {card.highlight}
                      </span>
                      {card.body.split(card.highlight)[1]}
                    </>
                  ) : (
                    card.body
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </PathwaiFrame>
  );
}

export function PathwaiOperatorBrowserPreview() {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <PathwaiFrame
      style={{
        overflow: "hidden",
        borderRadius: 6,
        background: PATHWAI_PALETTE.surfaceSoft,
      }}
    >
      <div style={{ padding: isMobile ? "12px 14px" : "14px 18px", borderBottom: `1px solid ${PATHWAI_PALETTE.border}`, display: "flex", alignItems: "center", gap: 12, background: PATHWAI_PALETTE.surfaceSoft }}>
        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f56" }} />
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ffbd2e" }} />
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#27c93f" }} />
        </div>
        <div style={{ flex: 1, textAlign: "center", fontSize: 12, color: PATHWAI_PALETTE.textSoft }}>
          pathwai.coarray.app/network
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "250px minmax(0, 1fr)",
          gap: 0,
          minHeight: isMobile ? undefined : 680,
        }}
      >
        <div style={{ background: PATHWAI_PALETTE.surfaceMuted, borderRight: isMobile ? "none" : `1px solid ${PATHWAI_PALETTE.border}`, padding: isMobile ? 16 : 18 }}>
          <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: PATHWAI_PALETTE.textSoft, marginBottom: 16 }}>
            Community graph
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {[
              ["Current founders", "84"],
              ["Profiles needing refresh", "12"],
              ["Fundraising now", "9"],
              ["Dormant members", "4"],
            ].map(([label, value]) => (
              <div key={label} style={{ borderRadius: 6, border: `1px solid ${PATHWAI_PALETTE.border}`, background: PATHWAI_PALETTE.surfaceSoft, padding: "14px 14px" }}>
                <div style={{ fontSize: 11, color: PATHWAI_PALETTE.textSoft }}>{label}</div>
                <div style={{ marginTop: 6, fontSize: 26, lineHeight: 1, fontWeight: 500, letterSpacing: "-.04em", color: PATHWAI_PALETTE.text }}>{value}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 18, borderRadius: 6, border: `1px solid ${PATHWAI_PALETTE.border}`, background: PATHWAI_PALETTE.surfaceSoft, padding: "14px 14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <Users size={14} color={PATHWAI_PALETTE.plum} />
              <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: PATHWAI_PALETTE.textSoft }}>
                Saved views
              </div>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {["Fundraising founders", "Fintech cohort", "Needs customer intros", "Quiet for 30+ days"].map((item) => (
                <div key={item} style={{ fontSize: 12, color: PATHWAI_PALETTE.text }}>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: isMobile ? 16 : 22, display: "grid", gap: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
              <div style={{ fontSize: 12, color: PATHWAI_PALETTE.textSoft }}>Search and match across the whole network</div>
              <div
                style={{
                  borderRadius: 6,
                  border: `1px solid ${PATHWAI_PALETTE.border}`,
                  background: PATHWAI_PALETTE.surfaceSoft,
                  padding: "13px 14px",
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                }}
              >
                <Search size={16} color={PATHWAI_PALETTE.textSoft} />
                <div style={{ fontSize: 13, color: PATHWAI_PALETTE.text }}>Founders in fintech who need customer introductions</div>
              </div>
            </div>
            <div
              style={{
                padding: "6px 8px",
                border: `1px solid ${PATHWAI_PALETTE.border}`,
                borderRadius: 3,
                background: PATHWAI_PALETTE.greenSoft,
                color: PATHWAI_PALETTE.text,
                ...T.sectionEyebrow,
              }}
            >
              Live operator view
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1.15fr) minmax(320px, 0.85fr)", gap: 16 }}>
            <div style={{ display: "grid", gap: 14 }}>
              {[
                {
                  name: "Tiana Grant",
                  company: "FinBridge",
                  body: "Fundraising in Chicago, looking for pilot customers and community-bank introductions.",
                  tags: ["FinTech", "Pre-seed", "Needs intros"],
                },
                {
                  name: "Jordan Taylor",
                  company: "HealthStack",
                  body: "Strong founder story but profile is stale. Last update was 37 days ago and partner asks are missing.",
                  tags: ["Health", "Needs refresh", "Dormant risk"],
                },
                {
                  name: "Fatima Ahmed",
                  company: "SolarLoop",
                  body: "Recently updated traction and open to strategic partners. Good candidate for climate cohort intros.",
                  tags: ["Climate", "Updated", "Partnership-ready"],
                },
              ].map((item, index) => (
                <div key={item.name} style={{ borderRadius: 6, border: `1px solid ${PATHWAI_PALETTE.border}`, background: PATHWAI_PALETTE.surfaceSoft, padding: "18px 18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 500, color: PATHWAI_PALETTE.text }}>
                        {item.name} · {item.company}
                      </div>
                      <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.65, color: PATHWAI_PALETTE.textMuted }}>{item.body}</div>
                    </div>
                    <div
                      style={{
                        padding: "6px 8px",
                        border: `1px solid ${PATHWAI_PALETTE.border}`,
                        borderRadius: 3,
                        background: index === 1 ? PATHWAI_PALETTE.amberSoft : index === 2 ? PATHWAI_PALETTE.greenSoft : PATHWAI_PALETTE.lavenderSoft,
                        color: PATHWAI_PALETTE.text,
                        ...T.sectionEyebrow,
                      }}
                    >
                      {index === 1 ? "Needs update" : index === 2 ? "Ready to intro" : "Strong match"}
                    </div>
                  </div>
                  <div style={{ marginTop: 14, color: PATHWAI_PALETTE.textSoft, ...T.sectionEyebrow }}>
                    {item.tags.join("  ·  ")}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ borderRadius: 6, border: `1px solid ${PATHWAI_PALETTE.border}`, background: PATHWAI_PALETTE.surfaceSoft, padding: "18px 18px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Sparkles size={15} color={PATHWAI_PALETTE.sage} />
                  <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: PATHWAI_PALETTE.textSoft }}>
                    Suggested automations
                  </div>
                </div>
                <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                  {[
                    "Ask Tiana to confirm fundraising status before investor office hours.",
                    "Prompt Jordan to refresh traction, asks, and partner goals.",
                    "Generate an operator shortlist for climate partnership intros.",
                  ].map((item) => (
                    <div key={item} style={{ display: "flex", gap: 10, fontSize: 12.5, lineHeight: 1.55, color: PATHWAI_PALETTE.text }}>
                      <Check size={14} color={PATHWAI_PALETTE.sage} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ borderRadius: 6, border: `1px solid ${PATHWAI_PALETTE.border}`, background: PATHWAI_PALETTE.surfaceSoft, padding: "18px 18px" }}>
                <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: PATHWAI_PALETTE.textSoft, marginBottom: 12 }}>
                  Reporting snapshot
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  {[
                    ["Profiles above 80% completeness", "56 founders"],
                    ["Founders requesting investor intros", "14 founders"],
                    ["Profiles updated this week", "27 founders"],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 12.5, color: PATHWAI_PALETTE.textMuted }}>
                      <span>{label}</span>
                      <span style={{ color: PATHWAI_PALETTE.text, fontWeight: 500 }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PathwaiFrame>
  );
}
