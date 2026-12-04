import html
import json
import re
import ssl
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path

OUT_PATH = Path(__file__).resolve().parent.parent / "public" / "auto-news.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

FALLBACK_IMAGES = [
    "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=900&q=80",
]

FORESTRY_KEYWORDS = [
    "lâm nghiệp", "kiểm lâm", "bảo vệ rừng", "chủ rừng", "trồng rừng",
    "phát triển rừng", "cháy rừng", "pcccr", "rừng phòng hộ", "rừng đặc dụng",
    "rừng sản xuất", "giao rừng", "thuê rừng", "lâm sản", "cacbon rừng",
    "carbon rừng", "tín chỉ carbon", "dịch vụ môi trường rừng", "dvmtr",
    "phá rừng", "lấn chiếm rừng", "kiểm kê rừng", "diễn biến rừng",
    "động vật rừng", "thực vật rừng", "cây rừng", "dược liệu dưới tán rừng",
    "eudr", "cites", "rừng tự nhiên", "rừng trồng", "gỗ lớn", "vườn quốc gia",
    "khu bảo tồn"
]

POLICY_KEYWORDS = [
    "nghị định", "thông tư", "luật", "quyết định", "chính sách", "chỉ thị",
    "đề án", "quy hoạch", "cacbon", "carbon", "eudr", "cites", "kiểm kê", "giao rừng"
]


def strip_html(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw or "")
    txt = html.unescape(txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def is_forestry_relevant(title: str, summary: str = "") -> bool:
    low = f"{title} {summary}".lower()
    return any(k in low for k in FORESTRY_KEYWORDS)


def detect_category(title: str, summary: str, default_cat: str) -> str:
    low = f"{title} {summary}".lower()
    if any(k in low for k in POLICY_KEYWORDS) and default_cat not in ("Cục Lâm nghiệp - Kiểm lâm", "Bộ NN&MT"):
        return "Chính sách Lâm nghiệp"
    return default_cat


def fetch_url(url: str, timeout: int = 12) -> str:
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ForestryPortalBot/1.0"},
    )
    return urllib.request.urlopen(req, context=ctx, timeout=timeout).read().decode("utf-8", "ignore")


def enrich_article_from_page(url: str, existing_summary: str, existing_img: str) -> tuple[str, str, tuple[str, str, str, float] | None]:
    """Lấy ảnh đại diện thật (og:image), tóm tắt dài đầy đủ (tối đa ~1.600 ký tự) và ngày đăng thật."""
    best_img = existing_img
    best_summary = existing_summary
    parsed_date = None
    try:
        page_html = fetch_url(url, timeout=10)

        # 1. Lấy ngày đăng thật từ article:published_time hoặc dd/mm/yyyy
        pub_m = re.search(r'(?:article:published_time|pubdate|datePublished)["\']?\s*(?:content=|:)\s*["\'](\d{4}-\d{2}-\d{2})', page_html, re.I)
        if pub_m:
            dt = datetime.strptime(pub_m.group(1), "%Y-%m-%d")
            parsed_date = (dt.strftime("%d/%m/%Y"), dt.strftime("%d"), f"Th{dt.month}", dt.timestamp())
        else:
            dmy_m = re.search(r'\b(\d{2})/(\d{2})/(202\d)\b', page_html)
            if dmy_m:
                try:
                    dt = datetime(int(dmy_m.group(3)), int(dmy_m.group(2)), int(dmy_m.group(1)))
                    parsed_date = (dt.strftime("%d/%m/%Y"), dt.strftime("%d"), f"Th{dt.month}", dt.timestamp())
                except Exception:
                    pass

        # 2. Lấy og:image / twitter:image (ưu tiên https:// hợp lệ, bỏ logo/icon)
        og_img = re.search(
            r'<meta[^>]+(?:property=["\']og:image["\']|name=["\']twitter:image["\'])[^>]+content=["\']([^"\']+)["\']',
            page_html,
            re.I,
        ) or re.search(
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property=["\']og:image["\']|name=["\']twitter:image["\'])',
            page_html,
            re.I,
        )
        if og_img:
            cand = urllib.parse.urljoin(url, og_img.group(1).strip())
            if cand.startswith("https://") and not any(bad in cand.lower() for bad in ["logo", "icon", "avatar", "banner-default", "default.", "no-image"]):
                best_img = cand

        # 3. Lấy og:description + 5-8 đoạn <p> đầu tiên để viết tóm tắt dài, đầy đủ nội dung
        og_desc = re.search(
            r'<meta[^>]+(?:property=["\']og:description["\']|name=["\']description["\'])[^>]+content=["\']([^"\']+)["\']',
            page_html,
            re.I,
        )
        desc_text = strip_html(og_desc.group(1)) if og_desc else ""

        paras = re.findall(r"<p[^>]*>(.*?)</p>", page_html, flags=re.S | re.I)
        clean_paras = []
        total_len = 0
        for p in paras:
            pt = strip_html(p)
            if len(pt) >= 55 and not any(
                skip in pt.lower()
                for skip in ["cookie", "copyright", "bản quyền", "đăng nhập", "theo dõi chúng tôi", "liên hệ quảng cáo", "tòa soạn"]
            ):
                if pt not in clean_paras:
                    clean_paras.append(pt)
                    total_len += len(pt)
            if total_len >= 1450 or len(clean_paras) >= 8:
                break

        if clean_paras:
            if desc_text and desc_text[:45].lower() not in clean_paras[0].lower():
                combined = desc_text + "\n\n" + "\n\n".join(clean_paras)
            else:
                combined = "\n\n".join(clean_paras)
        else:
            combined = desc_text

        if len(combined) > len(best_summary):
            best_summary = combined
    except Exception:
        pass

    return best_summary, best_img, parsed_date


def make_article(
    title: str,
    link: str,
    summary: str,
    source_name: str,
    category: str,
    date_str: str,
    day_str: str,
    month_str: str,
    ts: float,
    img_url: str,
) -> dict:
    long_summary = summary.strip()
    if len(long_summary) > 1600:
        long_summary = long_summary[:1597].rstrip() + "..."
    if not long_summary:
        long_summary = title

    flat = re.sub(r"\s+", " ", long_summary)
    card_summary = flat[:340].rstrip() + ("..." if len(flat) > 340 else "")

    copyright_notice = f"© Bản quyền thuộc về {source_name}"
    attributed_content = (
        f"TÓM TẮT ĐẦY ĐỦ NỘI DUNG BÀI BÁO:\n\n{long_summary}\n\n"
        f"────────────────────────\n"
        f"{copyright_notice}.\n"
        f"Thông tin Lâm nghiệp - Gis.vn chỉ trích dẫn tiêu đề, tóm tắt nội dung và dẫn nguồn liên kết gốc phục vụ tra cứu nghiệp vụ Lâm nghiệp, Kiểm lâm, Bảo vệ rừng.\n\n"
        f"Đọc toàn văn bài viết tại nguồn gốc:\n{link}"
    )

    return {
        "id": f"auto-{abs(hash(link)) % 10**9}",
        "title": title,
        "category": category,
        "author": source_name,
        "sourceName": source_name,
        "sourceUrl": link,
        "copyrightNotice": copyright_notice,
        "day": day_str,
        "month": month_str,
        "date": date_str,
        "timestamp": ts,
        "readTime": f"{max(2, len(long_summary) // 500)} phút đọc",
        "image": img_url,
        "summary": card_summary,
        "content": attributed_content,
        "tags": ["Tự động cập nhật", category],
        "status": "approved",
    }


def extract_rss_image(item: ET.Element, desc_raw: str, idx: int) -> str:
    enc = item.find("enclosure")
    if enc is not None and enc.attrib.get("url", "").startswith("https://"):
        return enc.attrib["url"]
    for tag in item.iter():
        if tag.tag.lower().endswith("content") or tag.tag.lower().endswith("thumbnail"):
            url = tag.attrib.get("url", "")
            if url.startswith("https://"):
                return url
    m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', desc_raw or "", re.I)
    if m and m.group(1).startswith("https://"):
        return m.group(1)
    return FALLBACK_IMAGES[idx % len(FALLBACK_IMAGES)]


def parse_rss_date(pub_date: str):
    try:
        dt = parsedate_to_datetime(pub_date)
        return dt.strftime("%d/%m/%Y"), dt.strftime("%d"), f"Th{dt.month}", dt.timestamp()
    except Exception:
        now = datetime.now()
        return now.strftime("%d/%m/%Y"), now.strftime("%d"), f"Th{now.month}", now.timestamp()


def fetch_rss_source(url: str, source_name: str, default_cat: str, limit: int = 10) -> list[dict]:
    raw_xml = fetch_url(url)
    root = ET.fromstring(raw_xml)
    items = root.findall(".//item")[:limit]
    results = []
    for idx, item in enumerate(items):
        title = strip_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        desc_raw = item.findtext("description") or ""
        summary = strip_html(desc_raw)
        if not title or not link or not is_forestry_relevant(title, summary):
            continue
        date_str, day_str, month_str, ts = parse_rss_date(item.findtext("pubDate") or "")
        img_url = extract_rss_image(item, desc_raw, idx)
        rich_summary, real_img, _ = enrich_article_from_page(link, summary, img_url)
        cat = detect_category(title, rich_summary, default_cat)
        results.append(
            make_article(title, link, rich_summary, source_name, cat, date_str, day_str, month_str, ts, real_img)
        )
    return results


def fetch_html_links(
    base_url: str,
    source_name: str,
    default_cat: str,
    href_regex: str,
    limit: int = 6,
) -> list[dict]:
    raw_html = fetch_url(base_url)
    matches = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', raw_html, flags=re.S | re.I)
    now = datetime.now()
    default_date = (now.strftime("%d/%m/%Y"), now.strftime("%d"), f"Th{now.month}", now.timestamp())
    results = []
    seen_href = set()
    for href, inner in matches:
        if not re.search(href_regex, href, re.I):
            continue
        title = strip_html(inner)
        if len(title) < 22 or not is_forestry_relevant(title):
            continue
        full_url = urllib.parse.urljoin(base_url, href)
        if full_url in seen_href:
            continue
        seen_href.add(full_url)
        fallback = FALLBACK_IMAGES[(len(results) + abs(hash(full_url))) % len(FALLBACK_IMAGES)]
        rich_summary, real_img, parsed_date = enrich_article_from_page(full_url, title, fallback)
        date_str, day_str, month_str, ts = parsed_date if parsed_date else default_date
        cat = detect_category(title, rich_summary, default_cat)
        results.append(
            make_article(title, full_url, rich_summary, source_name, cat, date_str, day_str, month_str, ts, real_img)
        )
        if len(results) >= limit:
            break
    return results


def main():
    all_articles = []

    rss_sources = [
        ("https://vnforest.gov.vn/feed/", "Cục Lâm nghiệp và Kiểm lâm (vnforest.gov.vn)", "Cục Lâm nghiệp - Kiểm lâm", 8),
        ("https://nongnghiepmoitruong.vn/lam-nghiep.rss", "Báo Nông nghiệp & Môi trường (nongnghiepmoitruong.vn)", "Báo chí Lâm nghiệp", 12),
    ]
    for url, sname, cat, lim in rss_sources:
        try:
            got = fetch_rss_source(url, sname, cat, lim)
            print(f"RSS {url} -> {len(got)} articles")
            all_articles.extend(got)
        except Exception as e:
            print(f"RSS warn {url}: {e}")

    html_sources = [
        ("https://mae.gov.vn/", "Bộ Nông nghiệp và Môi trường (mae.gov.vn)", "Bộ NN&MT", r"\.htm", 5),
        ("https://kiemlam.lamdong.gov.vn/", "Chi cục Kiểm lâm Lâm Đồng (kiemlam.lamdong.gov.vn)", "Cục Lâm nghiệp - Kiểm lâm", r"/News/.+/\d{4}/", 5),
        ("https://baomoi.com/tim-kiem/b%E1%BA%A3o-v%E1%BB%87-r%E1%BB%ABng.epi", "Báo Mới - Bảo vệ rừng (baomoi.com)", "Báo chí Lâm nghiệp", r"-c\d+\.epi$", 6),
    ]
    for url, sname, cat, rx, lim in html_sources:
        try:
            got = fetch_html_links(url, sname, cat, rx, lim)
            print(f"HTML {url} -> {len(got)} articles")
            all_articles.extend(got)
        except Exception as e:
            print(f"HTML warn {url}: {e}")

    # Nạp các bài viết cũ đã có trong auto-news.json để KHÔNG xóa bài cũ
    existing_articles = []
    if OUT_PATH.exists():
        try:
            old_payload = json.loads(OUT_PATH.read_text(encoding="utf-8"))
            if isinstance(old_payload.get("articles"), list):
                existing_articles = old_payload["articles"]
        except Exception:
            existing_articles = []

    def parse_vi_date_ts(art: dict) -> float:
        if isinstance(art.get("timestamp"), (int, float)) and art["timestamp"] > 0:
            return float(art["timestamp"])
        d = (art.get("date") or "").strip()
        m = re.match(r"^(\d{1,2})/(\d{1,2})/(\d{4})$", d)
        if m:
            try:
                return datetime(int(m.group(3)), int(m.group(2)), int(m.group(1))).timestamp()
            except Exception:
                pass
        return 0.0

    # Gộp bài mới + bài cũ (ưu tiên bản mới hơn nếu trùng link/tiêu đề, không xóa bài cũ)
    merged_by_key = {}
    for art in existing_articles + all_articles:
        url_key = (art.get("sourceUrl") or "").strip()
        title_key = (art.get("title") or "").strip().lower()
        key = url_key or title_key
        if not key:
            continue
        # Tránh trùng lặp theo tiêu đề nếu khác URL
        dup_title = any(
            (existing.get("title") or "").strip().lower() == title_key
            for k, existing in merged_by_key.items()
            if k != key
        )
        if dup_title and key not in merged_by_key:
            continue
        art["_ts"] = parse_vi_date_ts(art)
        merged_by_key[key] = art

    unique = list(merged_by_key.values())
    # Sắp xếp giảm dần theo ngày tháng (bài mới nhất lên đầu)
    unique.sort(key=lambda x: x.get("_ts", 0), reverse=True)
    for art in unique:
        art.pop("timestamp", None)
        art.pop("_ts", None)

    vn_tz = timezone(timedelta(hours=7))
    payload = {
        "updatedAt": datetime.now(vn_tz).strftime("%d/%m/%Y %H:%M (GMT+7)"),
        "total": len(unique),
        "articles": unique[:500],
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(payload['articles'])} articles (preserved old + added new, sorted by date) to {OUT_PATH}")


if __name__ == "__main__":
    main()
