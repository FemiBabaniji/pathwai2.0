"use client";

import Link from "next/link";
import { useC } from "@/hooks/useC";
import { ControlTile, ControlTileHeader } from "./ControlTile";
import { SectionIndexLabel } from "./SectionIndexLabel";

type ActionStripItem = {
  index: string;
  label: string;
  value: number;
  detail: string;
  href: string;
  status?: string;
  tone?: "default" | "healthy" | "warning" | "blocked" | "muted";
};

export function ActionStrip({ items }: { items: ActionStripItem[] }) {
  const C = useC();

  return (
    <>
      {items.map((item) => (
        <Link key={`${item.index}-${item.label}`} href={item.href} style={{ textDecoration: "none" }}>
          {(() => {
            const palette = {
              default: { background: C.bg, border: C.sep, badge: C.void, color: C.t1, sub: C.t4 },
              healthy: { background: C.bg, border: C.sep, badge: "#eef4ee", color: "#2f4934", sub: "#6b756e" },
              warning: { background: C.bg, border: C.sep, badge: "#f7f0e6", color: "#6f532b", sub: "#7f7b73" },
              blocked: { background: C.bg, border: C.sep, badge: "#f6eaea", color: "#7a3838", sub: "#7f7b73" },
              muted: { background: C.bg, border: C.sep, badge: C.void, color: C.t1, sub: C.t4 },
            }[item.tone ?? "default"];

            return (
          <ControlTile
            style={{
              display: "grid",
              gap: 10,
              height: "100%",
              minHeight: 108,
              background: palette.background,
              borderColor: palette.border,
              padding: 14,
            }}
          >
            <ControlTileHeader>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <SectionIndexLabel>
                  {item.index} {item.label}
                </SectionIndexLabel>
                {item.status ? (
                  <span
                    style={{
                      borderRadius: 999,
                      padding: "4px 8px",
                      background: palette.badge,
                      fontSize: 10,
                      lineHeight: 1,
                      color: palette.color,
                      letterSpacing: ".04em",
                      textTransform: "uppercase",
                    }}
                  >
                    {item.status}
                  </span>
                ) : null}
              </div>
              <div style={{ fontSize: 24, lineHeight: 1, letterSpacing: "-0.04em", color: C.t1, fontWeight: 500 }}>
                {item.value}
              </div>
            </ControlTileHeader>
            <div style={{ fontSize: 11, lineHeight: 1.45, color: palette.sub, maxWidth: 220 }}>{item.detail}</div>
          </ControlTile>
            );
          })()}
        </Link>
      ))}
    </>
  );
}
