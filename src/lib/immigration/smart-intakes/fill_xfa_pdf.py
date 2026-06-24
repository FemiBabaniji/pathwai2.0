#!/usr/bin/env python3
import argparse
import json
import re
from typing import Any, Dict, List, Optional, Tuple

from lxml import etree
import pikepdf

XFA_DATASETS_NAMESPACE = "http://www.xfa.org/schema/xfa-data/1.0/"


def read_json(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def detect_xml_encoding(raw: bytes) -> Tuple[str, bool]:
    if raw.startswith(b"\xfe\xff"):
        return ("utf-16be", True)
    if raw.startswith(b"\xff\xfe"):
        return ("utf-16le", True)
    if raw.startswith(b"\xef\xbb\xbf"):
        return ("utf-8", True)

    probe = raw[:256].decode("utf-8", errors="ignore")
    declared = re.search(r'encoding=["\']([^"\']+)["\']', probe, re.IGNORECASE)
    if declared:
        value = declared.group(1).lower()
        if value in ("utf-16", "utf-16le"):
            return ("utf-16le", False)
        if value == "utf-16be":
            return ("utf-16be", False)

    return ("utf-8", False)


def decode_xml(raw: bytes) -> Tuple[str, bool, str]:
    encoding, has_bom = detect_xml_encoding(raw)
    payload = raw
    if has_bom:
        if encoding == "utf-8":
            payload = raw[3:]
        else:
            payload = raw[2:]

    if encoding == "utf-16be":
        payload = payload.decode("utf-16be").encode("utf-16le")
        return (encoding, has_bom, payload.decode("utf-16le"))

    return (encoding, has_bom, payload.decode("utf-8" if encoding == "utf-8" else "utf-16le"))


def encode_xml(text: str, encoding: str, has_bom: bool) -> bytes:
    if encoding == "utf-16be":
        payload = text.encode("utf-16be")
        return (b"\xfe\xff" + payload) if has_bom else payload
    if encoding == "utf-16le":
        payload = text.encode("utf-16le")
        return (b"\xff\xfe" + payload) if has_bom else payload
    payload = text.encode("utf-8")
    return (b"\xef\xbb\xbf" + payload) if has_bom else payload


def normalize_dataset_segments(dataset_path: str) -> List[Tuple[str, int]]:
    normalized = re.sub(r"^\$record/?", "", dataset_path, flags=re.IGNORECASE)
    normalized = re.sub(r"^xfa:data/?", "", normalized, flags=re.IGNORECASE)
    normalized = re.sub(r"^data/?", "", normalized, flags=re.IGNORECASE)
    normalized = normalized.lstrip("/")

    segments: List[Tuple[str, int]] = []
    for segment in [part for part in normalized.split("/") if part]:
        match = re.match(r"^([^\[]+)(?:\[(\d+)\])?$", segment)
        if match:
            segments.append((match.group(1), int(match.group(2) or "0")))
        else:
            segments.append((segment, 0))
    return segments


def ensure_child(parent: etree._Element, name: str, index: int) -> etree._Element:
    matches = [child for child in parent if etree.QName(child).localname == name]
    while len(matches) <= index:
        child = etree.SubElement(parent, name)
        matches.append(child)
    return matches[index]


def build_datasets_data_element(field_writes: List[Dict[str, Any]]) -> etree._Element:
    data = etree.Element(f"{{{XFA_DATASETS_NAMESPACE}}}data")

    for write in field_writes:
        dataset_path = write.get("datasetPath")
        if not isinstance(dataset_path, str) or not dataset_path.strip():
            continue

        segments = normalize_dataset_segments(dataset_path)
        if not segments:
            continue

        cursor = data
        for idx, (name, item_index) in enumerate(segments):
            cursor = ensure_child(cursor, name, item_index)
            if idx == len(segments) - 1:
                cursor.text = str(write.get("value", ""))

    return data


def replace_datasets_packet(existing_bytes: bytes, field_writes: List[Dict[str, Any]]) -> bytes:
    encoding, has_bom, existing_text = decode_xml(existing_bytes)
    datasets_root: etree._Element
    if existing_text.strip():
        parser = etree.XMLParser(remove_blank_text=False, recover=True)
        root = etree.fromstring(existing_text.encode("utf-8"), parser=parser)
        datasets_root = root
        if etree.QName(datasets_root).localname != "datasets":
            datasets_root = etree.Element(f"{{{XFA_DATASETS_NAMESPACE}}}datasets", nsmap={"xfa": XFA_DATASETS_NAMESPACE})
    else:
        datasets_root = etree.Element(f"{{{XFA_DATASETS_NAMESPACE}}}datasets", nsmap={"xfa": XFA_DATASETS_NAMESPACE})

    data_nodes = datasets_root.xpath("//*[local-name()='data']")
    next_data = build_datasets_data_element(field_writes)
    if data_nodes:
        target = data_nodes[0]
        for child in list(target):
            target.remove(child)
        target.text = None
        for child in list(next_data):
            target.append(child)
    else:
        datasets_root.append(next_data)

    next_text = etree.tostring(
        datasets_root,
        encoding="unicode",
        xml_declaration=False,
    )
    return encode_xml(next_text, encoding, has_bom)


def update_xfa(pdf: pikepdf.Pdf, field_writes: List[Dict[str, Any]]) -> None:
    root = pdf.Root
    if "/AcroForm" not in root:
        raise RuntimeError("The PDF does not include an AcroForm dictionary.")

    acro_form = root.AcroForm
    if "/XFA" not in acro_form:
        raise RuntimeError("The PDF does not include an XFA payload.")

    xfa = acro_form.XFA

    if isinstance(xfa, pikepdf.Array):
        datasets_stream: Optional[pikepdf.Stream] = None
        insertion_index = len(xfa)
        for idx in range(0, len(xfa), 2):
            packet_name = str(xfa[idx]).lower()
            if packet_name == "datasets":
                datasets_stream = xfa[idx + 1]
            if packet_name in ("postamble", "</xdp:xdp>") and insertion_index == len(xfa):
                insertion_index = idx

        if datasets_stream is None:
            replacement = replace_datasets_packet(b"", field_writes)
            datasets_stream = pdf.make_stream(replacement)
            replacement_array = pikepdf.Array()
            inserted = False
            for idx, entry in enumerate(xfa):
                if idx == insertion_index:
                    replacement_array.append(pikepdf.String("datasets"))
                    replacement_array.append(datasets_stream)
                    inserted = True
                replacement_array.append(entry)
            if not inserted:
                replacement_array.append(pikepdf.String("datasets"))
                replacement_array.append(datasets_stream)
            acro_form.XFA = replacement_array
            return

        replacement = replace_datasets_packet(datasets_stream.read_bytes(), field_writes)
        datasets_stream.write(replacement)
        return

    if isinstance(xfa, pikepdf.Stream):
        replacement = replace_datasets_packet(xfa.read_bytes(), field_writes)
        xfa.write(replacement)
        return

    raise RuntimeError("The XFA payload is neither an array packet set nor a raw stream.")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--writes", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    field_writes = read_json(args.writes)
    if not isinstance(field_writes, list):
        raise RuntimeError("Expected field writes to be a JSON array.")

    with pikepdf.open(args.source, password="") as pdf:
        update_xfa(pdf, field_writes)
        pdf.save(args.output)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
