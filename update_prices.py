"""Read the public community price table. No Discord messages are accessed."""
import argparse
import json
import re
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
SOURCE = "https://funsoft.co.kr/rpg/"


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.row = None
        self.cell = None
        self.rows = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "tr":
            self.row = {}
        elif tag == "td" and self.row is not None:
            self.cell = attrs.get("data-label")
            if self.cell:
                self.row[self.cell] = ""

    def handle_data(self, data):
        if self.row is not None and self.cell:
            self.row[self.cell] += data

    def handle_endtag(self, tag):
        if tag == "td":
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if "아이템" in self.row and "가치" in self.row:
                self.rows.append(self.row)
            self.row = None


def parse_rate(text):
    text = text.replace(",", "").replace(" ", "")
    match = re.search(r"([\d.]+)(?:~([\d.]+))?개당([\d.]+)(?:~([\d.]+))?강방", text)
    if not match:
        return None
    count = float(match[1])
    if count <= 0:
        return None
    low = float(match[3]) / count
    high = float(match[4] or match[3]) / count
    return {"low": low, "high": high, "value": (low + high) / 2,
            "openEnded": "+" in text}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", type=Path)
    args = parser.parse_args()
    if args.file:
        html = args.file.read_text(encoding="utf-8-sig")
    else:
        with urlopen(Request(SOURCE, headers={"User-Agent": "JeobalStudio/1.0"}), timeout=40) as response:
            html = response.read().decode("utf-8")
    table = TableParser()
    table.feed(html)
    items = []
    seen = set()
    for row in table.rows:
        name = row["아이템"].strip()
        price = row["가치"].strip()
        rate = parse_rate(price)
        if not name or not rate or name in seen:
            continue
        seen.add(name)
        popularity = re.search(r"(\d+)/10", row.get("인기", ""))
        items.append({"name": name, "priceText": price, **rate,
                      "popularity": int(popularity[1]) if popularity else None,
                      "note": row.get("특이사항", "").strip()})
    if len(items) < 20:
        raise RuntimeError("Unexpected source format. Existing data was left unchanged.")
    result = {"source": SOURCE, "fetchedAt": datetime.now(timezone.utc).isoformat(),
              "items": items}
    (ROOT / "prices.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(items)} items")


if __name__ == "__main__":
    main()
