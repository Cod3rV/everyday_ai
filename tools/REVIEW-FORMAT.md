# How to revise a release note

Open [the current snapshot](../docs/review-data.js). The file contains a single data object so that AI Learning Room can run from a local folder without fetching a JSON file.

1. Read the primary announcement and compare it with the mission’s actual wording. Most new features affect an example or the test setup. The core mechanism may remain the same.
2. Copy an existing entry and replace every field. Add a new ID for a distinct change. Keep the ID when correcting a note. A new review date on an existing ID will bring that note back to readers who marked the earlier version as read.
3. Set the top-level `checked` date to the date of the source review. In `coverage`, use `checked`, `partial` or `unavailable` for each vendor. Preserve prior notes. Use `Archived` for a superseded item.
4. Save, run `python3 -B tools/check_snapshot.py` at the repository root, then open **Updates**. Check the capability filter, lesson links, official URL and suggested experiment. A passing format check cannot verify a factual claim.

| Key | Use |
| --- | --- |
| id | Unique lowercase slug with letters, numbers and hyphens |
| date | Official publication date, YYYY-MM-DD |
| reviewed | Last substantive review of this note, YYYY-MM-DD |
| product | Product, surface and model where applicable |
| category | Perception, Agency, Adaptation, Research, Reasoning or Memory |
| title, change | Plain-language title and the specific change |
| scope | Availability limits and which conclusions remain uncertain |
| test | A short, reproducible experiment using public or fictional details |
| lessons | A list of one or more mission IDs from the table below |
| probe | `search`, `file`, `past` or an empty string |
| url | Direct HTTPS link to the official source |
| status | One of the five review labels below |

| Status | Meaning |
| --- | --- |
| Verified | Evidence supports the stated claim within its stated scope. |
| Updated | A dated source changes the explanation or adds a relevant example. |
| Under review | A potential change needs further investigation. |
| Contested | Credible evidence differs. Preserve the disagreement and explain the scope. |
| Archived | The entry is historical and excluded from the active list. |

| Mission ID | Lesson |
| --- | --- |
| predict | The prediction game |
| context | Context is everything |
| proof | Spot the hallucination |
| map | A map of meaning |
| tools | Did AI really do it? |
| memory | How did it remember? |
| dinner | Fridge remix |
| email | Inbox rescue |
| plan | Clear the clutter |

**Recent updates** displays active notes in date order. The optional **Unread for completed missions** filter uses local progress and read status. When every active note matches, the main list already includes all of them. The archive stays separate. A mission with unresolved evidence carries the review flag. Others use the most recent linked note or the core reference review when there are no changes. If core teaching content changes, update the references and core review date in the interface along with the relevant lesson.
