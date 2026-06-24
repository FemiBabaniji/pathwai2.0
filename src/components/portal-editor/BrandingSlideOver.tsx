"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BRANDING_ACCENT_SWATCHES,
  BRANDING_BACKGROUND_SWATCHES,
  BRANDING_SURFACE_SWATCHES,
  BRANDING_TEXT_SWATCHES,
  DEFAULT_PORTAL_BRANDING,
  FONT_LABELS,
  sanitizeBranding,
  type DensityKey,
  type FontKey,
  type PortalBranding,
  type PortalBrandingColors,
  type RadiusKey,
} from "@/lib/portal-branding/types";

type Props = {
  open: boolean;
  initial: PortalBranding | null;
  onClose: () => void;
  onSave: (next: PortalBranding) => Promise<void> | void;
};

export function BrandingSlideOver({ open, initial, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<PortalBranding>(() => sanitizeBranding(initial));
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState<"primary" | "customer" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(sanitizeBranding(initial));
    setError(null);
  }, [initial, open]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(sanitizeBranding(initial)),
    [draft, initial],
  );

  if (!open) return null;

  const patchColor = (key: keyof PortalBrandingColors, value: string) => {
    setDraft((current) => ({ ...current, colors: { ...current.colors, [key]: value } }));
  };

  const patchFont = (key: "heading" | "body", value: FontKey) => {
    setDraft((current) => ({ ...current, fonts: { ...current.fonts, [key]: value } }));
  };

  const uploadLogo = async (side: "primary" | "customer", file: File) => {
    try {
      setLogoUploading(side);
      setError(null);
      const form = new FormData();
      form.append("file", file);
      form.append("purpose", side === "primary" ? "tenant_logo" : "customer_logo");
      const res = await fetch("/api/portal-branding/upload", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      const data = await res.json() as { url?: string };
      if (!data.url) throw new Error("Upload response missing url");
      setDraft((current) => (side === "primary"
        ? { ...current, logoUrl: data.url ?? null }
        : { ...current, customerLogoUrl: data.url ?? null }
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLogoUploading(null);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      await onSave(draft);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => setDraft(DEFAULT_PORTAL_BRANDING);

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(17,17,27,0.28)",
          zIndex: 900,
        }}
      />
      <aside
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: 400,
          maxWidth: "100vw",
          background: "#fff",
          borderLeft: "1px solid rgba(17,17,17,0.1)",
          zIndex: 901,
          padding: "20px 22px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          fontFamily: "'DM Sans', system-ui, sans-serif",
        }}
      >
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "#888", fontFamily: "'DM Mono', monospace" }}>
              Branding
            </div>
            <h2 style={{ margin: "2px 0 0", fontSize: 18, letterSpacing: "-0.01em", fontWeight: 540 }}>
              Template visual identity
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close branding"
            style={{
              border: "none",
              background: "transparent",
              color: "#555",
              fontSize: 20,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </header>

        <Section title="Logos">
          <LogoField
            label="Tenant mark"
            value={draft.logoUrl}
            uploading={logoUploading === "primary"}
            onChange={(file) => void uploadLogo("primary", file)}
            onClear={() => setDraft((current) => ({ ...current, logoUrl: null }))}
          />
          <LogoField
            label="Customer mark"
            value={draft.customerLogoUrl}
            uploading={logoUploading === "customer"}
            onChange={(file) => void uploadLogo("customer", file)}
            onClear={() => setDraft((current) => ({ ...current, customerLogoUrl: null }))}
          />
        </Section>

        <Section title="Colors">
          <ColorRow
            label="Accent"
            value={draft.colors.accent}
            swatches={BRANDING_ACCENT_SWATCHES}
            onChange={(v) => patchColor("accent", v)}
          />
          <ColorRow
            label="Surface"
            value={draft.colors.surface}
            swatches={BRANDING_SURFACE_SWATCHES}
            onChange={(v) => patchColor("surface", v)}
          />
          <ColorRow
            label="Background"
            value={draft.colors.background}
            swatches={BRANDING_BACKGROUND_SWATCHES}
            onChange={(v) => patchColor("background", v)}
          />
          <ColorRow
            label="Text"
            value={draft.colors.text}
            swatches={BRANDING_TEXT_SWATCHES}
            onChange={(v) => patchColor("text", v)}
          />
        </Section>

        <Section title="Typography">
          <FontRow
            label="Heading"
            value={draft.fonts.heading}
            onChange={(v) => patchFont("heading", v)}
          />
          <FontRow
            label="Body"
            value={draft.fonts.body}
            onChange={(v) => patchFont("body", v)}
          />
        </Section>

        <Section title="Layout">
          <ChoiceRow
            label="Corner radius"
            value={draft.radius}
            options={[
              { key: "tight", label: "Tight" },
              { key: "normal", label: "Normal" },
              { key: "loose", label: "Loose" },
            ]}
            onChange={(v) => setDraft((current) => ({ ...current, radius: v as RadiusKey }))}
          />
          <ChoiceRow
            label="Density"
            value={draft.density}
            options={[
              { key: "tight", label: "Tight" },
              { key: "normal", label: "Normal" },
              { key: "loose", label: "Loose" },
            ]}
            onChange={(v) => setDraft((current) => ({ ...current, density: v as DensityKey }))}
          />
        </Section>

        {error ? (
          <div style={{ fontSize: 12, color: "#a23a3a" }}>{error}</div>
        ) : null}

        <footer style={{ display: "flex", gap: 8, justifyContent: "space-between", marginTop: "auto", paddingTop: 12 }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              border: "1px solid rgba(17,17,17,0.1)",
              background: "#fff",
              color: "#5f5e5a",
              borderRadius: 999,
              padding: "8px 12px",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Reset to default
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                border: "1px solid rgba(17,17,17,0.1)",
                background: "#fff",
                color: "#2c2c2a",
                borderRadius: 999,
                padding: "8px 14px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!isDirty || saving}
              style={{
                border: "1px solid #1f1f23",
                background: "#1f1f23",
                color: "#fff",
                borderRadius: 999,
                padding: "8px 14px",
                fontSize: 12,
                cursor: saving ? "wait" : "pointer",
                opacity: isDirty && !saving ? 1 : 0.6,
              }}
            >
              {saving ? "Saving…" : "Save branding"}
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "grid", gap: 10 }}>
      <div style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "#888", fontFamily: "'DM Mono', monospace" }}>
        {title}
      </div>
      <div style={{ display: "grid", gap: 10 }}>{children}</div>
    </section>
  );
}

function LogoField({
  label,
  value,
  uploading,
  onChange,
  onClear,
}: {
  label: string;
  value: string | null;
  uploading: boolean;
  onChange: (file: File) => void;
  onClear: () => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 10,
          border: "1px solid rgba(17,17,17,0.08)",
          background: "#fafaf7",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} style={{ maxWidth: "100%", maxHeight: "100%" }} />
        ) : (
          <span style={{ fontSize: 10, color: "#888", fontFamily: "'DM Mono', monospace" }}>—</span>
        )}
      </div>
      <div style={{ display: "grid", gap: 4, flex: 1 }}>
        <div style={{ fontSize: 12, color: "#2c2c2a" }}>{label}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <label
            style={{
              border: "1px solid rgba(17,17,17,0.1)",
              padding: "4px 9px",
              borderRadius: 999,
              fontSize: 11,
              color: "#2c2c2a",
              cursor: uploading ? "wait" : "pointer",
              opacity: uploading ? 0.6 : 1,
            }}
          >
            {uploading ? "Uploading…" : value ? "Replace" : "Upload"}
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onChange(file);
                e.target.value = "";
              }}
            />
          </label>
          {value ? (
            <button
              type="button"
              onClick={onClear}
              style={{
                border: "1px solid rgba(17,17,17,0.1)",
                background: "#fff",
                padding: "4px 9px",
                borderRadius: 999,
                fontSize: 11,
                color: "#5f5e5a",
                cursor: "pointer",
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  swatches,
  onChange,
}: {
  label: string;
  value: string;
  swatches: string[];
  onChange: (next: string) => void;
}) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={{ fontSize: 12, color: "#2c2c2a" }}>{label}</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: 92,
            border: "1px solid rgba(17,17,17,0.1)",
            padding: "4px 8px",
            borderRadius: 6,
            fontSize: 11.5,
            fontFamily: "'DM Mono', monospace",
            color: "#2c2c2a",
            textAlign: "right",
          }}
        />
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {swatches.map((swatch) => {
          const active = swatch.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => onChange(swatch)}
              aria-label={swatch}
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                border: active ? "2px solid #1f1f23" : "1px solid rgba(17,17,17,0.15)",
                background: swatch,
                cursor: "pointer",
                padding: 0,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function FontRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: FontKey;
  onChange: (next: FontKey) => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <span style={{ fontSize: 12, color: "#2c2c2a" }}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as FontKey)}
        style={{
          border: "1px solid rgba(17,17,17,0.1)",
          padding: "5px 8px",
          borderRadius: 6,
          fontSize: 12,
          background: "#fff",
          minWidth: 150,
        }}
      >
        {(Object.keys(FONT_LABELS) as FontKey[]).map((key) => (
          <option key={key} value={key}>
            {FONT_LABELS[key].label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ChoiceRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ key: string; label: string }>;
  onChange: (next: string) => void;
}) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <span style={{ fontSize: 12, color: "#2c2c2a" }}>{label}</span>
      <div style={{ display: "flex", gap: 6 }}>
        {options.map((opt) => {
          const active = opt.key === value;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChange(opt.key)}
              style={{
                border: active ? "1px solid #1f1f23" : "1px solid rgba(17,17,17,0.1)",
                background: active ? "#1f1f23" : "#fff",
                color: active ? "#fff" : "#2c2c2a",
                padding: "5px 10px",
                borderRadius: 999,
                fontSize: 11.5,
                cursor: "pointer",
                flex: 1,
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
