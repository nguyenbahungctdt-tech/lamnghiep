import html
import json
import re
import ssl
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

FEEDS = [
    {
        "url": "https://vnforest.gov.vn/feed/",
        "sourceName": "Cục Lâm nghiệp và Kiểm lâm (vnforest.gov.vn)",
        "defaultCategory": "Cục Lâm nghiệp - Kiểm lâm",
        "limit": 8,
    },
    {
        "url": "https://nongnghiep.vn/lam-nghiep.rss",
        "sourceName": "Báo Nông nghiệp & Môi trường (nongnghiep.vn)",
        "defaultCategory": "Báo chí Lâm nghiệp",
        "limit": 16,
    },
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


def extract_image(item: ET.Element, desc_raw: str, idx: int) -> str:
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


def parse_date(pub_date: str):
    try:
        dt = parsedate_to_datetime(pub_date)
        return (
            dt.strftime("%d/%m/%Y"),
            dt.strftime("%d"),
            f"Th{dt.month}",
            dt.timestamp(),
        )
    except Exception:
        now = datetime.now()
        return now.strftime("%d/%m/%Y"), now.strftime("%d"), f"Th{now.month}", now.timestamp()


def fetch_feed(feed_cfg: dict) -> list[dict]:
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        feed_cfg["url"],
        headers={"User-Agent": "Mozilla/5.0 (compatible; ForestryPortalBot/1.0)"},
    )
    raw_xml = urllib.request.urlopen(req, context=ctx, timeout=20).read().decode("utf-8", "ignore")
    root = ET.fromstring(raw_xml)
    items = root.findall(".//item")[: feed_cfg["limit"]]

    results = []
    for idx, item in enumerate(items):
        title = strip_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        desc_raw = item.findtext("description") or ""
        summary = strip_html(desc_raw)
        if not title or not link:
            continue

        content_raw = ""
        for child in item:
            if child.tag.lower().endswith("encoded") and child.text:
                content_raw = child.text
                break
        full_text = strip_html(content_raw) if content_raw else summary
        if len(summary) > 220:
            summary = summary[:217].rstrip() + "..."

        pub_date = item.findtext("pubDate") or ""
        date_str, day_str, month_str, ts = parse_date(pub_date)
        img_url = extract_image(item, desc_raw + " " + content_raw, idx)

        low = f"{title} {summary}".lower()
        category = feed_cfg["defaultCategory"]
        if any(k in low for k in POLICY_KEYWORDS) and feed_cfg["defaultCategory"] != "Cục Lâm nghiệp - Kiểm lâm":
            category = "Chính sách Lâm nghiệp"

        results.append(
            {
                "id": f"auto-{abs(hash(link)) % 10**9}",
                "title": title,
                "category": category,
                "author": feed_cfg["sourceName"],
                "sourceName": feed_cfg["sourceName"],
                "sourceUrl": link,
                "day": day_str,
                "month": month_str,
                "date": date_str,
                "timestamp": ts,
                "readTime": f"{max(2, len(full_text) // 450)} phút đọc",
                "image": img_url,
                "summary": summary or title,
                "content": f"{full_text}\n\nNguồn trích dẫn: {feed_cfg['sourceName']}\nLiên kết bài gốc: {link}",
                "tags": ["Cập nhật tự động", category],
                "status": "approved",
            }
        )
    return results


def main():
    all_articles = []
    for f in FEEDS:
        try:
            fetched = fetch_feed(f)
            print(f"Fetched {len(fetched)} items from {f['url']}")
            all_articles.extend(fetched)
        except Exception as e:
            print(f"Warning: failed to fetch {f['url']}: {e}")

    # Deduplicate by sourceUrl or title
    seen = set()
    unique = []
    all_articles.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
    for art in all_articles:
        key = art["sourceUrl"]
        if key in seen:
            continue
        seen.add(key)
        art.pop("timestamp", None)
        unique.append(art)

    vn_tz = timezone(timedelta(hours=7))
    payload = {
        "updatedAt": datetime.now(vn_tz).strftime("%d/%m/%Y %H:%M (GMT+7)"),
        "total": len(unique[:24]),
        "articles": unique[:24],
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(payload['articles'])} articles to {OUT_PATH}")


if __name__ == "__main__":
    main()
