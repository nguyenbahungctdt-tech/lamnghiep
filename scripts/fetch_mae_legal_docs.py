import html
import json
import re
import ssl
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

OUT_PATH = Path(__file__).resolve().parent.parent / "public" / "mae-legal-docs.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; BVR-LamNghiep-GisVN/1.0)"}

# Chỉ lọc các văn bản liên quan đến Lâm nghiệp, Bảo vệ rừng, Đất rừng, Đa dạng sinh học, GIS/Đo đạc, PCCCR, NN&MT trọng tâm
INCLUDE_KEYWORDS = [
    "lâm nghiệp", "kiểm lâm", "bảo vệ rừng", "chủ rừng", "trồng rừng", "phát triển rừng",
    "rừng", "lâm sản", "gỗ", "cites", "nguy cấp, quý, hiếm", "quý hiếm", "dược liệu",
    "cháy rừng", "pcccr", "các-bon", "carbon", "dịch vụ môi trường rừng", "dvmtr",
    "đất đai", "đất lâm nghiệp", "địa chính", "đo đạc", "bản đồ", "kiểm kê", "diễn biến rừng",
    "đa dạng sinh học", "vườn quốc gia", "khu bảo tồn", "thanh lý rừng", "tạm sử dụng rừng",
    "chuyển mục đích sử dụng rừng", "vntlas", "giống cây trồng lâm nghiệp", "lâm sinh",
    "lâm phần", "định giá rừng", "khung giá rừng", "công ty nông, lâm nghiệp", "viễn thám",
    "xử phạt vi phạm hành chính trong lĩnh vực lâm nghiệp", "xử phạt vi phạm hành chính trong lĩnh vực đất đai"
]

EXCLUDE_KEYWORDS = [
    "thủy sản", "đánh bắt", "nuôi trồng thủy sản", "tào cá", "tàu cá", "iuu",
    "chăn nuôi", "thú y", "dịch tả lợn", "cúm gia cầm", "thức ăn chăn nuôi",
    "trồng trọt", "bảo vệ thực vật", "phân bón", "lúa", "gạo", "cà phê",
    "khí tượng", "thủy văn", "tài nguyên nước", "khoáng sản", "biển và hải đảo",
    "an toàn thực phẩm", "đê điều", "thủy lợi"
]


def strip_tags(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw)
    txt = html.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def parse_vi_date_to_iso(d_str: str) -> str:
    d_str = d_str.strip()
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", d_str)
    if not m:
        return ""
    day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
    try:
        return f"{year:04d}-{month:02d}-{day:02d}"
    except Exception:
        return ""


def detect_doc_type(code: str, title: str) -> str:
    c = code.upper()
    t = title.lower()
    if "VBHN" in c or "văn bản hợp nhất" in t:
        return "Văn bản hợp nhất (VBHN)"
    if "/QH" in c or t.startswith("luật "):
        return "Luật / Nghị quyết QH"
    if "/NĐ-CP" in c or "nghị định" in t[:30]:
        return "Nghị định"
    if "/TT-" in c or "thông tư" in t[:30]:
        return "Thông tư"
    if "/QĐ-" in c or "quyết định" in t[:30]:
        return "Quyết định"
    if "/CT-" in c or "chỉ thị" in t[:25]:
        return "Chỉ thị"
    if "/CĐ-" in c or "công điện" in t[:25]:
        return "Công điện"
    return "Văn bản khác"


def classify_topic(title: str, code: str) -> str:
    low = f"{code} {title}".lower()
    if any(k in low for k in ("pcccr", "cháy rừng", "phòng cháy", "cứu nạn")):
        return "Bảo vệ rừng & PCCCR"
    if any(k in low for k in ("lâm sản", "gỗ", "vntlas", "bảng kê", "mã hs", "truy xuất")):
        return "Quản lý lâm sản & Truy xuất"
    if any(k in low for k in ("nguy cấp", "quý, hiếm", "quý hiếm", "cites", "đa dạng sinh học", "động vật rừng")):
        return "Đa dạng sinh học & Loài quý hiếm"
    if any(k in low for k in ("các-bon", "carbon", "dvmtr", "dịch vụ môi trường rừng", "định giá rừng", "khung giá rừng")):
        return "DVMTR, Các-bon & Định giá rừng"
    if any(k in low for k in ("kiểm kê", "diễn biến rừng", "đo đạc", "bản đồ", "viễn thám", "kiến trúc dữ liệu", "từ điển dữ liệu", "địa chính")):
        return "Kiểm kê rừng & Bản đồ GIS"
    if any(k in low for k in ("chuyển mục đích", "trồng rừng thay thế", "giao rừng", "cho thuê rừng", "tạm sử dụng rừng", "đất đai", "đất lâm nghiệp")):
        return "Chuyển mục đích & Đất lâm nghiệp"
    if any(k in low for k in ("định mức", "lâm sinh", "giống cây trồng", "dược liệu", "thanh lý rừng", "trồng rừng")):
        return "Lâm sinh, Giống & Định mức KT-KT"
    if any(k in low for k in ("xử phạt", "vi phạm hành chính", "kiểm lâm", "chuyên trách bảo vệ rừng", "phân định thẩm quyền", "phân quyền", "phân cấp")):
        return "Kiểm lâm, Xử phạt & Phân quyền"
    return "Chính sách chung Lâm nghiệp"


def is_relevant(title: str, code: str) -> bool:
    low = f"{code} {title}".lower()
    if any(k in low for k in ("lâm nghiệp", "kiểm lâm", "bảo vệ rừng", "rừng", "lâm sản", "cites", "đất đai", "đo đạc", "bản đồ", "địa chính", "đa dạng sinh học", "viễn thám")):
        return True
    if any(ex in low for ex in EXCLUDE_KEYWORDS):
        return False
    return any(inc in low for inc in INCLUDE_KEYWORDS)


def fetch_page(page: int, ctx) -> str:
    url = (
        f"https://mae.gov.vn/van-ban-phap-luat.htm?Page={page}"
        "&keyword=&LinhVuc=-1&LoaiVanBan=-1&CoQuan=-1&TinhTrang=-1&sapXep=0&SoHieu=&TrichYeu="
    )
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, context=ctx, timeout=25) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def parse_rows(page_html: str) -> list[dict]:
    tbody_match = re.search(r'id=["\']vanBanLanhDao["\'][^>]*>(.*?)</tbody>', page_html, flags=re.S | re.I)
    chunk = tbody_match.group(1) if tbody_match else page_html
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", chunk, flags=re.S | re.I)
    parsed = []
    for row in rows:
        skh_m = re.search(r'class=["\']vbSKH["\'][^>]*>(.*?)</td>', row, flags=re.S | re.I)
        ty_m = re.search(r'class=["\']vbTrichYeu["\'][^>]*>(.*?)</td>', row, flags=re.S | re.I)
        nbh_m = re.search(r'class=["\']vbNBH["\'][^>]*>(.*?)</td>', row, flags=re.S | re.I)
        nhl_m = re.search(r'class=["\']vbNHL["\'][^>]*>(.*?)</td>', row, flags=re.S | re.I)
        file_m = re.search(r'class=["\']vbfile["\'][^>]*>(.*?)</td>', row, flags=re.S | re.I)
        if not skh_m or not ty_m:
            continue
        code = strip_tags(skh_m.group(1))
        title = strip_tags(ty_m.group(1))
        if not code or not title:
            continue
        href_m = re.search(r'href=["\']([^"\']+)["\']', skh_m.group(1), flags=re.I)
        detail_url = urllib.parse.urljoin("https://mae.gov.vn/", href_m.group(1)) if href_m else "https://mae.gov.vn/van-ban-phap-luat.htm"
        file_url = ""
        if file_m:
            fh = re.search(r'href=["\']([^"\']+)["\']', file_m.group(1), flags=re.I)
            if fh:
                file_url = urllib.parse.urljoin("https://mae.gov.vn/", fh.group(1))
        nbh_raw = strip_tags(nbh_m.group(1)) if nbh_m else ""
        nhl_raw = strip_tags(nhl_m.group(1)) if nhl_m else ""
        parsed.append({
            "code": code,
            "title": title,
            "issueDateRaw": nbh_raw,
            "issueDate": parse_vi_date_to_iso(nbh_raw),
            "effectiveDateRaw": nhl_raw,
            "effectiveDate": parse_vi_date_to_iso(nhl_raw),
            "detailUrl": detail_url,
            "fileUrl": file_url,
            "docType": detect_doc_type(code, title),
            "topic": classify_topic(title, code),
        })
    return parsed


def main():
    ctx = ssl._create_unverified_context()
    vn_tz = timezone(timedelta(hours=7))
    today_iso = datetime.now(vn_tz).strftime("%Y-%m-%d")

    all_scanned = 0
    seen_keys = set()
    relevant_docs = []
    max_pages = 100
    empty_streak = 0
    last_page = 0

    for p in range(1, max_pages + 1):
        try:
            page_html = fetch_page(p, ctx)
            rows = parse_rows(page_html)
        except Exception as e:
            print(f"Page {p} error: {e}")
            empty_streak += 1
            if empty_streak >= 3:
                break
            continue

        if not rows:
            empty_streak += 1
            if empty_streak >= 2:
                break
            continue

        new_on_page = 0
        for r in rows:
            key = f"{r['code'].lower()}|{r['detailUrl']}"
            if key in seen_keys:
                continue
            seen_keys.add(key)
            new_on_page += 1
            all_scanned += 1
            if not is_relevant(r["title"], r["code"]):
                continue
            eff = r["effectiveDate"]
            if not eff:
                eff_status = "unknown"
            elif eff > today_iso:
                eff_status = "upcoming"
            else:
                eff_status = "active"
            r["id"] = f"mae-{len(relevant_docs) + 1}"
            r["effectiveStatus"] = eff_status
            relevant_docs.append(r)

        last_page = p
        if new_on_page == 0:
            empty_streak += 1
            if empty_streak >= 2:
                break
        else:
            empty_streak = 0

        if p % 5 == 0 or p == 1:
            print(f"Page {p}: scanned={all_scanned} | relevant={len(relevant_docs)}")

    # Sắp xếp mới nhất lên đầu theo ngày ban hành / hiệu lực
    relevant_docs.sort(key=lambda x: (x.get("issueDate") or x.get("effectiveDate") or "0000-00-00"), reverse=True)
    for idx, doc in enumerate(relevant_docs, start=1):
        doc["id"] = f"mae-{idx}"

    active_count = sum(1 for d in relevant_docs if d["effectiveStatus"] == "active")
    upcoming_count = sum(1 for d in relevant_docs if d["effectiveStatus"] == "upcoming")
    unknown_count = sum(1 for d in relevant_docs if d["effectiveStatus"] == "unknown")

    payload = {
        "source": "https://mae.gov.vn/van-ban-phap-luat.htm",
        "updatedAt": datetime.now(vn_tz).strftime("%d/%m/%Y %H:%M (GMT+7)"),
        "referenceDate": today_iso,
        "pagesScanned": last_page,
        "totalScanned": all_scanned,
        "totalRelevant": len(relevant_docs),
        "activeCount": active_count,
        "upcomingCount": upcoming_count,
        "unknownDateCount": unknown_count,
        "documents": relevant_docs,
    }

    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Done! Pages={last_page}, scanned={all_scanned}, relevant={len(relevant_docs)} (active={active_count}, upcoming={upcoming_count}, unknown={unknown_count}) -> {OUT_PATH}")


if __name__ == "__main__":
    main()
