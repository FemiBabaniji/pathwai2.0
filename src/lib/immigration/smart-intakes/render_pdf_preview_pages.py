#!/usr/bin/env python3
import argparse
import json
import os

import fitz


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--scale", type=float, default=1.5)
    args = parser.parse_args()

    os.makedirs(args.output_dir, exist_ok=True)

    pages = []
    with fitz.open(args.source) as pdf:
        for index in range(pdf.page_count):
            page = pdf.load_page(index)
            pixmap = page.get_pixmap(matrix=fitz.Matrix(args.scale, args.scale), alpha=False)
            file_name = f"page-{index + 1}.png"
            output_path = os.path.join(args.output_dir, file_name)
            pixmap.save(output_path)
            pages.append({
                "pageNumber": index + 1,
                "fileName": file_name,
                "width": pixmap.width,
                "height": pixmap.height,
            })

    with open(args.manifest, "w", encoding="utf-8") as handle:
        json.dump({"pages": pages}, handle)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
