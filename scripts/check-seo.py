"""Validate static SEO metadata and canonical domain without dependencies."""
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "kartikchawla.in"
BASE = f"https://{DOMAIN}/"
PAGES = {"index.html": BASE, "resume.html": BASE + "resume.html", "terminal.html": BASE + "terminal.html"}
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []
        self.title = []
        self.schemas = []
        self.in_title = False
        self.in_schema = False
        self.in_head = False
        self.schema = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta.setdefault(key, []).append(a.get("content", ""))
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonicals.append(a.get("href"))
        elif tag == "title":
            self.in_title = True
        elif tag == "script" and a.get("type") == "application/ld+json":
            self.in_schema = True
            self.schema = []

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script" and self.in_schema:
            self.schemas.append(json.loads("".join(self.schema)))
            self.in_schema = False
        if tag == "head":
            self.in_head = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)
        if self.in_schema:
            self.schema.append(data)


def check(condition, message):
    if not condition:
        raise ValueError(message)


def run():
    check((ROOT / "CNAME").read_text().strip() == DOMAIN, "CNAME must equal the primary domain")
    check((ROOT / ".nojekyll").is_file(), "Missing .nojekyll")
    robots = (ROOT / "robots.txt").read_text().splitlines()
    check(f"Sitemap: {BASE}sitemap.xml" in robots, "Incorrect robots.txt sitemap URL")
    check("User-agent: *" in robots and "Allow: /" in robots and "Disallow: /" not in robots,
          "Check robots.txt crawl rules")
    sitemap = ET.parse(ROOT / "sitemap.xml")
    locations = [node.text for node in sitemap.findall("s:url/s:loc", NS)]
    check(sorted(locations) == sorted(PAGES.values()), "Sitemap URLs must equal the public canonical URLs")
    titles, descriptions = set(), set()
    for filename, canonical in PAGES.items():
        head = Head()
        head.feed((ROOT / filename).read_text(encoding="utf-8"))
        check(head.canonicals == [canonical], f"{filename}: missing/incorrect canonical")
        required = ["description", "robots", "og:url", "og:title", "og:description", "og:image", "og:image:alt",
                    "twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]
        for key in required:
            check(len(head.meta.get(key, [])) == 1 and bool(head.meta[key][0].strip()),
                  f"{filename}: missing, empty or duplicate {key}")
        title = "".join(head.title).strip()
        description = head.meta["description"][0]
        check(title and title not in titles and description not in descriptions, f"{filename}: title or description is empty/duplicate")
        titles.add(title)
        descriptions.add(description)
        check(head.meta["og:url"] == [canonical], f"{filename}: og:url mismatch")
        for key in ("og:image", "twitter:image"):
            image = urlparse(head.meta[key][0])
            check(image.scheme == "https" and image.netloc == DOMAIN, f"{filename}: {key} must use the canonical domain")
            check((ROOT / image.path.lstrip("/")).is_file(), f"{filename}: social image is missing")
        check(head.schemas and all(s.get("@context") == "https://schema.org" for s in head.schemas),
              f"{filename}: missing or invalid schema.org JSON-LD")
        print(f"OK {filename}: {canonical}")
    print("SEO checks passed.")


if __name__ == "__main__":
    try:
        run()
    except (ValueError, OSError, ET.ParseError) as exc:
        print(f"SEO check failed: {exc}", file=sys.stderr)
        sys.exit(1)
