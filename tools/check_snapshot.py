"""Check structure and internal references of the GitHub edition. No network calls."""
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent.parent / "docs"
text = (root / "review-data.js").read_text(encoding="utf-8").strip()
data = json.loads(text.removeprefix("const reviewData = ").removesuffix(";"))
categories = {"Perception","Agency","Adaptation","Research","Reasoning","Memory"}
states = {"Verified","Updated","Under review","Contested","Archived"}
ids = {"predict","context","proof","map","tools","memory","dinner","email","plan"}
checked = date.fromisoformat(data["checked"])
vendors = [name for name, _ in data["coverage"]]
if vendors != ["OpenAI", "Anthropic", "Google"]:
    raise ValueError("Keep the three vendor coverage entries in order.")
for name, coverage in data["coverage"]:
    if coverage not in {"checked","unavailable","partial"}:
        raise ValueError("Unknown review coverage for " + name)
seen = set()
for e in data["entries"]:
    uid = e["id"]
    def check(ok, field):
        if not ok:
            raise ValueError(f"{uid} needs a valid {field}")
    check(re.fullmatch("[a-z][a-z0-9-]{2,67}", uid) and uid not in seen, "unique ID")
    seen.add(uid)
    check(date.fromisoformat(e["date"]) <= date.fromisoformat(e["reviewed"]) <= checked, "date")
    check(isinstance(e["lessons"], list) and e["lessons"] and set(e["lessons"]) <= ids, "lessons list")
    check(e["probe"] in {"","search","past","file"}, "probe")
    check(e["status"] in states, "status")
    check(e["category"] in categories, "category")
    for key in ("title","change","test","product","scope","url"):
        check(isinstance(e[key], str) and 0 < len(e[key].strip()) <= 650, key)
    parsed = urlsplit(e["url"])
    check(parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password, "HTTPS link")
if not seen:
    raise ValueError("At least one review entry is required.")
for mission in ids:
    if not (root / "art" / f"{mission}.webp").is_file():
        raise ValueError("Missing art for " + mission)
print(f"Validated {len(seen)} entries and {len(ids)} missions. Confirm claims against the sources separately.")
