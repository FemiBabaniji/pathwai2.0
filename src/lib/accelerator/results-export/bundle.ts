import type { DocumentBundle } from "@/lib/documents/types";
import {
  createTextBundleFile,
  buildDocumentBundleMetadata,
} from "@/lib/documents/binary";
import { buildAcceleratorPortfolioPacketContext } from "@/lib/accelerator/assistant/portfolio-assistant-packet-context";
import type {
  AcceleratorResultsExportMember,
  AcceleratorResultsExportTemplatePayload,
} from "./types";

export function buildAcceleratorFounderOnePagerBundle(
  payload: AcceleratorResultsExportTemplatePayload,
): DocumentBundle {
  const memberFiles = payload.members.flatMap((member, index) => {
    const folder = buildMemberFolder(index, member);
    const dataPack = member.runtime.publishedSnapshot.portalDataPack;
    const ledger = member.runtime.publishedSnapshot.portalLedger ?? null;

    return [
      createTextBundleFile({
        path: `${folder}/data-pack.json`,
        text: JSON.stringify(dataPack, null, 2),
      }),
      createTextBundleFile({
        path: `${folder}/ledger.json`,
        text: JSON.stringify(ledger, null, 2),
      }),
    ];
  });
  const promptFile = createTextBundleFile({
    path: "prompt.md",
    text: buildFounderOnePagerPrompt(payload.members),
  });
  const canonBankFile = createTextBundleFile({
    path: "canon-bank.json",
    text: JSON.stringify(buildCanonBank(payload), null, 2),
  });
  const generatorFile = createTextBundleFile({
    path: "generate_flyer.py",
    text: buildFlyerGeneratorScript(),
  });
  const contentFiles = [
    promptFile,
    canonBankFile,
    generatorFile,
    ...memberFiles,
  ];
  const manifestFile = createTextBundleFile({
    path: "manifest.json",
    text: JSON.stringify({
      generatedAt: payload.generatedAt,
      documentType: payload.documentType,
      members: payload.members.map((member, index) => ({
        order: index + 1,
        portalId: member.portalId,
        memberSlug: member.memberSlug,
        folder: buildMemberFolder(index, member),
      })),
      files: buildDocumentBundleMetadata({
        files: contentFiles,
      }).files,
    }, null, 2),
  });

  return {
    files: [
      promptFile,
      canonBankFile,
      manifestFile,
      generatorFile,
      ...memberFiles,
    ],
  };
}

function buildCanonBank(payload: AcceleratorResultsExportTemplatePayload) {
  return {
    generatedAt: payload.generatedAt,
    tenantId: payload.tenantId,
    tenantSlug: payload.tenantSlug,
    documentType: payload.documentType,
    members: payload.members.map((member, index) => {
      const dataPack = member.runtime.publishedSnapshot.portalDataPack;
      return {
        order: index + 1,
        portalId: member.portalId,
        memberSlug: member.memberSlug,
        founderName: member.founderName,
        startupName: member.startupName,
        summary: buildAcceleratorPortfolioPacketContext(dataPack, {
          includeLedger: false,
        }),
      };
    }),
  };
}

function buildFounderOnePagerPrompt(members: readonly AcceleratorResultsExportMember[]) {
  return [
    "# BFN founder flyer export",
    "",
    "You are generating a single BFN one-page flyer PDF for the selected founders.",
    "The flyer must list the selected founders and describe each founder's startup.",
    `Selected member count: ${members.length}.`,
    "Preserve the input order from manifest.json and canon-bank.json exactly.",
    "Do not rank, sort, score, or compare founders against each other.",
    "Do not create one page per founder, a cover page, an appendix, or request-by-request sections.",
    "Generation command:",
    "- After unpacking the archive, run `python bundle/generate_flyer.py` from the directory that contains the bundle folder.",
    "- The script reads bundle/canon-bank.json and bundle/members/*/data-pack.json, then writes export.pdf.",
    "- Return that generated export.pdf file as the only downloadable artifact.",
    "Output format requirements:",
    "- Produce PDF output only as one polished, print-ready flyer.",
    "- Return exactly one PDF artifact.",
    "- Keep the layout to a single page whenever possible; use compact founder cards when several members are selected.",
    "- Include a clear BFN headline, then one entry per selected founder with founder name, startup name, and a concise startup description.",
    "",
    "Source files:",
    "- Use generate_flyer.py as the required renderer.",
    "- Read canon-bank.json for the ordered member roster and quick canonical summaries.",
    "- Read manifest.json for the file map.",
    "- For each member folder, use data-pack.json as the primary source of truth.",
    "- Use ledger.json only as supporting recency/provenance context where helpful.",
    "",
    "Writing rules for each founder entry:",
    "- Keep the member scoped to their own data only.",
    "- Stay factual and source-grounded.",
    "- Highlight founder identity, startup overview, traction, goals, and current support asks when present.",
    "- Prefer short, flyer-ready sentences over long report prose.",
    "- Avoid inventing missing details.",
  ].join("\n");
}

function buildMemberFolder(index: number, member: AcceleratorResultsExportMember) {
  return `members/${String(index + 1).padStart(2, "0")}-${slugify(member.memberSlug || member.startupName)}`;
}

// eslint-disable-next-line max-lines-per-function -- The function stores a self-contained Python renderer shipped inside the Claude bundle.
function buildFlyerGeneratorScript() {
  return String.raw`#!/usr/bin/env python3
import json
import re
import textwrap
from pathlib import Path

PAGE_WIDTH = 612
PAGE_HEIGHT = 792
MARGIN = 48


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def first_text(*values):
    for value in values:
        if isinstance(value, str) and value.strip():
            return " ".join(value.split())
    return ""


def compact_list(values, limit=3):
    if not isinstance(values, list):
        return []
    out = []
    for value in values:
        if isinstance(value, str) and value.strip():
            out.append(" ".join(value.split()))
        if len(out) >= limit:
            break
    return out


def escape_pdf_text(value):
    return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def text_commands(text, x, y, size=10, font="F1"):
    return f"BT /{font} {size} Tf {x:.2f} {y:.2f} Td ({escape_pdf_text(text)}) Tj ET"


def rect_command(x, y, width, height):
    return f"{x:.2f} {y:.2f} {width:.2f} {height:.2f} re S"


def wrap(value, width):
    return textwrap.wrap(" ".join(value.split()), width=width, break_long_words=False, break_on_hyphens=False)


def member_description(data_pack, canon_summary):
    startup = data_pack.get("startup") or {}
    pitch = data_pack.get("pitch") or {}
    traction = data_pack.get("traction") or {}
    networking = data_pack.get("networking") or {}
    program = data_pack.get("program") or {}
    description = first_text(
        startup.get("oneLiner"),
        startup.get("overview"),
        pitch.get("summary"),
        canon_summary,
    )
    if not description:
        description = "Founder profile is available in the BFN workspace."
    facts = []
    industries = compact_list(startup.get("industries"), 2)
    if industries:
        facts.append("Sector: " + ", ".join(industries))
    traction_items = compact_list(traction.get("highlights") or traction.get("metrics"), 2)
    if traction_items:
        facts.append("Traction: " + "; ".join(traction_items))
    goals = compact_list(program.get("goals"), 2)
    asks = compact_list(networking.get("supportAreas") or networking.get("openTo"), 2)
    if goals:
        facts.append("Goals: " + "; ".join(goals))
    elif asks:
        facts.append("Looking for: " + "; ".join(asks))
    return description, facts[:2]


def build_members(bundle_dir):
    canon = read_json(bundle_dir / "canon-bank.json")
    manifest = read_json(bundle_dir / "manifest.json")
    canon_by_portal = {entry.get("portalId"): entry for entry in canon.get("members", [])}
    members = []
    for entry in manifest.get("members", []):
        folder = bundle_dir / entry["folder"]
        data_pack = read_json(folder / "data-pack.json")
        canon_entry = canon_by_portal.get(entry.get("portalId"), {})
        founder = first_text(canon_entry.get("founderName"), (data_pack.get("founder") or {}).get("name"), "Founder")
        startup = first_text(canon_entry.get("startupName"), (data_pack.get("startup") or {}).get("name"), "Startup")
        description, facts = member_description(data_pack, canon_entry.get("summary", ""))
        members.append({
            "founder": founder,
            "startup": startup,
            "description": description,
            "facts": facts,
        })
    return members


def make_pdf(lines):
    content = "\n".join(lines).encode("latin-1", errors="replace")
    objects = []
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objects.append(b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
    objects.append(b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
    objects.append(f"<< /Length {len(content)} >>\nstream\n".encode("ascii") + content + b"\nendstream")

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode("ascii"))
        pdf.extend(obj)
        pdf.extend(b"\nendobj\n")
    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii"))
    return bytes(pdf)


def main():
    bundle_dir = Path(__file__).resolve().parent
    members = build_members(bundle_dir)
    lines = []
    y = PAGE_HEIGHT - MARGIN
    lines.append(text_commands("BFN Founder Flyer", MARGIN, y, 22, "F2"))
    y -= 20
    lines.append(text_commands("Selected founders and startups", MARGIN, y, 10, "F1"))
    y -= 24
    if not members:
        lines.append(text_commands("No selected founders were provided.", MARGIN, y, 12, "F1"))
    card_height = max(94, min(150, (y - MARGIN) / max(len(members), 1) - 10))
    for index, member in enumerate(members, start=1):
        if y - card_height < MARGIN:
            break
        top = y
        lines.append(rect_command(MARGIN, top - card_height, PAGE_WIDTH - (MARGIN * 2), card_height))
        lines.append(text_commands(f"{index}. {member['founder']}", MARGIN + 14, top - 22, 13, "F2"))
        lines.append(text_commands(member["startup"], MARGIN + 14, top - 38, 11, "F2"))
        text_y = top - 56
        for wrapped in wrap(member["description"], 78)[:3]:
            lines.append(text_commands(wrapped, MARGIN + 14, text_y, 9, "F1"))
            text_y -= 12
        for fact in member["facts"][:2]:
            for wrapped in wrap(fact, 76)[:1]:
                lines.append(text_commands(wrapped, MARGIN + 14, text_y, 8, "F1"))
                text_y -= 11
        y -= card_height + 10
    lines.append(text_commands("Generated from BFN founder workspace data.", MARGIN, 24, 8, "F1"))
    Path("export.pdf").write_bytes(make_pdf(lines))
    print("Created export.pdf")


if __name__ == "__main__":
    main()
`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    || "member";
}
