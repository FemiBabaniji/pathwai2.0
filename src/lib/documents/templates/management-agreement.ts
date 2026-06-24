/**
 * Management agreement template. The Fife / World Cup demo target.
 * Renders to HTML; the PDF engine converts that HTML to PDF at request time.
 */
import type { DocumentTemplate } from "../types";

export type ManagementAgreementPayload = {
  agreementNumber: string;
  effectiveDate: string;
  termMonths: number;
  operator: {
    legalName: string;
    address: string;
    contactEmail: string;
  };
  owner: {
    legalName: string;
    address: string;
    contactEmail: string;
  };
  property: {
    label: string;
    address: string;
    bedrooms: number | null;
    pmsListingId: string | null;
  };
  commercials: {
    managementFeePercent: number;
    minimumMonthlyFeeMajor: number;
    currency: string;
    payoutCadence: "monthly" | "quarterly";
  };
  jurisdictionLabel: string;
};

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ENTITIES[ch] ?? ch);
}

function formatCurrencyMajor(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

const TEMPLATE_ID = "hospitality-management-agreement";
const TEMPLATE_VERSION = "v1.0.0";

export const managementAgreementTemplate: DocumentTemplate<ManagementAgreementPayload> = {
  id: TEMPLATE_ID,
  version: TEMPLATE_VERSION,
  render(payload) {
    const e = (s: string) => escapeHtml(s);
    const fee = formatCurrencyMajor(
      payload.commercials.minimumMonthlyFeeMajor,
      payload.commercials.currency,
    );
    const propertyMeta = [
      payload.property.bedrooms ? `${payload.property.bedrooms}-bedroom` : null,
      payload.property.pmsListingId ? `PMS listing ${e(payload.property.pmsListingId)}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Management Agreement ${e(payload.agreementNumber)}</title>
  <style>
    @page { size: Letter; margin: 0.75in; }
    body { font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #111; }
    h1 { font-size: 22pt; margin: 0 0 0.5em; }
    h2 { font-size: 14pt; margin: 1.2em 0 0.4em; border-bottom: 1px solid #999; padding-bottom: 0.2em; }
    .meta { color: #555; font-size: 10pt; }
    .parties { display: flex; gap: 1.5em; margin: 1em 0; }
    .party { flex: 1; border: 1px solid #ccc; padding: 0.75em; border-radius: 4px; }
    .party h3 { margin: 0 0 0.3em; font-size: 11pt; }
    .property { background: #f6f6f6; border-radius: 4px; padding: 0.75em; margin: 1em 0; }
    .commercials { background: #fff8e6; border: 1px solid #f0d68c; border-radius: 4px; padding: 0.75em; }
    .signatures { margin-top: 2em; display: flex; gap: 2em; }
    .signature-block { flex: 1; border-top: 1px solid #333; padding-top: 0.5em; min-height: 4em; }
    ol { padding-left: 1.5em; }
  </style>
</head>
<body>
  <header>
    <div class="meta">Agreement ${e(payload.agreementNumber)} · Effective ${e(payload.effectiveDate)} · Jurisdiction ${e(payload.jurisdictionLabel)}</div>
    <h1>Management Agreement</h1>
  </header>

  <section class="parties">
    <div class="party">
      <h3>Operator</h3>
      <div><strong>${e(payload.operator.legalName)}</strong></div>
      <div>${e(payload.operator.address)}</div>
      <div>${e(payload.operator.contactEmail)}</div>
    </div>
    <div class="party">
      <h3>Owner</h3>
      <div><strong>${e(payload.owner.legalName)}</strong></div>
      <div>${e(payload.owner.address)}</div>
      <div>${e(payload.owner.contactEmail)}</div>
    </div>
  </section>

  <section class="property">
    <h2 style="margin-top:0">Subject Property</h2>
    <div><strong>${e(payload.property.label)}</strong></div>
    <div>${e(payload.property.address)}</div>
    ${propertyMeta ? `<div class="meta">${propertyMeta}</div>` : ""}
  </section>

  <section class="commercials">
    <h2 style="margin-top:0">Commercials</h2>
    <ul>
      <li>Management fee: <strong>${(payload.commercials.managementFeePercent * 100).toFixed(2)}%</strong> of net rental revenue</li>
      <li>Minimum monthly fee: <strong>${e(fee)}</strong></li>
      <li>Payout cadence: <strong>${e(payload.commercials.payoutCadence)}</strong></li>
      <li>Term: <strong>${payload.termMonths} months</strong></li>
    </ul>
  </section>

  <section>
    <h2>Terms</h2>
    <ol>
      <li>Operator shall manage the Subject Property in good faith on Owner's behalf, including listing, guest communication, cleaning coordination, and revenue management.</li>
      <li>Owner shall maintain the Subject Property in compliant, lettable condition; Operator shall flag material defects within 5 business days of detection.</li>
      <li>Either party may terminate on 60 days' notice; Operator's accrued fees through the termination date remain payable.</li>
      <li>Disputes shall be resolved in the jurisdiction stated above per its applicable law.</li>
    </ol>
  </section>

  <section class="signatures">
    <div class="signature-block">
      <div>Operator: ${e(payload.operator.legalName)}</div>
      <div class="meta">Signed by: ____________________ Date: __________</div>
    </div>
    <div class="signature-block">
      <div>Owner: ${e(payload.owner.legalName)}</div>
      <div class="meta">Signed by: ____________________ Date: __________</div>
    </div>
  </section>
</body>
</html>`;
  },
};
