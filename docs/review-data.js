const reviewData = {
  "checked": "2026-12-11",
  "coverage": [
    [
      "OpenAI",
      "checked"
    ],
    [
      "Anthropic",
      "checked"
    ],
    [
      "Google",
      "checked"
    ]
  ],
  "entries": [
    {
      "id": "video-astra",
      "date": "2026-12-11",
      "product": "ChatGPT Work & Codex",
      "category": "Perception",
      "title": "Does a video upload include audio?",
      "change": "OpenAI announced video analysis with GPT-6.3 Astra. Audio access can differ even between two clients on the same account.",
      "scope": "Eligible Plus, Pro, Business and Enterprise users. Model, client and workspace settings matter.",
      "test": "Use a harmless recording with one visible change and one sound. Ask for each timestamp separately and check the original.",
      "lessons": [
        "proof"
      ],
      "probe": "file",
      "url": "https://help.openai.com/en/articles/6825453-chatgpt-release-notes",
      "status": "Updated",
      "reviewed": "2026-12-11"
    },
    {
      "id": "model-chooser",
      "date": "2026-12-11",
      "product": "ChatGPT",
      "category": "Reasoning",
      "title": "The same chat may use a different model",
      "change": "OpenAI announced a staged rollout of GPT-6.3 Astra and described changes to model selection. An existing conversation may still show the earlier model.",
      "scope": "Check the model shown for that conversation. Access and rollout timing vary by account.",
      "test": "Use the same two short reports in two chats. Ask which numbers conflict, then check each figure yourself. Record the model label with your results.",
      "lessons": [
        "predict",
        "proof",
        "plan"
      ],
      "probe": "file",
      "url": "https://help.openai.com/en/articles/6825453-chatgpt-release-notes",
      "status": "Updated",
      "reviewed": "2026-12-11"
    },
    {
      "id": "gemini-skills",
      "date": "2026-12-10",
      "product": "Gemini app",
      "category": "Adaptation",
      "title": "A skill and an app connection do different jobs",
      "change": "Google introduced bundles of reusable skills and connected apps. A planning skill can shape a draft while an app connection can supply information from elsewhere.",
      "scope": "Google lists adult users on eligible Workspace and personal accounts. Connections depend on setup.",
      "test": "Plan a fictional morning from a typed list. Check which details you supplied and which, if any, came from a connected calendar.",
      "lessons": [
        "plan",
        "email",
        "tools"
      ],
      "probe": "",
      "url": "https://workspaceupdates.googleblog.com/2026/12/get-more-out-of-gemini-app-with-new-plugins.html",
      "status": "Updated",
      "reviewed": "2026-12-11"
    },
    {
      "id": "async-tools",
      "date": "2026-12-09",
      "product": "Claude Messages API",
      "category": "Agency",
      "title": "A reply can arrive before a task finishes",
      "change": "Anthropic added support for tools to report work in progress. The assistant can continue while a separate tool is still running.",
      "scope": "A developer feature for supported models and platforms. Chat interfaces may show progress differently.",
      "test": "In the pottery class exercise, decide which record proves you have a seat. Look for the studio’s final confirmation.",
      "lessons": [
        "tools"
      ],
      "probe": "",
      "url": "https://claude.com/changelog/async-tools-keep-claude-working",
      "status": "Updated",
      "reviewed": "2026-12-11"
    },
    {
      "id": "linked-files",
      "date": "2026-11-16",
      "product": "Gemini app",
      "category": "Research",
      "title": "The same request can draw on a changed file",
      "change": "Google described skills that reference live Drive files and notebooks. A later run can draw on newer text even when the request is identical.",
      "scope": "Access to the linked file is separate from access to a shared skill.",
      "test": "Change one time in a fictional document, repeat the question and check which version the answer matches.",
      "lessons": [
        "context",
        "proof",
        "memory"
      ],
      "probe": "file",
      "url": "https://workspaceupdates.googleblog.com/2026/11/share-skills-add-files-from-Drive-Notebook-Photos-to-skills-Gemini-app.html",
      "status": "Updated",
      "reviewed": "2026-12-11"
    },
    {
      "id": "project-memory",
      "date": "2026-08-14",
      "product": "ChatGPT Projects",
      "category": "Memory",
      "title": "Where you start the chat can matter",
      "change": "OpenAI described changing memory settings in an existing project. Project-only memory limits which conversations can supply context.",
      "scope": "Project settings and shared status matter. A match on one test can’t identify how a detail reached the chat.",
      "test": "Try the fictional moon name in two chats within one project. Repeat across a project boundary and log the difference.",
      "lessons": [
        "memory",
        "context"
      ],
      "probe": "past",
      "url": "https://help.openai.com/en/articles/6825453-chatgpt-release-notes",
      "status": "Updated",
      "reviewed": "2026-12-11"
    }
  ]
};
