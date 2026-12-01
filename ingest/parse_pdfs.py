import json
import os
import re
import shutil
import subprocess
import sys
from pypdf import PdfReader

PDF_CONFIGS = {
    "ipc-bns": {
        "order": ("new_section", "subject", "old_section", "summary"),
        "default_bounds": [45.5, 104.1, 301.2, 344.1, 579.6],
        "header_keywords": {"bns", "sections/", "subsections", "subject", "ipc", "sections", "summary", "of", "comparison"},
    },
    "crpc-bnss": {
        "order": ("new_section", "subject", "old_section", "summary"),
        "default_bounds": [37.0, 82.0, 235.0, 280.0, 581.5],
        "header_keywords": {"bnss", "sections", "subject", "crpc", "summary", "of", "comparison"},
    },
    "iea-bsa": {
        "order": ("new_section", "old_section", "subject", "summary"),
        "default_bounds": [36.0, 85.6, 140.4, 311.4, 577.1],
        "header_keywords": {"bsa", "section", "iea", "subject", "summary", "of", "comparision", "comparison"},
    },
}


def find_pdftotext():
    candidates = [
        r"C:\Users\Dell\AppData\Local\Programs\MiKTeX\miktex\bin\x64\pdftotext.exe",
        shutil.which("pdftotext"),
        r"C:\Program Files\Git\mingw64\bin\pdftotext.exe",
    ]
    for path in candidates:
        if path and os.path.exists(path):
            help_out = subprocess.run([path, "-h"], capture_output=True, text=True, errors="ignore")
            if "-tsv" in (help_out.stdout + help_out.stderr):
                return path
    raise RuntimeError("Poppler pdftotext binary with -tsv support not found")


def extract_page_h_lines(page):
    page_height = float(page.mediabox.height or 792.0)
    cs = page.get_contents()
    if cs is None:
        return []
    data = (cs.get_data() if hasattr(cs, "get_data") else b"".join(x.get_data() for x in cs)).decode("latin1", "ignore")
    rects = [tuple(map(float, m)) for m in re.findall(r"([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+re", data)]
    ys = []
    for x, y, w, h in rects:
        if abs(h) < 3.0 and w > 25.0:
            top_pt = page_height - y
            if 40.0 < top_pt < (page_height - 50.0):
                ys.append(round(top_pt, 1))
    # Deduplicate close y-lines (within 2.0 pt)
    ys_sorted = sorted(ys)
    dedup = []
    for y in ys_sorted:
        if not dedup or abs(y - dedup[-1]) > 2.5:
            dedup.append(y)
    return dedup


def extract_tsv_words(pdftotext_bin, pdf_path):
    tsv = subprocess.check_output([pdftotext_bin, "-tsv", pdf_path, "-"], text=True, errors="ignore")
    by_page = {}
    for line in tsv.splitlines()[1:]:
        parts = line.split("\t")
        if len(parts) < 12 or parts[0] != "5":
            continue
        page_num = int(parts[1])
        left = float(parts[6])
        top = float(parts[7])
        width = float(parts[8])
        height = float(parts[9])
        text = parts[11]
        if not text:
            continue
        by_page.setdefault(page_num, []).append({
            "left": left,
            "top": top,
            "mid_x": left + width * 0.15,
            "mid_y": top + height * 0.5,
            "text": text,
        })
    return by_page


def assign_col(word, bounds):
    x = word["left"]
    # Use column midpoints / boundaries with slight tolerance
    if x < bounds[1] - 2.0:
        return 0
    if x < bounds[2] - 2.0:
        return 1
    if x < bounds[3] - 2.0:
        return 2
    return 3


def join_words(words):
    if not words:
        return ""
    # Sort by line (top bucket ~4pt) then left
    words_sorted = sorted(words, key=lambda w: (round(w["top"] / 4.0), w["left"]))
    lines = []
    cur_top = None
    cur_line = []
    for w in words_sorted:
        if cur_top is None or abs(w["top"] - cur_top) > 5.0:
            if cur_line:
                lines.append(" ".join(x["text"] for x in sorted(cur_line, key=lambda z: z["left"])))
            cur_line = [w]
            cur_top = w["top"]
        else:
            cur_line.append(w)
    if cur_line:
        lines.append(" ".join(x["text"] for x in sorted(cur_line, key=lambda z: z["left"])))
    text = " ".join(lines)
    return re.sub(r"\s+", " ", text).strip()


def is_header_or_footer(row_dict):
    combined = " ".join(row_dict.values()).strip()
    if not combined:
        return True
    low = combined.lower()
    if "capt bhopal" in low or "anil kishore yadav" in low:
        return True
    if "correspondence table" in low or "comparison summary" in low:
        return True
    if ("summary of comparison" in low or "summary of comparision" in low) and "subject" in low:
        return True
    return False


def parse_pdf(pair, pdf_path):
    cfg = PDF_CONFIGS[pair]
    bounds = cfg["default_bounds"]
    order = cfg["order"]
    pdftotext_bin = find_pdftotext()
    reader = PdfReader(pdf_path)
    words_by_page = extract_tsv_words(pdftotext_bin, pdf_path)

    rows = []
    for page_idx, page in enumerate(reader.pages):
        page_num = page_idx + 1
        words = [
            w for w in words_by_page.get(page_num, [])
            if w["top"] < 735.0  # exclude bottom CAPT Bhopal copyright footer
        ]
        if not words:
            continue
        h_lines = extract_page_h_lines(page)
        if len(h_lines) < 2:
            continue

        # Build vertical bands using table h_lines; include top-of-page band above first h_line for wrapped rows
        bands = [(0.0, h_lines[0])]
        for i in range(len(h_lines) - 1):
            bands.append((h_lines[i], h_lines[i + 1]))
        bands.append((h_lines[-1], 740.0))

        # On page 1, find the table header band so title lines above it are skipped cleanly
        header_band_idx = -1
        if page_num == 1:
            for bi, (y0, y1) in enumerate(bands):
                bw = [w for w in words if y0 <= w["mid_y"] < y1]
                joined = " ".join(w["text"] for w in bw).lower()
                if "subject" in joined and ("summary of compar" in joined or "sections" in joined or "section" in joined):
                    header_band_idx = bi
                    break

        for bi, (y0, y1) in enumerate(bands):
            if page_num == 1 and header_band_idx >= 0 and bi <= header_band_idx:
                continue
            band_words = [w for w in words if y0 <= w["mid_y"] < y1]
            if not band_words:
                continue
            cols = [[], [], [], []]
            for w in band_words:
                cols[assign_col(w, bounds)].append(w)
            cell_texts = [join_words(c) for c in cols]
            row_dict = {order[i]: cell_texts[i] for i in range(4)}

            if is_header_or_footer(row_dict):
                continue

            # If this band is at top of page (or has no new_section/old_section/subject) -> continuation of previous row
            has_identity = bool(row_dict["new_section"] or row_dict["old_section"] or row_dict["subject"])
            if not has_identity and rows:
                if row_dict["summary"]:
                    prev = rows[-1]
                    prev["summary"] = (prev["summary"] + " " + row_dict["summary"]).strip()
                continue

            # If new_section and old_section are empty, but subject & summary continue a wrapped cell
            if not row_dict["new_section"] and not row_dict["old_section"] and rows:
                prev = rows[-1]
                if row_dict["subject"]:
                    prev["subject"] = (prev["subject"] + " " + row_dict["subject"]).strip()
                if row_dict["summary"]:
                    prev["summary"] = (prev["summary"] + " " + row_dict["summary"]).strip()
                continue

            row_dict["page"] = page_num
            rows.append(row_dict)

    return rows


def main():
    if len(sys.argv) < 2:
        print("Usage: parse_pdfs.py <manifest_json>", file=sys.stderr)
        sys.exit(1)
    with open(sys.argv[1], "r", encoding="utf-8") as fh:
        inputs = json.load(fh)
    result = {}
    for pair, pdf_path in inputs.items():
        result[pair] = parse_pdf(pair, pdf_path)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
