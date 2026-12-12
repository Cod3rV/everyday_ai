const daily = [
  {
    id: "dinner",
    title: "Fridge remix",
    teaser: "Turn last night’s pasta into dinner for two.",
    base: "What should I make for dinner?",
    steps: [
      {
        title: "Build a dinner prompt",
        desc: "You have cooked pasta, cherry tomatoes, garlic and olive oil. Ask an AI assistant for a recipe using just those ingredients.",
        question: "Which line rules out a grocery run?",
        options: [
          "Use ingredients most people keep in the pantry.",
          "Use only cooked pasta, cherry tomatoes, garlic and olive oil.",
          "Start with leftover pasta and add fresh vegetables."
        ],
        good: 1,
        why: "The word “only” makes your ingredient list a limit."
      },
      {
        title: "Set the kitchen limits",
        desc: "There are two of you, one pan and 15 minutes before dinner. Add those limits to your request.",
        question: "Which line covers all three limits?",
        options: [
          "Keep it simple enough for a busy weeknight.",
          "Choose a quick dish with very little cleanup.",
          "Feed two people in 15 minutes using one pan."
        ],
        good: 2,
        why: "A serving count, time limit and pan count give the model three clear targets."
      },
      {
        title: "Choose a recipe format",
        desc: "You want three steps you can follow as you cook. Choose a final line for the assistant.",
        question: "Which line gives you a step-by-step recipe?",
        options: [
          "Give three numbered steps with amounts and cooking times.",
          "List the ingredients and describe the cooking technique.",
          "Suggest three ways to turn the pasta into a meal."
        ],
        good: 0,
        why: "Putting amounts and times in each step saves you from scrolling back to a separate list."
      }
    ],
    before: "Try creamy chicken pasta with a side salad. You’ll need chicken, cream, Parmesan and some greens.",
    after: "1. Warm 1 tbsp olive oil in a skillet over medium heat. Stir in 1 minced garlic clove for 30 seconds.\n2. Add 1 cup halved cherry tomatoes. Cook for 5 minutes, pressing a few to make a sauce.\n3. Toss in 3 cups cooked pasta for about 3 minutes, until hot. Divide between two bowls.",
    takeaway: "When a limit matters, spell it out in terms you can check.",
    template: "Suggest one dinner using only [ingredients on hand]. Feed [number of people] in [time available] using [kitchen equipment]. Give three numbered steps with amounts and cooking times."
  },
  {
    id: "email",
    title: "Inbox rescue",
    teaser: "Say no warmly without promising a rain check.",
    base: "Help me reply to Jo.",
    steps: [
      {
        title: "Draft a reply to Jo",
        desc: "Jo wants you to lead Friday’s workshop. You’re already booked. Ask an AI assistant for help saying no.",
        question: "Which line tells the model what you’ve decided?",
        options: [
          "Jo invited me to lead a workshop this Friday.",
          "My calendar is packed this week, especially on Friday.",
          "Decline Jo’s request to lead Friday’s workshop because I’m booked."
        ],
        good: 2,
        why: "Saying “decline” settles the decision before the model starts drafting."
      },
      {
        title: "Set a boundary",
        desc: "You can’t commit to a later date or another conversation. Make that clear in your request.",
        question: "Which line rules out an accidental promise?",
        options: [
          "Don’t suggest another date or promise to follow up.",
          "Leave the door open to a future workshop.",
          "Avoid naming a specific day for a follow-up."
        ],
        good: 0,
        why: "Even “I’ll get back to you” creates a commitment without naming a date."
      },
      {
        title: "Choose a tone",
        desc: "You want to sound friendly and keep it to two sentences. Choose a final line for the assistant.",
        question: "How do you keep the reply warm and brief?",
        options: [
          "Write a formal note explaining the scheduling conflict.",
          "Use two sentences and start by thanking Jo.",
          "Give me three casual one-line replies to choose from."
        ],
        good: 1,
        why: "A thank-you gives the reply a warm opening, and a sentence limit keeps it short."
      }
    ],
    before: "Thanks for reaching out, Jo! Let me check my calendar and get back to you.",
    after: "Thanks for thinking of me for Friday’s workshop, Jo! I’m already booked that day, so I can’t lead it.",
    takeaway: "Choose the commitment yourself, then let AI help with the wording.",
    template: "Draft a reply to [recipient] about [request]. My decision is [decision and reason]. Avoid [promises or details to leave out]. Use two friendly sentences and open with thanks."
  },
  {
    id: "plan",
    title: "Clear the clutter",
    teaser: "Fit a messy to-do list into the next 30 minutes.",
    base: "Help me organize my day.",
    steps: [
      {
        title: "Plan the next half hour",
        desc: "Your call starts in 30 minutes. Sending the agenda takes 10 minutes, clearing your desk and making coffee take 5 each, and sorting photos takes 20.",
        question: "Which line gives the assistant enough detail to plan?",
        options: [
          "I have 30 min before a call. Agenda 10 min, desk 5 min, coffee 5 min, photos 20 min.",
          "I have 30 min before a call to tackle my agenda, desk, coffee and photos.",
          "My agenda, desk, coffee and photos will take about 40 min altogether."
        ],
        good: 0,
        why: "The time window and individual estimates let you check which tasks fit together."
      },
      {
        title: "Put the agenda first",
        desc: "The agenda has to go out before anything else. Sorting photos can wait. Add these priorities to your request.",
        question: "Which instruction protects the most important task?",
        options: [
          "Start with the quickest tasks to build momentum.",
          "Send the agenda first. Sorting photos can wait.",
          "Do the longest task first, then group the rest."
        ],
        good: 1,
        why: "Naming both the priority and the task that can wait settles the trade-off."
      },
      {
        title: "Check the schedule",
        desc: "You need to check the math before you follow the plan. Choose how the assistant should present it.",
        question: "How could you spot an overbooked plan at a glance?",
        options: [
          "Give me a checklist grouped by work and home.",
          "Rank the tasks from most to least urgent.",
          "Show time blocks, spare minutes and what to defer."
        ],
        good: 2,
        why: "Time blocks make it easy to check the math and see what’s left out."
      }
    ],
    before: "Start with a quick win, then block out time for focused work. Save a few minutes at the end to tidy up.",
    after: "0–10 min · Send the agenda.\n10–15 min · Clear your desk.\n15–20 min · Make coffee.\n20–30 min · Keep 10 minutes free before the call.\n\nSave for later · Sort photos (20 min).",
    takeaway: "Give AI a time budget, name what can wait and check the total yourself.",
    template: "Plan the next [time available]. Here are my tasks and time estimates — [tasks and minutes]. Start with [top priority]. If time runs short, defer [flexible tasks]. Show time blocks, spare minutes and anything left over."
  }
];
