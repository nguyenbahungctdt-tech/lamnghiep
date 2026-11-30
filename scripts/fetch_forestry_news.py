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
    clean_summary = summary.strip()
    if len(clean_summary) > 210:
        clean_summary = clean_summary[:207].rstrip() + "..."
    if not clean_summary:
        clean_summary = title

    copyright_notice = f"© Bản quyền thuộc về {source_name}"
    attributed_content = (
        f"{clean_summary}\n\n"
        f"────────────────────────\n"
        f"{copyright_notice}.\n"
        f"Trang Thông tin Lâm nghiệp - Gis.vn chỉ trích dẫn tiêu đề, tóm tắt ngắn và dẫn nguồn liên kết gốc nhằm phục vụ tra cứu nghiệp vụ Lâm nghiệp, Kiểm lâm, Bảo vệ rừng, Chủ rừng.\n\n"
        f"Đọc toàn văn bài viết tại nguồn chính thức:\n{link}"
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
        "readTime": "Tin trích dẫn nguồn",
        "image": img_url,
        "summary": clean_summary,
        "content": attributed_content,
        "tags": ["Tự động cập nhật", category],
        "status": "approved",
    }


def fetch_url(url: str) -> str:
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ForestryPortalBot/1.0"},
    )
    return urllib.request.urlopen(req, context=ctx, timeout=20).read().decode("utf-8", "ignore")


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


def fetch_rss_source(url: str, source_name: str, default_cat: str, limit: int = 12) -> list[dict]:
    raw_xml = fetch_url(url)
    root = ET.fromstring(raw_xml)
    items = root.findall(".//item")[:limit]
    results = []
    for idx, item in enumerate(items):
        title = strip_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        desc_raw = item.findtext("description") or ""
        summary = strip_html(desc_raw)
        if not title or not link:
            continue
        if not is_forestry_relevant(title, summary):
            continue
        date_str, day_str, month_str, ts = parse_rss_date(item.findtext("pubDate") or "")
        img_url = extract_rss_image(item, desc_raw, idx)
        cat = detect_category(title, summary, default_cat)
        results.append(
            make_article(title, link, summary, source_name, cat, date_str, day_str, month_str, ts, img_url)
        )
    return results


def fetch_html_links(
    base_url: str,
    source_name: str,
    default_cat: str,
    href_regex: str,
    limit: int = 8,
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
        cat = detect_category(title, "", default_cat)
        img_url = FALLBACK_IMAGES[len(results) % len(FALLBACK_IMAGES)]
        results.append(
            make_article(title, full_url, title, source_name, cat, date_str, day_str, month_str, ts - len(results), img_url)
        )
        if len(results) >= limit:
            break
    return results


def main():
    all_articles = []

    rss_sources = [
        ("https://vnforest.gov.vn/feed/", "Cục Lâm nghiệp và Kiểm lâm (vnforest.gov.vn)", "Cục Lâm nghiệp - Kiểm lâm", 10),
        ("https://nongnghiepmoitruong.vn/lam-nghiep.rss", "Báo Nông nghiệp & Môi trường (nongnghiepmoitruong.vn)", "Báo chí Lâm nghiệp", 14),
    ]
    for url, sname, cat, lim in rss_sources:
        try:
            got = fetch_rss_source(url, sname, cat, lim)
            print(f"RSS {url} -> {len(got)} forestry articles")
            all_articles.extend(got)
        except Exception as e:
            print(f"RSS warn {url}: {e}")

    html_sources = [
        ("https://mae.gov.vn/", "Bộ Nông nghiệp và Môi trường (mae.gov.vn)", "Bộ NN&MT", r"\.htm", 6),
        ("https://kiemlam.lamdong.gov.vn/", "Chi cục Kiểm lâm Lâm Đồng (kiemlam.lamdong.gov.vn)", "Cục Lâm nghiệp - Kiểm lâm", r"/News/.+/\d{4}/", 6),
        ("https://baomoi.com/tim-kiem/l%C3%A2m-nghi%E1%BB%87p.epi", "Báo Mới - Tổng hợp Lâm nghiệp (baomoi.com)", "Báo chí Lâm nghiệp", r"-c\d+\.epi$", 6),
        ("https://baomoi.com/tim-kiem/b%E1%BA%A3o-v%E1%BB%87-r%E1%BB%ABng.epi", "Báo Mới - Tổng hợp Bảo vệ rừng (baomoi.com)", "Báo chí Lâm nghiệp", r"-c\d+\.epi$", 6),
    ]
    for url, sname, cat, rx, lim in html_sources:
        try:
            got = fetch_html_links(url, sname, cat, rx, lim)
            print(f"HTML {url} -> {len(got)} forestry articles")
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
        "total": len(unique[:30]),
        "articles": unique[:30],
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(payload['articles'])} forestry articles to {OUT_PATH}")


if __name__ == "__main__":
    main()
