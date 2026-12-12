"""Report changes in dated provider notes. No account, browser, or API key needed."""
import argparse
import datetime as dt
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

SOURCES = {
    "ChatGPT": "https://help.openai.com/en/articles/6825453-chatgpt-release-notes",
    "Claude": "https://claude.com/changelog",
    "Gemini app · Workspace": "https://workspaceupdates.googleblog.com/search/label/Gemini%20App",
}
# Keep these terms specific enough that common boilerplate rarely triggers them.
ROUTES = {
    "predict": r"temperature|sampling|tokens?|reasoning|model picker|new model",
    "context": r"context|chat history|summari[sz]\w*|long conversations?|personalization",
    "proof": r"citations?|hallucinations?|accuracy|grounding|fact[- ]check\w*|sources?",
    "map": r"embeddings?|semantic search|vector\w*|recommendations?",
    "tools": r"tools?|agents?|plugins?|connectors?|actions?|permissions?|connected apps|computer use",
    "memory": r"memories|memory|remember\w*|personalization|training|chat history",
    "dinner": r"recipes?|meal plan\w*|ingredients?|cooking|grocer\w*",
    "email": r"emails?|drafting|gmail|outlook|writ\w* style",
    "plan": r"schedul\w*|calendars?|reminders?|tasks?|time management",
    "search": r"web search|search the web|browse the web|browsing|live results|internet access",
    "file": r"uploads?|uploaded|files?|documents?|pdfs?|attachments?|spreadsheets?",
    "past": r"memories|memory|saved preferences?|recall|chat history|past chats?|across chats",
}
MODELS = {"search", "file", "past"}
DAY = re.compile(
    r"(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+)?"
    r"([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)", re.I)
CUT = 90
STALE = 45


class Blocks(HTMLParser):
    """Preserve block boundaries. Omit scripts, style and navigation."""
    skip = {"style", "script", "nav", "footer", "noscript", "svg", "template", "aside"}
    breaks = {"p", "div", "section", "article", "li", "br", "time", "hr",
              "tr", "td", "h1", "h2", "h3", "h4", "h5", "h6"}

    def __init__(self):
        super().__init__()
        self.ignored = []
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in self.skip:
            self.ignored.append(tag)
        elif not self.ignored and tag in self.breaks:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if self.ignored and tag == self.ignored[-1]:
            self.ignored.pop()
        elif not self.ignored and tag in self.breaks:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.ignored:
            self.parts.append(re.sub(r"\s+", " ", data))

    def lines(self):
        return [s for line in "".join(self.parts).split("\n") if (s := " ".join(line.split()))]


def day_of(line):
    match = DAY.fullmatch(line)
    if not match:
        return None
    month, day, year = match.groups()
    names = "jan feb mar apr may jun jul aug sep oct nov dec".split()
    try:
        return dt.date(int(year), names.index(month.lower()[:3]) + 1, int(day))
    except ValueError:
        return None


def parse(html, today):
    p = Blocks()
    p.feed(html)
    p.close()
    groups, current = {}, None
    for line in p.lines():
        day = day_of(line)
        if day:
            if day > today:
                raise ValueError("future release date found, inspect date boundaries")
            if (today - day).days > CUT and groups:
                break
            current = groups.setdefault(day.isoformat(), [])
        elif current is not None and line.lower() not in {"copy link", "read more"}:
            current.append(line)
    if not groups:
        raise ValueError("no dated sections, page blocked or markup changed")
    newest = dt.date.fromisoformat(max(groups))
    if (today - newest).days > STALE:
        raise ValueError(f"possibly stale, newest parsed entry is {newest}")
    if not any(groups.values()) or not groups[max(groups)]:
        raise ValueError("missing release text, inspect the source")
    return {d: " ".join(lines) for d, lines in sorted(groups.items(), reverse=True)
            if lines and (today - dt.date.fromisoformat(d)).days <= CUT}


def fetch(url):
    request = Request(url, headers={"User-Agent": "AIPracticeRoomCurriculumWatch/1.0",
                                    "Accept-Language": "en-US,en;q=0.9"})
    with urlopen(request, timeout=25) as response:
        target = urlsplit(response.geturl())
        if target.scheme != "https" or target.hostname != urlsplit(url).hostname:
            raise ValueError("source redirected to a different host or scheme")
        if response.headers.get_content_type() != "text/html":
            raise ValueError("expected an HTML release page")
        data = response.read(8000001)
        if len(data) > 8000000:
            raise ValueError("page larger than 8 MB, check for a site redesign")
        return data.decode("utf-8", errors="replace")


def candidates(text):
    matches = []
    for key, regex in ROUTES.items():
        m = re.search(r"\b(?:" + regex + r")\b", text, re.I)
        if m:
            kind = "test" if key in MODELS else "lesson"
            term = " ".join(re.findall(r"[a-z0-9-]+", m[0].lower()))
            matches.append(f"{kind} `{key}` ({term})")
    return ", ".join(matches) or "No keyword match. Check the scope manually."


def compact_heading(text):
    # Untrusted vendor text is never a link, HTML, command or filename.
    return " ".join(re.findall(r"[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*", text)[:8])[:96]


def load_state(path):
    if not path.exists():
        return {}
    saved = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(saved, dict):
        raise ValueError("expected a map")
    for name, entries in saved.items():
        if name not in SOURCES or not isinstance(entries, dict):
            raise ValueError("unknown source or state format")
        for day, digest in entries.items():
            if dt.date.fromisoformat(day).isoformat() != day or not re.fullmatch("[0-9a-f]{64}", digest):
                raise ValueError("invalid saved date or digest")
    return saved


def watch(today, previous, loader=fetch):
    lines = [
        f"# The AI Practice Room curriculum watch · {today} UTC", "",
        "Use this queue to investigate product changes. Matches suggest where to look. "
        "No lesson, capability or learner record has been changed.", "",
        "1. Open each source and look for the date shown. Check all entries on that date.",
        "2. Confirm product, model, plan, region and rollout limits. Repeat the relevant test.",
        "3. Record the evidence and mark uncertain findings for review. Publish only after review.",
        "",
    ]
    updated = previous.copy()
    incomplete = False
    for source, url in SOURCES.items():
        lines.extend([f"## [{source}]({url})", ""])
        old = previous.get(source, {})
        try:
            notes = parse(loader(url), today)
            if old and max(notes) < max(old):
                raise ValueError("newest entry moved backwards, inspect source freshness")
        except (ValueError, OSError, HTTPException, EOFError, AssertionError) as exc:
            message = str(exc) if type(exc) is ValueError else type(exc).__name__
            lines.extend([f"**Manual check required.** {message}. Previous baseline retained.", ""])
            incomplete = True
            continue
        hashes = {d: hashlib.sha256(txt.encode()).hexdigest() for d, txt in notes.items()}
        lines.append(f"Latest date found · {max(notes)}. Parsed {len(notes)} date group(s).")
        if not old:
            lines.append("**Baseline only.** No earlier snapshot available. Review recent dates below.")
        if len(notes) < 2:
            lines.append("**Limited coverage.** Only one dated section found. "
                         "Previous baseline retained. Check the page directly.")
            incomplete = True
        else:
            updated[source] = hashes
        if old and not set(old).intersection(hashes):
            lines.append("**Coverage gap.** No overlapping date. Compare the intervening period manually.")
            incomplete = True
        missing = sorted(d for d in old if d not in hashes and
                         (today - dt.date.fromisoformat(d)).days <= CUT)
        if missing:
            incomplete = True
            lines.append("**Dates no longer visible.** Check pagination or corrections for " +
                         ", ".join(missing) + ".")
        changed = [d for d, h in hashes.items() if h != old.get(d)]
        lines.append("")
        if not changed:
            lines.append("No difference detected in the dated sections scanned.")
        for day in changed:
            if not old and (today - dt.date.fromisoformat(day)).days > 14 and day != max(notes):
                continue
            label = "Baseline" if not old else "Edited" if day in old else "Newly seen"
            lines.append(f"- [ ] **{day} · {label}** · {compact_heading(notes[day])} …")
            lines.append(f"  - {candidates(notes[day])}")
        lines.append("")
    lines.append("Scope is the first visible page per source and up to 90 days of dated notes. "
                 "Missing dates, changed formatting and keyword ambiguity can cause gaps or false matches.")
    return "\n".join(lines) + "\n", updated, incomplete


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--state", type=Path, default=Path("watch-output/baseline.json"))
    cli.add_argument("--report", type=Path, default=Path("watch-output/review.md"))
    args = cli.parse_args()
    today = dt.datetime.now(dt.timezone.utc).date()
    try:
        previous = load_state(args.state)
    except (ValueError, TypeError, OSError):
        sys.exit("Unreadable baseline. Keep a backup, restore a known baseline or move it before retrying.")
    report, state, partial = watch(today, previous)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(report, encoding="utf-8")
    args.state.parent.mkdir(parents=True, exist_ok=True)
    tmp = args.state.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    tmp.replace(args.state)
    if partial:
        sys.exit("Some sources require a manual check. See the generated report.")


if __name__ == "__main__":
    main()
