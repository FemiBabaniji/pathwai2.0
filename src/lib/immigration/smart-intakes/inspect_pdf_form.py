from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

import pikepdf
from lxml import etree


def serialize_xml_packet(packet_bytes: bytes) -> str | None:
    try:
        parsed = etree.fromstring(packet_bytes)
    except Exception:
        return None
    return etree.tostring(parsed, encoding="unicode")


def extract_xfa_packet_from_array(xfa: pikepdf.Array, packet_name: str) -> str | None:
    normalized_target = packet_name.lower()
    for idx in range(0, len(xfa), 2):
      try:
          current_name = str(xfa[idx]).strip().lower()
      except Exception:
          continue
      if current_name != normalized_target or idx + 1 >= len(xfa):
          continue
      try:
          stream = xfa[idx + 1]
          packet_bytes = stream.read_bytes()
      except Exception:
          continue
      return serialize_xml_packet(packet_bytes)
    return None


def extract_xfa_packet_from_stream(stream: pikepdf.Stream, packet_name: str) -> str | None:
    try:
        raw = stream.read_bytes()
    except Exception:
        return None

    text = raw.decode("utf-8", errors="ignore")
    pattern = re.compile(
        rf"(<([A-Za-z0-9:_-]*{re.escape(packet_name)})\b[^>]*>[\s\S]*?</\2>)",
        re.IGNORECASE,
    )
    match = pattern.search(text)
    if not match:
        return None

    snippet = match.group(1).encode("utf-8")
    return serialize_xml_packet(snippet)


def inspect_pdf(source_path: Path) -> dict[str, Any]:
    warnings: list[str] = []
    template_xml: str | None = None
    datasets_xml: str | None = None
    acro_field_names: list[str] = []

    with pikepdf.open(source_path) as pdf:
        root = pdf.Root
        if "/AcroForm" not in root:
            warnings.append("The PDF does not include an AcroForm dictionary.")
            return {
                "template_xml": None,
                "datasets_xml": None,
                "acro_field_names": acro_field_names,
                "warnings": warnings,
            }

        acro_form = root.AcroForm
        if "/Fields" in acro_form:
            try:
                for field in acro_form.Fields:
                    name = getattr(field, "T", None)
                    if name is not None:
                        acro_field_names.append(str(name))
            except Exception:
                warnings.append("The AcroForm field list could not be enumerated.")

        xfa = getattr(acro_form, "XFA", None)
        if isinstance(xfa, pikepdf.Array):
            template_xml = extract_xfa_packet_from_array(xfa, "template")
            datasets_xml = extract_xfa_packet_from_array(xfa, "datasets")
        elif isinstance(xfa, pikepdf.Stream):
            template_xml = extract_xfa_packet_from_stream(xfa, "template")
            datasets_xml = extract_xfa_packet_from_stream(xfa, "datasets")
        elif xfa is None:
            warnings.append("The PDF does not include an XFA payload.")
        else:
            warnings.append("The XFA payload exists, but its PDF object type is unsupported.")

    return {
        "template_xml": template_xml,
        "datasets_xml": datasets_xml,
        "acro_field_names": acro_field_names,
        "warnings": warnings,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    result = inspect_pdf(Path(args.source))
    Path(args.output).write_text(json.dumps(result, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
