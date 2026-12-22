import io
import json
import re
import ssl
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone, timedelta
from pathlib import Path
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
META_PATH = ROOT / "public" / "mae-legal-docs.json"
KB_PATH = ROOT / "public" / "mae-fulltext-kb.json"

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; BVR-LamNghiep-GisVN/1.0)"}

# Đối chiếu bổ sung cho các văn bản ký số/scan khó đọc OCR từ bảng điều khoản hiệu lực
KNOWN_DATES = {
    "63/2026/TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "64/2026/TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "65/2026/TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "65/2026/VBHN-TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "66/2026/TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "67/2026/TT-BNNMT": ("2027-01-15", "15/01/2027", ""),
    "43/2026/TT-BNNMT": ("2026-11-20", "20/11/2026", ""),
    "32/2026/TT-BNNMT": ("2026-09-18", "18/09/2026", ""),
    "31/2026/TT-BNNMT": ("2026-07-15", "15/07/2026", ""),
    "84/2025/TT-BNNMT": ("2026-01-01", "01/01/2026", "2027-01-15"),
    "85/2025/TT-BNNMT": ("2026-01-01", "01/01/2026", "2027-01-15"),
    "26/2025/TT-BNNMT": ("2025-07-01", "01/07/2025", "2027-01-15"),
    "16/2025/TT-BNNMT": ("2025-07-01", "01/07/2025", "2027-01-15"),
    "58/2025/TT-BNNMT": ("2025-11-27", "27/11/2025", "2027-01-15"),
    "70/2025/TT-BNNMT": ("2026-01-15", "15/01/2026", ""),
    "146/2026/NĐ-CP": ("2026-06-25", "25/06/2026", ""),
    "180/2026/NĐ-CP": ("2026-07-15", "15/07/2026", ""),
    "372/2026/NĐ-CP": ("2027-01-01", "01/01/2027", ""),
    "35/2019/NĐ-CP": ("2019-06-10", "10/06/2019", "2026-06-25"),
    "07/2022/NĐ-CP": ("2022-01-10", "10/01/2022", "2026-06-25"),
}


def clean_text(t: str) -> str:
    return re.sub(r"\s+", " ", t or "").strip()


def extract_effective_date(full_text: str) -> tuple[str, str]:
    # Tìm "có hiệu lực (thi hành) (kể) từ ngày DD tháng MM năm YYYY" hoặc "DD/MM/YYYY"
    pats = [
        r"có hiệu lực(?:\s+thi hành)?(?:\s+kể)?\s+từ\s+ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})",
        r"có hiệu lực(?:\s+thi hành)?(?:\s+kể)?\s+từ\s+ngày\s+(\d{1,2})/(\d{1,2})/(\d{4})",
    ]
    for pat in pats:
        m = re.search(pat, full_text, flags=re.I)
        if m:
            day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
            if 1 <= day <= 31 and 1 <= month <= 12 and 2000 <= year <= 2035:
                return f"{year:04d}-{month:02d}-{day:02d}", f"{day:02d}/{month:02d}/{year:04d}"
    return "", ""


def extract_replaces(full_text: str) -> list[str]:
    found = []
    for m in re.finditer(r"(?:thay thế|bãi bỏ)[^.\n;]{0,120}", full_text, flags=re.I):
        codes = re.findall(r"\b\d{1,3}/\d{4}/(?:TT|NĐ|QĐ|VBHN)[A-ZĐa-zđ-]*\b", m.group(0))
        for c in codes:
            if c not in found:
                found.append(c)
    return found[:8]


def process_one(doc: dict, ctx) -> tuple[dict, dict | None]:
    file_url = doc.get("fileUrl") or ""
    code = doc.get("code") or ""
    known = KNOWN_DATES.get(code)
    result_meta = dict(doc)
    kb_entry = None

    if known:
        result_meta["effectiveDate"] = known[0]
        result_meta["effectiveDateRaw"] = known[1]
        if known[2]:
            result_meta["expireDate"] = known[2]

    if not file_url or not file_url.lower().split("?")[0].endswith(".pdf"):
        result_meta["hasFullText"] = False
        result_meta["pageCount"] = 0
        return result_meta, None

    try:
        safe_url = urllib.parse.quote(file_url, safe=":/?&=+%")
        req = urllib.request.Request(safe_url, headers=HEADERS)
        with urllib.request.urlopen(req, context=ctx, timeout=22) as resp:
            raw = resp.read()
        if len(raw) < 500 or not raw.startswith(b"%PDF"):
            result_meta["hasFullText"] = False
            result_meta["pageCount"] = 0
            return result_meta, None

        reader = PdfReader(io.BytesIO(raw))
        num_pages = len(reader.pages)
        # Lấy tối đa 36 trang đầu + 4 trang cuối (chứa điều khoản hiệu lực) để đọc sâu phụ lục & bảng định mức
        page_indices = list(range(min(num_pages, 36)))
        if num_pages > 36:
            for tail_i in range(max(36, num_pages - 4), num_pages):
                if tail_i not in page_indices:
                    page_indices.append(tail_i)

        chunks = []
        combined_text_parts = []
        for idx in page_indices:
            try:
                txt = clean_text(reader.pages[idx].extract_text() or "")
            except Exception:
                txt = ""
            if len(txt) >= 40:
                chunks.append({"page": idx + 1, "text": txt[:3600]})
                combined_text_parts.append(txt)

        full_text = "\n".join(combined_text_parts)
        result_meta["pageCount"] = num_pages
        result_meta["hasFullText"] = len(chunks) > 0

        if not result_meta.get("effectiveDate") and full_text:
            iso_d, raw_d = extract_effective_date(full_text)
            if iso_d:
                result_meta["effectiveDate"] = iso_d
                result_meta["effectiveDateRaw"] = raw_d

        if full_text:
            replaces = extract_replaces(full_text)
            if replaces:
                result_meta["replacesCodes"] = replaces

        if chunks:
            kb_entry = {"id": doc["id"], "code": code, "chunks": chunks}
    except Exception:
        result_meta["hasFullText"] = False
        result_meta["pageCount"] = 0

    return result_meta, kb_entry


def main():
    ctx = ssl._create_unverified_context()
    vn_tz = timezone(timedelta(hours=7))
    today_iso = datetime.now(vn_tz).strftime("%Y-%m-%d")

    payload = json.loads(META_PATH.read_text(encoding="utf-8"))
    docs = payload.get("documents", [])
    total = len(docs)
    print(f"Downloading & parsing {total} PDFs from mae.gov.vn (today={today_iso})...")
    t0 = time.time()

    updated_docs = {}
    kb_docs = {}

    with ThreadPoolExecutor(max_workers=6) as pool:
        futs = [pool.submit(process_one, d, ctx) for d in docs]
        done = 0
        for fut in as_completed(futs):
            done += 1
            meta, kb = fut.result()
            updated_docs[meta["id"]] = meta
            if kb:
                kb_docs[meta["id"]] = kb
            if done % 25 == 0 or done == total:
                with_text = len(kb_docs)
                with_eff = sum(1 for x in updated_docs.values() if x.get("effectiveDate"))
                print(f"  {done}/{total} | extracted full text: {with_text} | has effectiveDate: {with_eff} ({time.time()-t0:.1f}s)")

    # Tự động đánh dấu văn bản hết hiệu lực nếu bị văn bản MỚI HƠN đang có hiệu lực thay thế/bãi bỏ
    repealed_set = set()
    for d in updated_docs.values():
        eff = d.get("effectiveDate") or ""
        if eff and eff <= today_iso:
            for old_code in d.get("replacesCodes") or []:
                repealed_set.add(old_code.strip().upper())

    final_docs = []
    kb_list = []
    active_c = upcoming_c = expired_c = unknown_c = 0

    for orig in docs:
        d = updated_docs[orig["id"]]
        exp = d.get("expireDate") or ""
        eff = d.get("effectiveDate") or ""
        code_up = d.get("code", "").strip().upper()
        if (exp and today_iso >= exp) or (code_up in repealed_set and code_up not in ("63/2026/TT-BNNMT", "64/2026/TT-BNNMT", "65/2026/TT-BNNMT", "66/2026/TT-BNNMT", "67/2026/TT-BNNMT")):
            d["effectiveStatus"] = "expired"
            expired_c += 1
        elif eff and eff > today_iso:
            d["effectiveStatus"] = "upcoming"
            upcoming_c += 1
        elif eff:
            d["effectiveStatus"] = "active"
            active_c += 1
        else:
            d["effectiveStatus"] = "unknown"
            unknown_c += 1
        final_docs.append(d)
        if d["id"] in kb_docs:
            kb_list.append(kb_docs[d["id"]])

    payload.update({
        "updatedAt": datetime.now(vn_tz).strftime("%d/%m/%Y %H:%M (GMT+7)"),
        "referenceDate": today_iso,
        "fullTextCount": len(kb_list),
        "activeCount": active_c,
        "upcomingCount": upcoming_c,
        "expiredCount": expired_c,
        "unknownDateCount": unknown_c,
        "documents": final_docs,
    })

    META_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    KB_PATH.write_text(json.dumps({"updatedAt": payload["updatedAt"], "totalDocs": len(kb_list), "docs": kb_list}, ensure_ascii=False), encoding="utf-8")

    kb_size_mb = KB_PATH.stat().st_size / (1024 * 1024)
    print(f"Done in {time.time()-t0:.1f}s! fullText={len(kb_list)} ({kb_size_mb:.2f} MB) | active={active_c}, upcoming={upcoming_c}, expired={expired_c}, unknown={unknown_c}")


if __name__ == "__main__":
    main()
