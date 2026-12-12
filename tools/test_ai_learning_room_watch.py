"""Offline tests using small synthetic fixtures."""
import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import ai_learning_room_watch as ow

TODAY = dt.date(2026, 6, 12)
DIR = Path(__file__).parent / "fixtures"
SAMPLES = {
    url: (DIR / f"{file}.html").read_text(encoding="utf-8")
    for url, file in zip(ow.SOURCES.values(), ("chatgpt", "claude", "gemini"))
}


def replay(previous=None, pages=None):
    return ow.watch(TODAY, previous or {}, (pages or SAMPLES).__getitem__)


class WatchTests(unittest.TestCase):
    def test_parse_all_three_sources(self):
        report, state, partial = replay()
        self.assertFalse(partial)
        self.assertEqual([len(group) for group in state.values()], [2, 2, 2])
        self.assertIn("Baseline only", report)
        for name in ow.ROUTES:
            self.assertIn(f"`{name}`", report)
        self.assertNotIn("scripts", report)
        self.assertNotIn("2042", report)
        self.assertNotIn("2025", report)

    def test_unchanged(self):
        _, state, _ = replay()
        report, same, partial = replay(state)
        self.assertFalse(partial)
        self.assertEqual(state, same)
        self.assertEqual(report.count("No difference"), 3)
        self.assertNotIn("- [ ]", report)

    def test_queue_new_and_amended_dates(self):
        _, state, _ = replay()
        pages = SAMPLES.copy()
        key = ow.SOURCES["Claude"]
        pages[key] = ("<div>Jun 12, 2026</div><h2>New topic</h2>" +
                      pages[key].replace("drafting", "considerations"))
        report, latest, partial = replay(state, pages)
        self.assertFalse(partial)
        self.assertIn("2026-06-12 · Newly seen", report)
        self.assertIn("2026-06-11 · Edited", report)
        self.assertIn("No keyword match", report)
        self.assertNotEqual(latest, state)

    def test_fragment_and_markup_handling(self):
        _, state, _ = replay()
        pages = SAMPLES.copy()
        key = ow.SOURCES["ChatGPT"]
        pages[key] = "<h1>June 12, 2026</h1><p>![x](https://wrong.invalid)</p>"
        report, preserved, partial = replay(state, pages)
        self.assertEqual(state, preserved)
        self.assertTrue(partial)
        self.assertIn("Limited coverage", report)
        self.assertIn("Dates no longer visible", report)
        self.assertNotIn("](https://wrong", report)

    def test_successful_sources_still_advance(self):
        _, state, _ = replay()
        pages = SAMPLES.copy()
        pages[ow.SOURCES["ChatGPT"]] = "<main>Sorry, please log in</main>"
        pages[ow.SOURCES["Claude"]] = pages[ow.SOURCES["Claude"]].replace("email", "writing")
        report, saved, partial = replay(state, pages)
        self.assertTrue(partial)
        self.assertIn("Edited", report)
        self.assertEqual(state["ChatGPT"], saved["ChatGPT"])
        self.assertNotEqual(state["Claude"], saved["Claude"])

    def test_network_failure_retains_old_state(self):
        _, state, _ = replay()
        def limited(url):
            if url == ow.SOURCES["ChatGPT"]:
                raise TimeoutError
            return SAMPLES[url]
        report, kept, partial = ow.watch(TODAY, state, limited)
        self.assertTrue(partial)
        self.assertIn("TimeoutError", report)
        self.assertEqual(state, kept)
        self.assertEqual(report.count("No difference"), 2)

    def test_redirect_or_missing_notes(self):
        _, state, _ = replay()
        for bad in ("<div>Sign in</div>", "<p>June 11, 2026</p>",
                    "<div>Feb 5, 2026</div><p>Old notes</p>",
                    "<h1>Jun 13, 2026</h1><p>Future</p>",
                    "<h2>Jun 2, 2026</h2><p>Regressed</p>"):
            with self.subTest(bad=bad):
                pages = SAMPLES.copy()
                pages[ow.SOURCES["ChatGPT"]] = bad
                report, kept, partial = replay(state, pages)
                self.assertTrue(partial)
                self.assertEqual(kept, state)
                self.assertIn("Manual check required", report)

    def test_read_state_and_reject_unknown_fields(self):
        _, state, _ = replay()
        with tempfile.TemporaryDirectory() as out:
            path = Path(out) / "baseline.json"
            path.write_text(json.dumps(state), encoding="utf-8")
            self.assertEqual(ow.load_state(path), state)
            path.write_text('{"bad": {}}', encoding="utf-8")
            with self.assertRaises(ValueError):
                ow.load_state(path)

    def test_main_writes_report_even_on_partial_failure(self):
        with tempfile.TemporaryDirectory() as out:
            report, state = Path(out) / "review.md", Path(out) / "baseline.json"
            with patch("sys.argv", ["watch", "--report", str(report), "--state", str(state)]), \
                 patch.object(ow, "watch", return_value=("Review", {}, True)):
                with self.assertRaises(SystemExit):
                    ow.main()
            self.assertEqual(report.read_text(encoding="utf-8"), "Review")
            self.assertEqual(ow.load_state(state), {})


if __name__ == "__main__":
    unittest.main()
