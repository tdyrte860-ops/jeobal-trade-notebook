"""Refresh the self-contained published page during the Pages build."""
import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
for script in ("update_prices.py", "discord_prices.py"):
    subprocess.run([sys.executable, str(root / script)], check=True, cwd=root)
data = json.loads((root / "prices.json").read_text(encoding="utf-8"))
page = (root / "index.html").read_text(encoding="utf-8")
start = page.index("window.JEOBAL_PRICES = ") + len("window.JEOBAL_PRICES = ")
end = page.index("</script>", start)
payload = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
(root / "index.html").write_text(page[:start] + payload + ";\n" + page[end:], encoding="utf-8")
