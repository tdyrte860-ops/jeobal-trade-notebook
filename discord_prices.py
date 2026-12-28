"""Optional authorized Discord aggregation. Publishes only numeric aggregates."""
import json
import os
import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent


def main():
    token = os.environ.get("DISCORD_BOT_TOKEN", "")
    channels = [x.strip() for x in os.environ.get("DISCORD_CHANNEL_IDS", "").split(",") if x.strip()]
    if not token or not channels:
        print("Discord integration is not configured.")
        return
    if not all(x.isdigit() for x in channels):
        raise ValueError("Channel IDs must be numeric.")
    data = json.loads((ROOT / "prices.json").read_text(encoding="utf-8"))
    names = {i["name"].casefold(): i["name"] for i in data["items"]}
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    samples = defaultdict(dict)
    for channel in channels:
        url = f"https://discord.com/api/v10/channels/{channel}/messages?limit=100"
        req = Request(url, headers={"Authorization": "Bot " + token, "User-Agent": "JeobalStudio/1.0"})
        with urlopen(req, timeout=30) as response:
            messages = json.load(response)
        for msg in messages:
            if msg.get("author", {}).get("bot") or not msg.get("author", {}).get("id"):
                continue
            timestamp = datetime.fromisoformat(msg["timestamp"].replace("Z", "+00:00"))
            if timestamp < cutoff:
                continue
            # Accept only explicit per-item price lines to avoid interpreting quantities as prices.
            for line in msg.get("content", "").splitlines():
                match = re.fullmatch(r"\s*(.+?)\s*[:：]\s*([\d,]+(?:\.\d+)?)\s*강방\s*", line)
                if not match:
                    continue
                name = names.get(match[1].strip().casefold())
                value = float(match[2].replace(",", ""))
                author = msg["author"]["id"]
                if name and value > 0 and (author not in samples[name] or timestamp > samples[name][author][0]):
                    samples[name][author] = (timestamp, value)
    for item in data["items"]:
        values = [v for _, v in samples[item["name"]].values()]
        if len(values) < 2:
            continue
        item.update(low=min(values), high=max(values), value=sum(values)/len(values),
                    openEnded=False, discordSamples=len(values),
                    priceText="디스코드 최근 24시간 평균", note="채널별 최근 100개 메시지 중 형식 일치 항목")
    data["discordEnabled"] = True
    (ROOT / "prices.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Discord aggregates applied; no message text or author IDs were saved.")


if __name__ == "__main__":
    main()
