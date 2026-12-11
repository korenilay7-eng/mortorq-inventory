# AI log

## 2026-12-11: building the app

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** A website and phone app for our inventory spreadsheet. Type your name, pick from a dropdown, get a 1-hour timer with a 1-hour extension, flag people who don't return things, show the reports to admin emails, and find a photo of each item. Then we gave it this assignment and our team size and told it to follow them.
- **What it did:** Wrote the first version of all the code, the tests and these documents, and found the photos. It chose Firebase and the overall design, and explained why in DESIGN.md.
- **What it got wrong, and how that was caught:**
  - Its first offline version opened to a blank page. It had looked right in the code. Reloading with the network off showed it.
  - Its demo script crashed on Windows the first time it ran.
- **What it left out on purpose:** Two things on the spreadsheet, "Flamethrower" and "Knife collection", because the sheet says they're unconfirmed.
- **What we kept, changed or rejected, and why:** **TO DO: fill this in as you review each pull request.**

<!-- Copy this for each new entry:

## DATE: what it was for
- **Tool:**
- **What we asked for:**
- **What we kept:**
- **What we changed or rejected, and why:**
-->
