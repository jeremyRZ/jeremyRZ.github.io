import json
import os
from urllib.parse import urlencode
from urllib.request import urlopen
import re
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

PROFILE = "-8lB0z4AAAAJ"
URL = f"https://scholar.google.com/citations?user={PROFILE}&hl=en"
LABELS = ("Citations", "h-index", "i10-index")


def parse(html):
    soup = BeautifulSoup(html, "html.parser")
    name = soup.select_one("#gsc_prf_in")
    if not name or not re.search(r"\brui\s+zhao\b", name.get_text(strip=True), re.I):
        raise ValueError("Missing Rui Zhao profile or unexpected response")
    rows = soup.select("#gsc_rsb_st tbody tr")
    values = []
    if len(rows) != 3:
        raise ValueError("Incomplete metrics table")
    for row, label in zip(rows, LABELS):
        cells = row.find_all("td")
        if len(cells) != 3 or cells[0].get_text(strip=True) != label:
            raise ValueError("Unexpected metric layout")
        raw = cells[1].get_text(strip=True)
        if not re.fullmatch(r"[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+", raw):
            raise ValueError("Invalid metric")
        values.append(int(raw.replace(",", "")))
    return validate(values)


def validate(values):
    if any(type(v) is not int or v <= 0 for v in values):
        raise ValueError("Invalid totals")
    citations, h, i10 = values
    if citations < max(h*h, i10*10) or (h >= 10 and i10 < h):
        raise ValueError("Inconsistent metrics")
    return values


def update(page, values, date):
    if page.count('aria-label="Google Scholar metrics"') != 1 or PROFILE not in page:
        raise ValueError("Unexpected homepage")
    start = page.index('aria-label="Google Scholar metrics"')
    end = page.index("<a", page.index('class="scholar-metrics-note"', start))
    block = page[start:end]
    for label, value in zip(LABELS, values, strict=True):
        pattern = r"(<strong>)([\d,]+)(</strong>\s*<span>" + re.escape(label) + r"</span>)"
        matches = re.findall(pattern, block)
        if len(matches) != 1 or value < int(matches[0][1].replace(",", "")) * .8:
            raise ValueError(f"Check homepage or large decrease for {label}")
        block = re.sub(pattern, lambda m: m[1] + f"{value:,}" + m[3], block)
    block, count = re.subn(r"last refreshed [A-Za-z]+ \d{1,2}, \d{4}\.", f"last refreshed {date}.", block)
    if count != 1:
        raise ValueError("Missing refresh date")
    return page[:start] + block + page[end:]


def parse_api(data):
    if data["search_parameters"]["author_id"] != PROFILE or not re.search(
        r"\brui\s+zhao\b", data["author"]["name"], re.I
    ):
        raise ValueError("Wrong profile")
    totals = {k: v["all"] for row in data["cited_by"]["table"] for k, v in row.items()}
    return validate([totals[k] for k in ("citations", "h_index", "i10_index")])


def fetch():
    key = os.getenv("SERPAPI_KEY")
    if key:
        params = urlencode(dict(engine="google_scholar_author", author_id=PROFILE, hl="en", api_key=key))
        try:
            with urlopen("https://serpapi.com/search.json?" + params, timeout=60) as response:
                data = json.load(response)
        except Exception:
            raise RuntimeError("SerpApi request failed") from None
        return parse_api(data)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        tab = browser.new_page(locale="en-US")
        response = tab.goto(URL, wait_until="domcontentloaded", timeout=45000)
        print("Scholar status", response.status, tab.title()[:80])
        if not response.ok:
            raise RuntimeError(f"Scholar HTTP {response.status}")
        values = parse(tab.content())
        browser.close()
    return values


if __name__ == '__main__':
    path = Path('index.html')
    values = fetch()
    today = datetime.now(ZoneInfo("Asia/Macau")).strftime("%B %d, %Y").replace(" 0", " ")
    result = update(path.read_bytes().decode("utf-8"), values, today)
    print(dict(zip(LABELS, values)), today)
    path.write_bytes(result.encode("utf-8"))
