# AI Learning Room

**AI, made playable.**

**What can an AI assistant actually do, and how would you know?** AI Learning Room is a browser-based lab for curious beginners, instructors and teams. Nine short missions let you change a prediction, check a claim and build a useful prompt. Come back after a product update to see which assumptions still hold.

**Visit here:** https://cod3rv.github.io/everyday_ai/docs/index.html

[![AI Learning Room intro. An astronaut reaches for a star. How does AI choose a word?](docs/media/AI-Learning-Room-Poster.jpg)](docs/media/AI-Learning-Room-Intro.mp4)

[48-second introduction](docs/media/AI-Learning-Room-Intro.mp4) · [Listen to Blue Hour](docs/media/AI-Learning-Room-Blue-Hour.mp3) · [Visual transcript](docs/media/AI-Learning-Room-Intro.txt) · [Three-page field guide](docs/media/AI-Learning-Room-Field-Guide.pdf)

## Licensing

The software uses the MIT License. The original lessons, quizzes, field guide, illustrations, keepsake artwork, video and music are covered separately by [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) to the extent the licensor holds the relevant rights. This distinction also applies to lesson text embedded in code. See [Content license and attribution](CONTENT-LICENSE.md) for coverage, examples and exclusions.

## Start in under a minute

1. Choose **Code**, then **Download ZIP**. Extract the whole folder.
2. Open [docs/index.html](docs/index.html) in a modern browser. Keep the neighboring folders and scripts in place.
3. Watch the 48-second opener or choose **Skip intro**. Select **Start first mission** and choose the ending you think the model will favor. Use **+ Add gold** six times. At this point gold leads with 7 of 16 examples (43.75%). The film adds two more to reach 9 of 18 (50%). Select **Draw 30 endings**. Compare **Model chance** with **This round**, then select **Roll again**. A roll gives you another sample without changing the odds.

The missions run locally with no installation, AI account or API key. The opener plays muted on the first home visit in each tab. Select the speaker for music, or use **Replay intro** on the home page. Reduced motion, data saving and some browser policies may require you to press play. Direct mission links skip the film. The [video and guide](docs/start.html) also have their own page. From GitHub’s file viewer, download the files or use the repository’s published Pages site to run the app.

If your browser restricts local files or storage, run this optional command from the repository root with Python 3 installed. Open [localhost:8000](http://localhost:8000) and use the same address when returning.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

The sun and moon switch in the header changes between light and dark mode without resetting your current task. Your browser remembers the choice. If your device requests reduced motion, the lab pauses the opener and turns off animated card effects.

## Explore the 3D collection

[See the nine keepsakes in motion](docs/media/AI-Learning-Room-Keepsakes.mp4) · 8 seconds, silent

<img src="docs/art/keepsakes/predict.webp" width="76" alt="Letter blocks"> <img src="docs/art/keepsakes/context.webp" width="76" alt="Floating island"> <img src="docs/art/keepsakes/proof.webp" width="76" alt="Planet finder"> <img src="docs/art/keepsakes/map.webp" width="76" alt="Constellation"> <img src="docs/art/keepsakes/tools.webp" width="76" alt="Signal satellite"> <img src="docs/art/keepsakes/memory.webp" width="76" alt="Memory stack"> <img src="docs/art/keepsakes/dinner.webp" width="76" alt="Pasta planet"> <img src="docs/art/keepsakes/email.webp" width="76" alt="Starlight letter"> <img src="docs/art/keepsakes/plan.webp" width="76" alt="Lunar clock">

Choose **3D** on any mission card to pick up its miniature. Drag to turn it over, use the rotation controls, or focus the model and use the arrow keys. **Home** restores the starting view.

Complete the mission to collect that piece. The planet beside the astronaut’s hand and the mission counter both open your flight log. You can inspect any piece before you earn it. A check means you completed the lesson.

## Try the boarding pass test

In **Model check**, choose **File reading**. Imagine an AI was asked to use only a boarding pass. It reports a departure time and a ticket price. Compare each part of the reply with the pass and pick the detail that has no support. Expand **Try this in your AI app** to download the same fictional pass and copy the test prompt. After you run it, open **Log this run** to record what happened. The first pass shows 16:15, just like the film. The time changes on repeat tests after you log a result.

## Pick a learning goal

| Goal | Missions | What you practice |
| --- | --- | --- |
| AI literacy | The prediction game · Context is everything · A map of meaning | Change word odds, adjust a context window and explore similarity with two dimensions. |
| AI judgment | Spot the hallucination · Did AI really do it? · How did it remember? | Distinguish missing evidence from a contradiction, a draft from a confirmed reservation, and stored context from training. |
| AI fluency | Fridge remix · Inbox rescue · Clear the clutter | Specify constraints, choose commitments and check a plan against the time available. |

Each topic has three missions. Choose a topic to keep **Next mission** and **Surprise me** within it. At the end of a mission, open **Try a new example** to apply the idea in a different setting. The answers give immediate feedback. They are optional and do not change your flight log.

The [scenario review](tools/AI-Learning-Room-Scenario-Review.pdf) gives facilitators a fresh question for every mission and describes what to listen for in an explanation. The review records a walkthrough. Test with learners before drawing conclusions about comprehension.

### Try the three everyday missions

- **Fridge remix** lets you change one phrase in a recipe request. Set the servings, time and cookware, then compare a paragraph with a numbered recipe.
- **Inbox rescue** starts with a promise you didn’t mean to make. Select it in the draft, adjust the instructions and compare two tones.
- **Clear the clutter** gives you 30 minutes before a call. Choose three tasks, put the agenda first and repair an overbooked schedule.

Finish any of these missions to copy the prompt you built. Reopen it from the mission library to find that prompt again. **Play again** lets you experiment with different choices.

**Bonus lab.** Finish The prediction game to open Word engine. Give it two or three lines of your own and select a generated word to see its counts. Rewind to explore a different branch.

**For instructors.** Try a ten-minute exercise in pairs. Predict what the most likely ending will be, change the training set and compare two samples. Then ask which part of the result came from the examples and which part came from chance.

## Return after an update

- **Recent updates** links official announcements to the missions they affect. Filter by capability or narrow the list to unread notes for completed missions. Open a note to see a quick test and its source. A release announcement describes a rollout. Access can vary across accounts, plans, regions and settings.
- **Model check** provides three repeatable tests for web search, cross-chat memory and file reading. Run the prompts yourself in an AI app of your choice. Record what you saw, the app and model, and relevant settings. Repeat later and compare runs.
- **Flight log** records mission progress on this browser. Select the progress ring to open it. Bookmarks, quiz scores and test notes also stay in browser storage. Use **Export log** to keep a text copy of your observations. Deleting site data or switching browser profiles can remove access to earlier progress.

## What the lab simulates

The prediction lab uses counts and weighted sampling. Word engine learns neighboring words. The activity map computes straight-line distances between hand-placed points. These small models make individual mechanisms visible. They cannot demonstrate the internal state or full capabilities of a commercial AI system. In **How did it remember?**, two color weights each take a training step toward a target of 1. The chat comparison starts from the original weights and leaves them unchanged. This toy calculation illustrates a difference between prompting and training. The remaining scenes use scripted examples, editable drafts and a time budget. Each debrief explains the limits and links to further reading.

AI Learning Room has no analytics, tracking scripts or AI service calls. External sources open only when selected. Anything you paste into another AI service is subject to its own policies. Use fictional or public information.

## Share or maintain a copy

This GitHub edition includes the **December 11, 2026** review snapshot. It runs independently of any private hosted installation. Its optional GitHub Actions watch builds a review queue for a maintainer. A person checks the findings before updating the public curriculum. No automatic publication is configured.

- To host the static app, put the contents of this repository at the repository root. Under **Settings → Pages**, choose **Deploy from a branch**, your default branch and **/docs**. See [GitHub’s Pages guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- To check release notes, read [Maintainer instructions](tools/MAINTAINERS.md). The included template stays inactive until you add it to your workflows.
- To revise lesson content, start with [the change format](tools/REVIEW-FORMAT.md). Run the offline checks before merging.

## Project layout

| File or folder | Contents |
| --- | --- |
| [docs/](docs/) | Complete browser application and local artwork |
| [docs/typography.css](docs/typography.css) | Shared type sizes, reading order and responsive spacing |
| [docs/catalog.js](docs/catalog.js) | Mission metadata and sources |
| [docs/predict.js](docs/predict.js) and [docs/discover.js](docs/discover.js) | Word counts, sampling, context clues and activity mapping |
| [docs/evidence.js](docs/evidence.js) | Claims, booking records, saved preferences and the training comparison |
| [docs/daily.js](docs/daily.js) and [docs/tasks.js](docs/tasks.js) | Dinner prompt, email editor and timed schedule |
| [docs/missions.css](docs/missions.css) | Shared lesson styles and the prediction and dinner controls |
| [docs/lab.js](docs/lab.js), [docs/lesson.css](docs/lesson.css) and [docs/engine.js](docs/engine.js) | Mission flow, simulations and word generator |
| [docs/updates.js](docs/updates.js) and [docs/review-data.js](docs/review-data.js) | Claim quiz, review status and dated evidence |
| [docs/miniatures.js](docs/miniatures.js), [docs/keepsakes.js](docs/keepsakes.js) and [docs/stardust.css](docs/stardust.css) | Local 3D models, rotation controls, collection and motion |
| [docs/check.js](docs/check.js) | Test prompts and comparison log |
| [docs/media/](docs/media/) | Film, transcript, poster and PDF |
| [tools/](tools/) | Optional release monitor, tests, documentation and media generators |

The illustrations were created for AI Learning Room with generative AI. The film pairs original motion graphics with “Blue Hour,” a gentle electronic instrumental composed for this project. Roboto and Space Grotesk are bundled with their [font licenses](docs/fonts/). Product names belong to their respective owners. AI Learning Room is an independent teaching project.

## Typography and lesson checks

Use Space Grotesk for the wordmark, homepage, page headings and mission titles. Use Roboto for instructions, choices and results. The header carries the name and the homepage opens with the tagline “AI, made playable.”

Keep the mission name beside progress. Each scene has one main heading in `title`, an optional `context` sentence and interactive `html`. Use `feedback` for the consequence of a choice. Only allow the next step when `ready` is true. Keep choices in `t.memo` for resume and backward navigation. The shell in `lab.js` updates controls in place so the learner can keep moving a slider or using the keyboard.

Run the offline checks from the project root with Node.js 20 or newer.

```sh
node tools/type-check.mjs
node tools/test_learning.mjs
node tools/test_scenarios.mjs
node tools/test_extras.mjs
```

These cover the 27 steps, the nine optional examples, topic navigation, variations of the daily tasks, the six claims, three model checks and Word engine. The tests use local samples and simulated observations. They do not call an AI service. Check the longest prompts, numeric comparisons and navigation at narrow widths and with enlarged text in both themes.

## Rebuild the visuals

All finished assets ship in the download. The following commands are optional for contributors.

- Run `node tools/test_keepsakes.mjs` to render six views of each model and check that every piece stays inside the frame. Run `node tools/render_thumbs.cjs` with ImageMagick installed to refresh the thumbnails.
- [tools/brand.png](tools/brand.png) is the master planet. It combines the original Blender design with AI-rendered clouds and gold detailing. To refresh its web copies, use ImageMagick with `convert tools/brand.png -resize 360x360 -quality 94 -define webp:method=6 docs/art/brand.webp` and `convert tools/brand.png -resize 64x64 -quality 96 -define webp:method=6 docs/art/planet-icon.webp`. The original Blender study remains in [tools/brand.py](tools/brand.py).
- With Python 3.10 or later, Pillow, NumPy, fontTools and FFmpeg with libx264, run `python3 tools/render_intro.py --logo tools/brand.png --audio docs/media/AI-Learning-Room-Intro.mp4 --output renders`. The audio is copied from the included video.
- With Pillow, fontTools and ReportLab installed, run `python3 tools/render_guide.py` to make a fresh PDF in the repository root.
