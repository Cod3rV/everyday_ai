# Maintain the curriculum for AI Learning Room

A maintainer can run this optional watch to find changes worth reviewing. It needs Python 3.10+ and an internet connection for the scan. It uses the standard library. No AI account, API key or personal token is required. The site runs independently.

## Run locally

From the repository root, run the offline tests and then the scan.

```sh
python3 -B -m unittest discover -s tools -p 'test_ai_learning_room_watch.py' -v
python3 tools/ai_learning_room_watch.py
```

Open `watch-output/review.md`. Keep `watch-output/baseline.json` in place for the next comparison. These are local working files. To recover missing history, copy a prior run’s baseline into that folder before scanning again.

## Enable the GitHub workflow

1. In your copy, add [ai-learning-room-watch.yml](ai-learning-room-watch.yml) as `.github/workflows/ai-learning-room-watch.yml` on the default branch. Keep the Python files and fixtures under `tools/`.
2. Enable GitHub Actions if necessary. Select **Actions → AI Learning Room curriculum watch → Run workflow** on that branch.
3. Read the job summary. The **ai-learning-room-review** artifact contains the Markdown queue and JSON baseline. A failed source check marks the run incomplete after the report is attached. Read the available findings and inspect the failing source manually.

Scans run on Mondays at 13:17 UTC. Thursday’s scheduled job only reads the [Actions cache](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) to reduce seven-day idle eviction. GitHub may delay or skip [scheduled jobs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Normal Actions usage limits apply. Disable the workflow in Actions to stop both jobs.

The template gives checkout read access. Its only outputs are a job summary, an artifact and a cache of dates and hashes. It cannot publish changes to the site.

## Read the queue

The script reads the first English page of [ChatGPT release notes](https://help.openai.com/en/articles/6825453-chatgpt-release-notes), [Claude’s changelog](https://claude.com/changelog) and [Google Workspace’s Gemini app updates](https://workspaceupdates.googleblog.com/search/label/Gemini%20App). The Google feed covers Workspace announcements and can omit consumer features. No source promises availability on every account.

| Report label | What to do |
| --- | --- |
| Baseline only | First run or lost cache. Check the latest date and the last 14 days shown. |
| Newly seen or edited | Review every item on that date. A text change could be a correction or a layout change. |
| Missing dates or limited coverage | Check pagination, date formatting and the publisher’s own page. |
| Manual check required | Check the link directly. Blocked requests, unreadable dates or a newest entry over 45 days old trigger this warning. Prior hashes remain available for a retry. |

Comparisons cover at most 90 days of dated text. Several announcements can share a date. The first few words help locate it. Each suggested lesson or Model check test includes the matching keyword. For example, “web search” points to `search`, while “memory” can point to both `memory` and `past`. The rules in `ROUTES` can miss changes or match unrelated items. Read the full vendor note before drawing conclusions.

## Make a curriculum change

1. Identify the affected product and the exact claim. Collect the release date, primary URL, eligible plans, rollout limits and any contradictory evidence.
2. Reproduce the relevant test with fictional information when possible. Distinguish what the vendor announced from what you observed on one setup.
3. Review the matching lesson and its entry in `docs/review-data.js`. Record any uncertainty. Update the lesson, test and review metadata together when warranted.
4. Preview the affected route. For a consequential change, a second reader can help check the source and wording before you merge. Review reports and dates alone never certify a lesson.

## Check a revised snapshot

See [Review format](REVIEW-FORMAT.md). At the repository root, run the Python structure check and, if Node.js 20+ is available, the optional regression tests for the teaching examples.

```sh
python3 -B tools/check_snapshot.py
node tools/test_learning.mjs
node tools/test_scenarios.mjs
node tools/test_extras.mjs
node tools/type-check.mjs
```
