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


def enrich_article_from_page(url: str, existing_summary: str, existing_img: str) -> tuple[str, str]:
    """Lấy ảnh đại diện thật (og:image) và tóm tắt dài hơn (450-650 ký tự) từ trang gốc."""
    best_img = existing_img
    best_summary = existing_summary
    try:
        page_html = fetch_url(url, timeout=10)

        # 1. Lấy og:image / twitter:image / ảnh trong bài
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
            if cand.startswith("http") and not any(bad in cand.lower() for bad in ["logo", "icon", "avatar", "banner-default"]):
                best_img = cand

        # 2. Lấy og:description / meta description + các đoạn <p> đầu tiên
        og_desc = re.search(
            r'<meta[^>]+(?:property=["\']og:description["\']|name=["\']description["\'])[^>]+content=["\']([^"\']+)["\']',
            page_html,
            re.I,
        )
        desc_text = strip_html(og_desc.group(1)) if og_desc else ""

        # Lấy các đoạn văn có độ dài > 60 ký tự trong bài
        paras = re.findall(r"<p[^>]*>(.*?)</p>", page_html, flags=re.S | re.I)
        clean_paras = []
        for p in paras:
            pt = strip_html(p)
            if len(pt) >= 70 and not any(skip in pt.lower() for skip in ["cookie", "copyright", "bản quyền", "đăng nhập", "theo dõi chúng tôi"]):
                clean_paras.append(pt)
            if len(" ".join(clean_paras)) >= 550:
                break

        combined = ""
        if clean_paras:
            if desc_text and desc_text[:40].lower() not in clean_paras[0].lower():
                combined = f"{desc_text} {' '.join(clean_paras)}"
            else:
                combined = " ".join(clean_paras)
        elif desc_text:
            combined = desc_text

        if len(combined) > len(best_summary):
            best_summary = combined
    except Exception:
        pass

    return best_summary, best_img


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
    if len(long_summary) > 650:
        long_summary = long_summary[:647].rstrip() + "..."
    if not long_summary:
        long_summary = title

    short_card_summary = long_summary[:260].rstrip() + ("..." if len(long_summary) > 260 else "")

    copyright_notice = f"© Bản quyền thuộc về {source_name}"
    attributed_content = (
        f"TÓM TẮT NỘI DUNG CHÍNH:\n{long_summary}\n\n"
        f"────────────────────────\n"
        f"{copyright_notice}.\n"
        f"Thông tin Lâm nghiệp - Gis.vn chỉ trích dẫn tiêu đề, phần tóm tắt nội dung và liên kết nguồn chính thức phục vụ tra cứu nghiệp vụ Lâm nghiệp, Kiểm lâm, Bảo vệ rừng.\n\n"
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
        "readTime": "Tóm tắt chuyên ngành",
        "image": img_url,
        "summary": short_card_summary,
        "content": attributed_content,
        "tags": ["Tự động cập nhật", category],
        "status": "approved",
    }


def extract_rss_image(item: ET.Element, desc_raw: str, idx: int) -> str:
    enc = item.find("enclosure")
    if enc is not None and enc.attrib.get("url"):
        return enc.attrib["url"]
    for tag in item.iter():
        if tag.tag.lower().endswith("content") or tag.tag.lower().endswith("thumbnail"):
            url = tag.attrib.get("url")
            if url and url.startswith("http"):
                return url
    m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', desc_raw or "", re.I)
    if m and m.group(1).startswith("http"):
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
        rich_summary, real_img = enrich_article_from_page(link, summary, img_url)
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
    date_str, day_str, month_str, ts = (
        now.strftime("%d/%m/%Y"),
        now.strftime("%d"),
        f"Th{now.month}",
        now.timestamp(),
    )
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
        rich_summary, real_img = enrich_article_from_page(full_url, title, fallback)
        cat = detect_category(title, rich_summary, default_cat)
        results.append(
            make_article(title, full_url, rich_summary, source_name, cat, date_str, day_str, month_str, ts - len(results), real_img)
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

    seen = set()
    unique = []
    all_articles.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
    for art in all_articles:
        key = art["sourceUrl"]
        title_key = art["title"].lower()
        if key in seen or title_key in seen:
            continue
        seen.add(key)
        seen.add(title_key)
        art.pop("timestamp", None)
        unique.append(art)

    vn_tz = timezone(timedelta(hours=7))
    payload = {
        "updatedAt": datetime.now(vn_tz).strftime("%d/%m/%Y %H:%M (GMT+7)"),
        "total": len(unique[:28]),
        "articles": unique[:28],
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(payload['articles'])} enriched forestry articles to {OUT_PATH}")


if __name__ == "__main__":
    main()
